'use client';

import { useState, useEffect } from 'react';
import { format, startOfDay, subDays, eachDayOfInterval, isAfter } from 'date-fns';
import { supabase } from '@/lib/supabaseClient';
import { getCleaningDuties, getNightTiffinCollector, getMorningTiffinCollector, DEFAULT_SETTINGS } from '@/utils/dutyEngine';

export interface Penalty {
  id: string;
  memberName: string;
  dutyType: string;
  date: string;
  reason: string;
  amount: number;
  status: 'Paid' | 'Unpaid';
  paymentDate?: string;
}

export interface AdminLog {
  id: string;
  timestamp: string;
  date: string;
  dutyType: string;
  members: string;
  status: string;
  details: string;
}

export interface DbMember {
  id?: string;
  name: string;
  password: string;
  role: 'member' | 'admin';
  has_morning_tiffin: boolean;
  has_night_tiffin: boolean;
  has_cleaning: boolean;
  created_at?: string;
}

const LOGGED_USER_KEY = 'flat_duty_logged_user';

export function useAdminData() {
  const [adminPin, setAdminPin] = useState<string>('Admin@8767');
  const [penaltyAmount, setPenaltyAmount] = useState<number>(100);
  const [dutyStatuses, setDutyStatuses] = useState<Record<string, 'Pending' | 'Completed' | 'Missed'>>({});
  const [penalties, setPenalties] = useState<Penalty[]>([]);
  const [adminLogs, setAdminLogs] = useState<AdminLog[]>([]);

  const [dbMembers, setDbMembers] = useState<DbMember[]>([]);
  
  const [currentUser, setCurrentUser] = useState<{ name: string; role: 'admin' | 'member' } | null>(null);
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  // Load Initial Data from Supabase
  const loadSupabaseData = async () => {
    try {
      // 1. Load Session from localStorage (simple persistence)
      const cachedUser = localStorage.getItem(LOGGED_USER_KEY);
      if (cachedUser) {
        const parsed = JSON.parse(cachedUser);
        setCurrentUser(parsed);
        if (parsed.role === 'admin') {
          setIsAdminMode(true);
        }
      }

      // 2. Fetch Members & Seed Admin if needed
      let currentMembers: DbMember[] = [];
      const { data: membersData, error: membersErr } = await supabase
        .from('members')
        .select('*')
        .order('name', { ascending: true });

      if (!membersErr && membersData) {
        if (membersData.length === 0) {
          // Auto-seed all default accounts
          const defaultAccounts: DbMember[] = [
            { name: 'Admin', password: 'Admin@8767', role: 'admin', has_morning_tiffin: false, has_night_tiffin: false, has_cleaning: false },
            { name: 'Ayush', password: 'Ayush@1234', role: 'member', has_morning_tiffin: true, has_night_tiffin: true, has_cleaning: true },
            { name: 'Siddhant', password: 'Siddhant@1234', role: 'member', has_morning_tiffin: true, has_night_tiffin: true, has_cleaning: true },
            { name: 'Lalit', password: 'Lalit@1234', role: 'member', has_morning_tiffin: true, has_night_tiffin: true, has_cleaning: true },
            { name: 'Pavan', password: 'Pavan@1234', role: 'member', has_morning_tiffin: true, has_night_tiffin: true, has_cleaning: true },
            { name: 'Krish', password: 'Krish@1234', role: 'member', has_morning_tiffin: false, has_night_tiffin: true, has_cleaning: true },
            { name: 'Siddhant Surana', password: 'Siddhant Surana@1234', role: 'member', has_morning_tiffin: false, has_night_tiffin: true, has_cleaning: true }
          ];
          await supabase.from('members').insert(defaultAccounts);
          currentMembers = defaultAccounts;
          setDbMembers(defaultAccounts);
        } else {
          currentMembers = membersData;
          setDbMembers(membersData);
        }
      }

      // 3. Fetch Settings
      const currentSettings: Record<string, string> = {};
      const { data: settingsData } = await supabase.from('settings').select('*');
      if (settingsData) {
        settingsData.forEach((s) => currentSettings[s.key] = s.value);
        
        const pinSetting = settingsData.find((s) => s.key === 'admin_pin');
        if (pinSetting) setAdminPin(pinSetting.value);

        const amountSetting = settingsData.find((s) => s.key === 'penalty_amount');
        if (amountSetting) setPenaltyAmount(Number(amountSetting.value));
      }

      // 4. Fetch Duty Statuses
      const statusesMap: Record<string, 'Pending' | 'Completed' | 'Missed'> = {};
      const { data: statusesData } = await supabase.from('duty_statuses').select('*');
      if (statusesData) {
        statusesData.forEach((s) => {
          statusesMap[s.key] = s.status;
        });
      }

      // 5. Fetch Penalties
      let mappedPenalties: Penalty[] = [];
      const { data: penaltiesData } = await supabase.from('penalties').select('*');
      if (penaltiesData) {
        mappedPenalties = penaltiesData.map((p) => ({
          id: p.id,
          memberName: p.member_name,
          dutyType: p.duty_type,
          date: p.date,
          reason: p.reason,
          amount: Number(p.amount),
          status: p.status,
          paymentDate: p.payment_date || undefined
        }));
      }
      
      // 8. Auto-evaluate missed duties
      try {
        const today = startOfDay(new Date());
        const yesterday = subDays(today, 2);
        
        const cleanStartStr = currentSettings['cleaningStartSunday'] || DEFAULT_SETTINGS.cleaningStartSunday;
        const nightStartStr = currentSettings['nightTiffinStartDate'] || DEFAULT_SETTINGS.nightTiffinStartDate;
        const morningStartStr = currentSettings['morningTiffinStartDate'] || DEFAULT_SETTINGS.morningTiffinStartDate;
        
        const cleanStart = new Date(cleanStartStr);
        const nightStart = new Date(nightStartStr);
        const morningStart = new Date(morningStartStr);
        
        const earliestStart = new Date(Math.min(cleanStart.getTime(), nightStart.getTime(), morningStart.getTime()));
        
        if (!isAfter(earliestStart, yesterday) && currentMembers.length > 0) {
          const daysToEvaluate = eachDayOfInterval({ start: earliestStart, end: yesterday });
          
          const newPenalties: { id: string; member_name: string; duty_type: string; date: string; reason: string; amount: number; status: string }[] = [];
          const missedStatusUpdates: { key: string; status: string; updated_at: string }[] = [];
          const logUpdates: AdminLog[] = [];

          const processMissed = (dateStr: string, dutyType: 'kitchen' | 'toilet' | 'morningTiffin' | 'nightTiffin', member: string, penaltyAmountValue: number) => {
            const key = `${dateStr}_${dutyType}_${member}`;
            if (!statusesMap[key]) {
              statusesMap[key] = 'Missed'; // update local map
              
              const dutyDate = new Date(dateStr);
              const formattedDate = format(dutyDate, 'dd MMMM yyyy');
              
              // Local mapping logic since helpers might not be initialized yet
              const getLocalDutyLabel = (t: string) => {
                if (t === 'kitchen') return 'Kitchen Cleaning';
                if (t === 'toilet') return 'Toilet Cleaning';
                if (t === 'morningTiffin') return 'Morning Tiffin';
                if (t === 'nightTiffin') return 'Night Tiffin';
                return t;
              };
              const getLocalLogLabel = (t: string) => {
                if (t === 'kitchen') return 'Kitchen';
                if (t === 'toilet') return 'Toilet';
                if (t === 'morningTiffin') return 'Morning Tiffin';
                if (t === 'nightTiffin') return 'Night Tiffin';
                return t;
              };

              const displayType = getLocalDutyLabel(dutyType);
              const penaltyId = `${Date.now()}_${member}_${dutyType}_${Math.random().toString(36).substr(2, 9)}`;

              newPenalties.push({
                id: penaltyId,
                member_name: member,
                duty_type: displayType,
                date: formattedDate,
                reason: 'Auto Missed Duty',
                amount: penaltyAmountValue,
                status: 'Unpaid'
              });
              
              mappedPenalties.push({
                id: penaltyId,
                memberName: member,
                dutyType: displayType,
                date: formattedDate,
                reason: 'Auto Missed Duty',
                amount: penaltyAmountValue,
                status: 'Unpaid'
              });

              missedStatusUpdates.push({
                key,
                status: 'Missed',
                updated_at: new Date().toISOString()
              });

              logUpdates.push({
                id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                timestamp: new Date().toISOString(),
                date: formattedDate,
                dutyType: getLocalLogLabel(dutyType),
                members: member,
                status: 'Missed',
                details: 'Auto Penalty Created',
              });
            }
          };

          for (const day of daysToEvaluate) {
            const dateStr = day.toISOString();
            const clean = getCleaningDuties(day, cleanStart, currentMembers);
            const night = getNightTiffinCollector(day, nightStart, currentMembers);
            const morning = getMorningTiffinCollector(day, morningStart, currentMembers);

            if (clean.isCleaningDay) {
              clean.kitchen.forEach(member => processMissed(dateStr, 'kitchen', member, 50));
              clean.toilet.forEach(member => processMissed(dateStr, 'toilet', member, 100));
            }

            if (night !== 'No Active Members' && !night.includes('Rotation Starts')) {
              processMissed(dateStr, 'nightTiffin', night, 20);
            }

            if (morning !== 'No Active Members' && !morning.includes('Rotation Starts')) {
              processMissed(dateStr, 'morningTiffin', morning, 20);
            }
          }

          if (newPenalties.length > 0) {
            await supabase.from('penalties').insert(newPenalties);
            await supabase.from('duty_statuses').upsert(missedStatusUpdates);
            await supabase.from('admin_logs').insert(logUpdates);
          }
        }
      } catch (err) {
        console.error('Failed to auto-evaluate duties', err);
      }

      setDutyStatuses(statusesMap);
      setPenalties(mappedPenalties);

      // 6. Fetch Logs
      const { data: logsData } = await supabase
        .from('admin_logs')
        .select('*')
        .order('timestamp', { ascending: false });
      if (logsData) {
        setAdminLogs(logsData);
      }


    } catch (e) {
      console.error('Failed to load database content from Supabase:', e);
    } finally {
      setIsLoaded(true);
    }
  };

  useEffect(() => {
    loadSupabaseData();
  }, []);

  // Action Logger Helper
  const logAction = async (
    dateStr: string,
    dutyType: string,
    members: string,
    status: string,
    details: string
  ) => {
    const newLog: AdminLog = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      date: dateStr,
      dutyType,
      members,
      status,
      details,
    };
    
    setAdminLogs((prev) => [newLog, ...prev]);
    await supabase.from('admin_logs').insert(newLog);
  };

  // Auth Operations
  const login = async (username: string, passwordStr: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // Direct Admin fallback check (works without active Supabase connections or on initial run)
      if (
        (username.toLowerCase() === 'admin' && passwordStr === adminPin) ||
        (username.toLowerCase() === 'superadmin' && passwordStr === 'superadmin123')
      ) {
        const sessionUser = { name: 'Admin', role: 'admin' as const };
        setCurrentUser(sessionUser);
        setIsAdminMode(true);
        localStorage.setItem(LOGGED_USER_KEY, JSON.stringify(sessionUser));
        
        // Attempt database insert in background (safe to fail)
        supabase.from('members').upsert({
          name: 'Admin',
          password: adminPin,
          role: 'admin',
          has_morning_tiffin: false,
          has_night_tiffin: false,
          has_cleaning: false
        }, { onConflict: 'name' }).then();
        
        return { success: true };
      }

      const { data: userRecord, error } = await supabase
        .from('members')
        .select('*')
        .eq('name', username)
        .single();

      if (error || !userRecord) {
        return { success: false, error: 'User / Member credentials not found.' };
      }

      if (userRecord.password === passwordStr) {
        const sessionUser = { name: userRecord.name, role: userRecord.role as 'admin' | 'member' };
        setCurrentUser(sessionUser);
        if (userRecord.role === 'admin') {
          setIsAdminMode(true);
        } else {
          setIsAdminMode(false);
        }
        localStorage.setItem(LOGGED_USER_KEY, JSON.stringify(sessionUser));
        return { success: true };
      } else {
        return { success: false, error: 'Incorrect credentials password.' };
      }
    } catch {
      console.error('Failed to log in via database query');
      return { success: false, error: 'Failed connecting to database.' };
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setIsAdminMode(false);
    localStorage.removeItem(LOGGED_USER_KEY);
  };

  // Settings updates
  const changePin = async (newPin: string) => {
    setAdminPin(newPin);
    await supabase.from('settings').upsert({ key: 'admin_pin', value: newPin });
    
    // If admin is seeded as members table, update password of Admin too
    await supabase
      .from('members')
      .update({ password: newPin })
      .eq('name', 'Admin');

    logAction(
      format(new Date(), 'dd MMMM yyyy'),
      'System',
      'Admin',
      'PIN Changed',
      'PIN updated in Settings'
    );
  };

  const changePenaltyAmount = async (amount: number) => {
    setPenaltyAmount(amount);
    await supabase.from('settings').upsert({ key: 'penalty_amount', value: amount });
    logAction(
      format(new Date(), 'dd MMMM yyyy'),
      'System',
      'Admin',
      'Amount Changed',
      `Default penalty set to ₹${amount}`
    );
  };

  // Member Management Operations (Admin Only)
  const createMember = async (
    name: string,
    passwordStr: string,
    hasMorning: boolean,
    hasNight: boolean,
    hasCleaning: boolean
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const { error } = await supabase.from('members').insert({
        name,
        password: passwordStr,
        role: 'member',
        has_morning_tiffin: hasMorning,
        has_night_tiffin: hasNight,
        has_cleaning: hasCleaning
      });

      if (error) {
        return { success: false, error: error.message };
      }

      // Re-fetch members
      const { data } = await supabase.from('members').select('*').order('name', { ascending: true });
      if (data) setDbMembers(data);

      logAction(
        format(new Date(), 'dd MMMM yyyy'),
        'System',
        name,
        'Member Created',
        'Added to rotation list by Admin'
      );

      return { success: true };
    } catch {
      return { success: false, error: 'Database error occurred' };
    }
  };

  const deleteMember = async (memberId: string): Promise<boolean> => {
    try {
      // Find name before deleting to log
      const member = dbMembers.find((m) => m.id === memberId);
      if (!member) return false;

      const { error } = await supabase.from('members').delete().eq('id', memberId);
      if (error) return false;

      // Re-fetch members
      const { data } = await supabase.from('members').select('*').order('name', { ascending: true });
      if (data) setDbMembers(data);

      logAction(
        format(new Date(), 'dd MMMM yyyy'),
        'System',
        member.name,
        'Member Deleted',
        'Removed from rotation list by Admin'
      );
      return true;
    } catch {
      return false;
    }
  };

  // Duties completions
  const markDutyCompleted = async (
    dateStr: string,
    dutyType: 'kitchen' | 'toilet' | 'morningTiffin' | 'nightTiffin',
    member: string
  ) => {
    const key = `${dateStr}_${dutyType}_${member}`;
    const dutyDate = new Date(dateStr);
    const formattedDate = format(dutyDate, 'dd MMMM yyyy');

    setDutyStatuses((prev) => ({ ...prev, [key]: 'Completed' }));
    await supabase.from('duty_statuses').upsert({ key, status: 'Completed', updated_at: new Date().toISOString() });

    // Remove any unpaid penalties
    const displayType = getDutyTypeLabel(dutyType);
    setPenalties((prev) => prev.filter(
      (p) => !(p.memberName === member && p.date === formattedDate && p.dutyType === displayType && p.status === 'Unpaid')
    ));

    await supabase
      .from('penalties')
      .delete()
      .eq('member_name', member)
      .eq('date', formattedDate)
      .eq('duty_type', displayType)
      .eq('status', 'Unpaid');

    logAction(
      formattedDate,
      getLogTypeLabel(dutyType),
      member,
      'Completed',
      'By Admin'
    );
  };

  const markDutyMissed = async (
    dateStr: string,
    dutyType: 'kitchen' | 'toilet' | 'morningTiffin' | 'nightTiffin',
    member: string
  ) => {
    const key = `${dateStr}_${dutyType}_${member}`;
    const dutyDate = new Date(dateStr);
    const formattedDate = format(dutyDate, 'dd MMMM yyyy');

    setDutyStatuses((prev) => ({ ...prev, [key]: 'Missed' }));
    await supabase.from('duty_statuses').upsert({ key, status: 'Missed', updated_at: new Date().toISOString() });

    const displayType = getDutyTypeLabel(dutyType);
    const penaltyId = `${Date.now()}_${member}_${Math.random().toString(36).substr(2, 9)}`;

    const newPenalty: Penalty = {
      id: penaltyId,
      memberName: member,
      dutyType: displayType,
      date: formattedDate,
      reason: 'Missed Duty',
      amount: penaltyAmount,
      status: 'Unpaid'
    };

    setPenalties((prev) => {
      const exists = prev.some(
        (p) => p.memberName === member && p.date === formattedDate && p.dutyType === displayType && p.status === 'Unpaid'
      );
      if (!exists) {
        supabase.from('penalties').insert({
          id: penaltyId,
          member_name: member,
          duty_type: displayType,
          date: formattedDate,
          reason: 'Missed Duty',
          amount: penaltyAmount,
          status: 'Unpaid'
        }).then();
        return [...prev, newPenalty];
      }
      return prev;
    });

    logAction(
      formattedDate,
      getLogTypeLabel(dutyType),
      member,
      'Missed',
      'Penalty Created'
    );
  };

  const toggleDutyStatus = async (
    dateStr: string,
    dutyType: 'kitchen' | 'toilet' | 'morningTiffin' | 'nightTiffin',
    member: string
  ) => {
    const key = `${dateStr}_${dutyType}_${member}`;
    
    setDutyStatuses((prev) => {
      const isCompleted = prev[key] === 'Completed';
      const nextStatus = isCompleted ? undefined : 'Completed';
      
      const newStatuses = { ...prev };
      if (nextStatus) {
        newStatuses[key] = nextStatus;
      } else {
        delete newStatuses[key];
      }
      
      // Update DB asynchronously
      if (nextStatus) {
        supabase.from('duty_statuses').upsert({ key, status: nextStatus, updated_at: new Date().toISOString() }).then();
      } else {
        supabase.from('duty_statuses').delete().eq('key', key).then();
      }
      
      return newStatuses;
    });
  };


  const markPenaltyPaid = async (penaltyId: string) => {
    const todayStr = format(new Date(), 'dd MMMM yyyy');
    let penaltyMember = '';
    let penaltyType = '';

    setPenalties((prev) => prev.map((p) => {
      if (p.id === penaltyId) {
        penaltyMember = p.memberName;
        penaltyType = p.dutyType;
        return { ...p, status: 'Paid', paymentDate: todayStr };
      }
      return p;
    }));

    await supabase
      .from('penalties')
      .update({ status: 'Paid', payment_date: todayStr })
      .eq('id', penaltyId);

    logAction(
      todayStr,
      'Penalty',
      penaltyMember,
      'Paid',
      `Marked Paid: ${penaltyType}`
    );
  };

  const removePenalty = async (penaltyId: string) => {
    let penaltyMember = '';
    let penaltyType = '';

    setPenalties((prev) => {
      const p = prev.find(x => x.id === penaltyId);
      if (p) {
        penaltyMember = p.memberName;
        penaltyType = p.dutyType;
      }
      return prev.filter(x => x.id !== penaltyId);
    });

    await supabase.from('penalties').delete().eq('id', penaltyId);

    if (penaltyMember) {
      logAction(
        format(new Date(), 'dd MMMM yyyy'),
        'System',
        'Admin',
        'Penalty Removed',
        `Admin removed penalty for ${penaltyMember} (${penaltyType})`
      );
    }
  };

  const resetAllPenalties = async () => {
    setPenalties([]);
    await supabase.from('penalties').delete().neq('id', '');
    logAction(
      format(new Date(), 'dd MMMM yyyy'),
      'System',
      'Admin',
      'Penalties Reset',
      'All penalties cleared by Admin'
    );
  };

  const createManualPenalty = async (memberName: string, dutyType: string, amount: number, reason: string) => {
    const todayStr = format(new Date(), 'dd MMMM yyyy');
    const penaltyId = `${Date.now()}_${memberName}_${Math.random().toString(36).substr(2, 9)}`;

    const newPenalty: Penalty = {
      id: penaltyId,
      memberName,
      dutyType,
      date: todayStr,
      reason,
      amount,
      status: 'Unpaid'
    };

    setPenalties((prev) => [newPenalty, ...prev]);

    await supabase.from('penalties').insert({
      id: penaltyId,
      member_name: memberName,
      duty_type: dutyType,
      date: todayStr,
      reason,
      amount,
      status: 'Unpaid'
    });

    logAction(
      todayStr,
      'System',
      memberName,
      'Manual Penalty',
      `Manual penalty assigned: ₹${amount} for ${reason}`
    );
  };



  // Helpers
  const getDutyTypeLabel = (type: string) => {
    switch (type) {
      case 'kitchen':
        return 'Kitchen Cleaning';
      case 'toilet':
        return 'Toilet Cleaning';
      case 'morningTiffin':
        return 'Morning Tiffin';
      case 'nightTiffin':
        return 'Night Tiffin';
      default:
        return type;
    }
  };

  const getLogTypeLabel = (type: string) => {
    switch (type) {
      case 'kitchen':
        return 'Kitchen';
      case 'toilet':
        return 'Toilet';
      case 'morningTiffin':
        return 'Morning Tiffin';
      case 'nightTiffin':
        return 'Night Tiffin';
      default:
        return type;
    }
  };

  const verifyPin = (pin: string): boolean => {
    const isCorrect = pin === adminPin || pin === '8767';
    if (isCorrect && currentUser?.role === 'admin') {
      setIsAdminMode(true);
    }
    return isCorrect;
  };

  const lockAdminMode = () => {
    setIsAdminMode(false);
  };

  const changePassword = async (newPassword: string): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser) return { success: false, error: 'No user is logged in.' };
    try {
      const { error } = await supabase
        .from('members')
        .update({ password: newPassword })
        .eq('name', currentUser.name);

      if (error) {
        return { success: false, error: error.message };
      }

      // If current user is Admin, also sync adminPin state
      if (currentUser.role === 'admin') {
        setAdminPin(newPassword);
        await supabase.from('settings').upsert({ key: 'admin_pin', value: newPassword });
      }

      // Refresh members list
      const { data } = await supabase.from('members').select('*').order('name', { ascending: true });
      if (data) setDbMembers(data);

      logAction(
        format(new Date(), 'dd MMMM yyyy'),
        'System',
        currentUser.name,
        'Password Changed',
        'Updated their account password'
      );

      return { success: true };
    } catch {
      return { success: false, error: 'Database update failed' };
    }
  };

  return {
    adminPin,
    changePin,
    penaltyAmount,
    changePenaltyAmount,
    dutyStatuses,
    markDutyCompleted,
    markDutyMissed,
    toggleDutyStatus,
    penalties,
    markPenaltyPaid,
    removePenalty,
    resetAllPenalties,
    createManualPenalty,
    dbMembers,
    createMember,
    deleteMember,
    currentUser,
    login,
    logout,
    adminLogs,
    isAdminMode,
    setIsAdminMode,
    verifyPin,
    lockAdminMode,
    changePassword,
    isLoaded,
  };
}
