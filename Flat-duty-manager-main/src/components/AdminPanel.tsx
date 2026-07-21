'use client';

import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { generateAllDuties, ScheduledDuty, DutySettings } from '@/utils/dutyEngine';
import { Penalty, AdminLog, DbMember } from '@/hooks/useAdminData';
import { GlassCard } from './ui/glass-card';
import { 
  Lock, Unlock, ChefHat, Bath, Sun, Moon, 
  CheckCircle2, XCircle, AlertCircle, RefreshCw,
  Calendar, ScrollText, Users, UserPlus, Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface AdminPanelProps {
  settings: DutySettings;
  penalties: Penalty[];
  dutyStatuses: Record<string, 'Pending' | 'Completed' | 'Missed'>;
  adminLogs: AdminLog[];
  isAdminMode: boolean;
  verifyPin: (pin: string) => boolean;
  lockAdminMode: () => void;
  markDutyCompleted: (dateStr: string, dutyType: 'kitchen' | 'toilet' | 'morningTiffin' | 'nightTiffin', member: string) => void;
  markDutyMissed: (dateStr: string, dutyType: 'kitchen' | 'toilet' | 'morningTiffin' | 'nightTiffin', member: string) => void;
  removePenalty: (penaltyId: string) => void;
  resetAllPenalties: () => void;
  dbMembers: DbMember[];
  createMember: (name: string, passwordStr: string, hasMorning: boolean, hasNight: boolean, hasCleaning: boolean) => Promise<{ success: boolean; error?: string }>;
  deleteMember: (memberId: string) => Promise<boolean>;
}

type TabType = 'schedule' | 'logs' | 'members';

export default function AdminPanel({
  settings,
  penalties,
  dutyStatuses,
  adminLogs,
  isAdminMode,
  verifyPin,
  lockAdminMode,
  markDutyCompleted,
  markDutyMissed,
  removePenalty,
  resetAllPenalties,
  dbMembers,
  createMember,
  deleteMember,
}: AdminPanelProps) {
  
  // PIN Pad state
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');
  const [shouldShake, setShouldShake] = useState<boolean>(false);
  
  const [activeTab, setActiveTab] = useState<TabType>('schedule');
  const [filterDutyType, setFilterDutyType] = useState<string>('all');

  // Member management state
  const [newMemberName, setNewMemberName] = useState<string>('');
  const [newMemberPassword, setNewMemberPassword] = useState<string>('');
  const [hasMorningTiffin, setHasMorningTiffin] = useState<boolean>(true);
  const [hasNightTiffin, setHasNightTiffin] = useState<boolean>(true);
  const [hasCleaning, setHasCleaning] = useState<boolean>(true);
  const [memberError, setMemberError] = useState<string>('');
  const [memberSuccess, setMemberSuccess] = useState<string>('');
  
  const today = new Date();

  // Reset PIN input when entering/leaving mode
  useEffect(() => {
    if (isAdminMode) {
      setPinInput('');
      setPinError('');
    }
  }, [isAdminMode]);

  // Handle PIN Digit Click
  const handleDigitClick = (digit: string) => {
    if (pinInput.length < 4) {
      const nextInput = pinInput + digit;
      setPinInput(nextInput);
      setPinError('');
      
      // Auto-submit on 4th digit
      if (nextInput.length === 4) {
        // Add a slight delay for better feel
        setTimeout(() => {
          const success = verifyPin(nextInput);
          if (!success) {
            setPinError('Incorrect 4-digit PIN');
            setShouldShake(true);
            setPinInput('');
            setTimeout(() => setShouldShake(false), 500);
          }
        }, 150);
      }
    }
  };

  // Handle Backspace
  const handleBackspace = () => {
    setPinInput((prev) => prev.slice(0, -1));
    setPinError('');
  };

  // Handle Clear
  const handleClear = () => {
    setPinInput('');
    setPinError('');
  };

  // ----------------------------------------------------
  // DATA PREPARATION FOR DASHBOARD CARDS
  // ----------------------------------------------------
  
  // Generate all scheduled duties from start dates to today
  const allDuties = generateAllDuties(settings, today, dbMembers);
  
  let totalScheduledCount = 0;
  let completedCount = 0;
  let pendingCount = 0;
  let missedCount = 0;

  allDuties.forEach((duty) => {
    duty.assignedTo.forEach((member) => {
      totalScheduledCount++;
      const status = dutyStatuses[`${duty.dateStr}_${duty.type}_${member}`] || 'Pending';
      if (status === 'Completed') completedCount++;
      else if (status === 'Pending') pendingCount++;
      else if (status === 'Missed') missedCount++;
    });
  });

  const totalUnpaidAmount = penalties
    .filter((p) => p.status === 'Unpaid')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalPaidAmount = penalties
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);

  // Group duties by section
  const kitchenDuties = allDuties
    .filter((d) => d.type === 'kitchen')
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  const toiletDuties = allDuties
    .filter((d) => d.type === 'toilet')
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  const morningTiffinDuties = allDuties
    .filter((d) => d.type === 'morningTiffin')
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  const nightTiffinDuties = allDuties
    .filter((d) => d.type === 'nightTiffin')
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  // Render Status Badge style
  const renderStatusBadge = (status: 'Pending' | 'Completed' | 'Missed') => {
    switch (status) {
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <RefreshCw className="w-3 h-3 animate-spin-slow" />
            Pending
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" />
            Completed
          </span>
        );
      case 'Missed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            <XCircle className="w-3 h-3" />
            Missed
          </span>
        );
    }
  };

  // Keypad animation variants
  const keypadVariants = {
    shake: {
      x: [0, -10, 10, -10, 10, -5, 5, 0],
      transition: { duration: 0.4 }
    }
  };

  // Duty card components helper
  const renderDutyList = (duties: ScheduledDuty[], title: string, icon: React.ReactNode, glowColor: 'green' | 'blue' | 'orange' | 'purple') => {
    if (duties.length === 0) {
      return (
        <div className="p-8 text-center text-slate-400 dark:text-slate-500 font-semibold border border-dashed border-slate-200 dark:border-white/5 rounded-2xl">
          No duties generated in this section yet.
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {duties.map((d) => {
          // Check if any member duty is pending
          const isAnyPending = d.assignedTo.some((member) => {
            const status = dutyStatuses[`${d.dateStr}_${d.type}_${member}`] || 'Pending';
            return status === 'Pending';
          });

          return (
            <motion.div
              layout
              key={d.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="h-full"
            >
              <GlassCard 
                glowColor={isAnyPending ? 'none' : glowColor}
                hoverEffect={isAnyPending}
                className="py-5 px-6 border transition-all duration-300 border-slate-200/50 dark:border-white/5 bg-white/40"
              >
                <div className="flex flex-col gap-4">
                  {/* Top Row: Date and Icon */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-xl bg-indigo-500/10 text-indigo-500`}>
                        {icon}
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase tracking-wider">
                          {format(d.date, 'EEEE, dd MMMM yyyy')}
                        </p>
                        <p className="text-base font-extrabold text-slate-700 dark:text-zinc-300">
                          {title}
                        </p>
                      </div>
                    </div>

                    {/* Shortcut for multiple members */}
                    {d.assignedTo.length > 1 && isAnyPending && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            d.assignedTo.forEach((member) => {
                              const status = dutyStatuses[`${d.dateStr}_${d.type}_${member}`] || 'Pending';
                              if (status === 'Pending') {
                                markDutyCompleted(d.dateStr, d.type, member);
                              }
                            });
                          }}
                          className="flex items-center gap-1 py-1 px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 active:scale-95 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold transition-all cursor-pointer"
                        >
                          All Done
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            d.assignedTo.forEach((member) => {
                              const status = dutyStatuses[`${d.dateStr}_${d.type}_${member}`] || 'Pending';
                              if (status === 'Pending') {
                                markDutyMissed(d.dateStr, d.type, member);
                              }
                            });
                          }}
                          className="flex items-center gap-1 py-1 px-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 active:scale-95 text-rose-600 dark:text-rose-400 text-[10px] font-bold transition-all cursor-pointer"
                        >
                          All Miss
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Bottom Row: List of Members with status and control buttons */}
                  <div className="space-y-3">
                    {d.assignedTo.map((member) => {
                      const memberStatus = dutyStatuses[`${d.dateStr}_${d.type}_${member}`] || 'Pending';
                      const isMemberPending = memberStatus === 'Pending';

                      return (
                        <div 
                          key={member} 
                          className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl border transition-all ${
                            memberStatus === 'Completed'
                              ? 'bg-emerald-500/5 border-emerald-500/10 text-slate-800 dark:text-zinc-200'
                              : memberStatus === 'Missed'
                              ? 'bg-rose-500/5 border-rose-500/10 text-slate-800 dark:text-zinc-200'
                              : 'bg-slate-50/50 dark:bg-zinc-900/30 border-slate-100 dark:border-white/5 text-slate-700 dark:text-zinc-300'
                          }`}
                        >
                          <span className="font-extrabold text-sm flex flex-wrap items-center gap-2">
                            <span className="flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                              {member}
                            </span>
                          </span>

                          <div className="flex items-center gap-3 mt-2 sm:mt-0 self-end sm:self-center">
                            {renderStatusBadge(memberStatus)}
                            
                            {isMemberPending && (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => markDutyCompleted(d.dateStr, d.type, member)}
                                  className="flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white text-[11px] font-bold transition-all duration-150 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3 h-3" /> Done
                                </button>
                                <button
                                  onClick={() => markDutyMissed(d.dateStr, d.type, member)}
                                  className="flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-rose-500 hover:bg-rose-600 active:scale-95 text-white text-[11px] font-bold transition-all duration-150 cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" /> Miss
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          );
        })}
      </div>
    );
  };

  // ----------------------------------------------------
  // RENDER SECURITY PIN SCREEN
  // ----------------------------------------------------
  if (!isAdminMode) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center">
        <motion.div
          animate={shouldShake ? 'shake' : ''}
          variants={keypadVariants}
          className="w-full max-w-sm space-y-8"
        >
          {/* Keypad Header */}
          <div className="text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto shadow-inner shadow-indigo-500/5">
              <Lock className="w-7 h-7 text-indigo-500 animate-pulse" />
            </div>
            <div>
              <h2 className="text-3xl font-black tracking-tight text-slate-800 dark:text-white">Admin Access</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Enter the 4-digit security PIN</p>
            </div>
          </div>

          <GlassCard className="p-6 border-indigo-500/15" hoverEffect={false}>
            {/* Visual Indicator of Dots */}
            <div className="flex justify-center gap-6 py-6">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                    idx < pinInput.length
                      ? 'bg-indigo-500 border-indigo-500 scale-125 shadow-lg shadow-indigo-500/30'
                      : 'border-slate-300 dark:border-white/10'
                  }`}
                />
              ))}
            </div>

            {/* Error Message */}
            <AnimatePresence mode="wait">
              {pinError && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="text-xs text-rose-500 font-extrabold text-center pb-4 uppercase tracking-wider flex items-center justify-center gap-1.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {pinError}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Grid of Keys */}
            <div className="grid grid-cols-3 gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  onClick={() => handleDigitClick(digit)}
                  className="py-4 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 dark:bg-zinc-900/60 dark:hover:bg-zinc-900 dark:active:bg-zinc-800 border border-slate-100 dark:border-white/5 text-xl font-bold text-slate-700 dark:text-zinc-200 active:scale-95 transition-all duration-100 cursor-pointer"
                >
                  {digit}
                </button>
              ))}
              <button
                onClick={handleClear}
                className="py-4 rounded-2xl bg-rose-500/5 hover:bg-rose-500/10 active:bg-rose-500/15 border border-rose-500/10 text-xs font-bold text-rose-500 tracking-wider uppercase active:scale-95 transition-all duration-100 cursor-pointer"
              >
                Clear
              </button>
              <button
                onClick={() => handleDigitClick('0')}
                className="py-4 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 dark:bg-zinc-900/60 dark:hover:bg-zinc-900 dark:active:bg-zinc-800 border border-slate-100 dark:border-white/5 text-xl font-bold text-slate-700 dark:text-zinc-200 active:scale-95 transition-all duration-100 cursor-pointer"
              >
                0
              </button>
              <button
                onClick={handleBackspace}
                className="py-4 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 dark:bg-zinc-900/60 dark:hover:bg-zinc-900 dark:active:bg-zinc-800 border border-slate-100 dark:border-white/5 text-sm font-bold text-slate-500 dark:text-zinc-400 active:scale-95 transition-all duration-100 cursor-pointer flex items-center justify-center"
              >
                ⌫
              </button>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    );
  }

  // ----------------------------------------------------
  // RENDER ADMIN DASHBOARD
  // ----------------------------------------------------
  return (
    <div className="space-y-8">
      {/* Title & Lock Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <Unlock className="w-8 h-8 text-indigo-500" />
            Admin Panel
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Supervise schedule operations, log completions, and inspect action logs.
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex flex-wrap gap-3 self-start sm:self-center">
          {penalties.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Are you sure you want to clear/reset ALL recorded penalties? This action cannot be undone.")) {
                  resetAllPenalties();
                }
              }}
              className="flex items-center gap-2 py-2.5 px-5 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 active:scale-95 text-rose-600 dark:text-rose-400 font-bold text-sm transition-all duration-200 border border-rose-500/10 dark:border-rose-500/20 cursor-pointer"
            >
              <XCircle className="w-4 h-4 animate-pulse" /> Reset Penalties
            </button>
          )}
          <button
            type="button"
            onClick={lockAdminMode}
            className="flex items-center gap-2 py-2.5 px-5 rounded-xl bg-rose-500 hover:bg-rose-600 active:scale-95 text-white font-bold text-sm transition-all duration-200 shadow-md shadow-rose-500/25 cursor-pointer"
          >
            <Lock className="w-4 h-4" /> Lock Admin Panel
          </button>
        </div>
      </div>

      {/* Dashboard Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {/* Total Scheduled */}
        <div className="bg-white/70 dark:bg-zinc-950/70 border border-slate-200/50 dark:border-white/5 p-4 rounded-2xl flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Scheduled</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-2xl font-black text-slate-800 dark:text-white">{totalScheduledCount}</span>
            <span className="text-xs text-slate-400">total</span>
          </div>
        </div>

        {/* Completed */}
        <div className="bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-2xl flex flex-col justify-between">
          <span className="text-[10px] font-bold text-emerald-500 dark:text-emerald-400 uppercase tracking-wider">Completed</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{completedCount}</span>
            <span className="text-xs text-emerald-600/60">duties</span>
          </div>
        </div>

        {/* Pending */}
        <div className="bg-amber-500/5 border border-amber-500/10 p-4 rounded-2xl flex flex-col justify-between">
          <span className="text-[10px] font-bold text-amber-500 dark:text-amber-400 uppercase tracking-wider">Pending</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-2xl font-black text-amber-600 dark:text-amber-400">{pendingCount}</span>
            <span className="text-xs text-amber-600/60">todo</span>
          </div>
        </div>

        {/* Missed */}
        <div className="bg-rose-500/5 border border-rose-500/10 p-4 rounded-2xl flex flex-col justify-between">
          <span className="text-[10px] font-bold text-rose-500 dark:text-rose-400 uppercase tracking-wider">Missed</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-2xl font-black text-rose-600 dark:text-rose-400">{missedCount}</span>
            <span className="text-xs text-rose-600/60">duties</span>
          </div>
        </div>

        {/* Penalty Due */}
        <div className="bg-red-500/5 border border-red-500/10 p-4 rounded-2xl flex flex-col justify-between">
          <span className="text-[10px] font-bold text-red-500 dark:text-red-400 uppercase tracking-wider">Penalty Due</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-xl font-black text-red-600 dark:text-red-400">₹{totalUnpaidAmount}</span>
          </div>
        </div>

        {/* Penalty Collected */}
        <div className="bg-blue-500/5 border border-blue-500/10 p-4 rounded-2xl flex flex-col justify-between">
          <span className="text-[10px] font-bold text-blue-500 dark:text-blue-400 uppercase tracking-wider">Collected</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-xl font-black text-blue-600 dark:text-blue-400">₹{totalPaidAmount}</span>
          </div>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-slate-200 dark:border-white/5 gap-2">
        <button
          onClick={() => setActiveTab('schedule')}
          className={`flex items-center gap-2 py-3 px-4 font-bold text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === 'schedule'
              ? 'border-indigo-500 text-indigo-500'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200'
          }`}
        >
          <Calendar className="w-4 h-4" /> Schedule Control
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 py-3 px-4 font-bold text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === 'logs'
              ? 'border-indigo-500 text-indigo-500'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200'
          }`}
        >
          <ScrollText className="w-4 h-4" /> Admin History Logs
        </button>
        <button
          onClick={() => setActiveTab('members')}
          className={`flex items-center gap-2 py-3 px-4 font-bold text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === 'members'
              ? 'border-indigo-500 text-indigo-500'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200'
          }`}
        >
          <Users className="w-4 h-4" /> Manage Members
        </button>
      </div>

      {/* Tab Panels */}
      <AnimatePresence mode="wait">
        {activeTab === 'schedule' && (
          <motion.div
            key="schedule"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.15 }}
            className="space-y-10"
          >
            {/* Filter Section */}
            <div className="flex justify-between items-center bg-slate-50 dark:bg-zinc-900/40 p-4 rounded-2xl border border-slate-100 dark:border-white/5">
              <span className="text-sm font-bold text-slate-600 dark:text-zinc-300">Filter Section</span>
              <select
                value={filterDutyType}
                onChange={(e) => setFilterDutyType(e.target.value)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer text-sm"
              >
                <option value="all">Show All Sections</option>
                <option value="kitchen">Kitchen Only</option>
                <option value="toilet">Toilet & Bathroom Only</option>
                <option value="morningTiffin">Morning Tiffin Only</option>
                <option value="nightTiffin">Night Tiffin Only</option>
              </select>
            </div>

            {/* 1. Kitchen Duties */}
            {(filterDutyType === 'all' || filterDutyType === 'kitchen') && (
              <div className="space-y-4">
                <h3 className="text-xl font-extrabold text-slate-800 dark:text-zinc-200 flex items-center gap-2 border-b border-slate-150 dark:border-white/5 pb-2">
                  <ChefHat className="w-5 h-5 text-emerald-500" />
                  Kitchen Duties
                </h3>
                {renderDutyList(kitchenDuties, 'Kitchen Cleaning', <ChefHat className="w-5 h-5" />, 'green')}
              </div>
            )}

            {/* 2. Toilet & Bathroom Duties */}
            {(filterDutyType === 'all' || filterDutyType === 'toilet') && (
              <div className="space-y-4 pt-4">
                <h3 className="text-xl font-extrabold text-slate-800 dark:text-zinc-200 flex items-center gap-2 border-b border-slate-150 dark:border-white/5 pb-2">
                  <Bath className="w-5 h-5 text-blue-500" />
                  Toilet & Bathroom
                </h3>
                {renderDutyList(toiletDuties, 'Toilet Cleaning', <Bath className="w-5 h-5" />, 'blue')}
              </div>
            )}

            {/* 3. Morning Tiffin Duties */}
            {(filterDutyType === 'all' || filterDutyType === 'morningTiffin') && (
              <div className="space-y-4 pt-4">
                <h3 className="text-xl font-extrabold text-slate-800 dark:text-zinc-200 flex items-center gap-2 border-b border-slate-150 dark:border-white/5 pb-2">
                  <Sun className="w-5 h-5 text-orange-500" />
                  Morning Tiffin
                </h3>
                {renderDutyList(morningTiffinDuties, 'Morning Tiffin Pickup', <Sun className="w-5 h-5" />, 'orange')}
              </div>
            )}

            {/* 4. Night Tiffin Duties */}
            {(filterDutyType === 'all' || filterDutyType === 'nightTiffin') && (
              <div className="space-y-4 pt-4">
                <h3 className="text-xl font-extrabold text-slate-800 dark:text-zinc-200 flex items-center gap-2 border-b border-slate-150 dark:border-white/5 pb-2">
                  <Moon className="w-5 h-5 text-purple-500" />
                  Night Tiffin
                </h3>
                {renderDutyList(nightTiffinDuties, 'Night Tiffin Pickup', <Moon className="w-5 h-5" />, 'purple')}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'logs' && (
          <motion.div
            key="logs"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.15 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-slate-800 dark:text-zinc-200">
                Action Audit Log
              </h3>
              <span className="text-xs text-slate-400 font-bold bg-slate-100 dark:bg-white/5 px-2.5 py-1 rounded-full border border-slate-200/50 dark:border-white/5">
                {adminLogs.length} actions recorded
              </span>
            </div>

            {adminLogs.length === 0 ? (
              <GlassCard className="text-center py-16 text-slate-400" hoverEffect={false}>
                <ScrollText className="w-16 h-16 text-indigo-500/20 mx-auto mb-4" />
                <p className="text-lg font-bold text-slate-700 dark:text-slate-300">No Logs Yet</p>
                <p className="text-sm text-slate-400 mt-1">Actions performed by the Admin will appear here.</p>
              </GlassCard>
            ) : (
              <div className="space-y-4">
                {adminLogs.map((log) => {
                  return (
                    <motion.div 
                      layout
                      key={log.id}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {/* Exact 5 Line Example Format Card */}
                      <GlassCard 
                        hoverEffect={false}
                        className="py-4 px-6 border-slate-200/40 border-l-4 border-l-indigo-500 bg-white/30 dark:bg-zinc-950/20"
                      >
                        {/* Material 3 Styled layout showing the exact 5 values cleanly */}
                        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center font-bold text-sm">
                          {/* 1. Date */}
                          <div className="space-y-0.5">
                            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">Date</span>
                            <span className="text-slate-700 dark:text-slate-300">{log.date}</span>
                          </div>
                          
                          {/* 2. Duty Type */}
                          <div className="space-y-0.5">
                            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">Duty Type</span>
                            <span className="text-slate-800 dark:text-white flex items-center gap-1.5">
                              {log.dutyType === 'Kitchen' && <ChefHat className="w-4 h-4 text-emerald-500" />}
                              {log.dutyType === 'Toilet' && <Bath className="w-4 h-4 text-blue-500" />}
                              {log.dutyType === 'Morning Tiffin' && <Sun className="w-4 h-4 text-orange-500" />}
                              {log.dutyType === 'Night Tiffin' && <Moon className="w-4 h-4 text-purple-500" />}
                              {log.dutyType}
                            </span>
                          </div>

                          {/* 3. Members */}
                          <div className="space-y-0.5">
                            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">Assigned Member(s)</span>
                            <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">{log.members}</span>
                          </div>

                          {/* 4. Status */}
                          <div className="space-y-0.5">
                            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">Status Change</span>
                            <span className={`inline-flex px-2 py-0.5 text-xs rounded-full border ${
                              log.status === 'Completed'
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                : log.status === 'Missed'
                                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                                : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                            }`}>
                              {log.status}
                            </span>
                          </div>

                          {/* 5. Details / Logged By */}
                          <div className="space-y-0.5">
                            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">Action Detail</span>
                            <span className="text-slate-500 dark:text-slate-400 text-xs italic">{log.details}</span>
                          </div>
                        </div>
                      </GlassCard>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'members' && (
          <motion.div
            key="members"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.15 }}
            className="space-y-6"
          >
            {/* Create New Member Form */}
            <GlassCard className="p-6 border-white/5">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-4">
                <UserPlus className="w-5 h-5 text-indigo-500" /> Create Member Account
              </h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newMemberName.trim() || !newMemberPassword.trim()) {
                    setMemberError('Name and Password are required.');
                    return;
                  }
                  setMemberError('');
                  setMemberSuccess('');
                  const res = await createMember(
                    newMemberName.trim(),
                    newMemberPassword,
                    hasMorningTiffin,
                    hasNightTiffin,
                    hasCleaning
                  );
                  if (res.success) {
                    setMemberSuccess(`Member "${newMemberName}" created successfully!`);
                    setNewMemberName('');
                    setNewMemberPassword('');
                  } else {
                    setMemberError(res.error || 'Failed to create member.');
                  }
                }}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">Username / Name</label>
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="e.g. Lalit"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-zinc-900/40 text-sm font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/55"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">Password</label>
                  <input
                    type="password"
                    value={newMemberPassword}
                    onChange={(e) => setNewMemberPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-zinc-900/40 text-sm font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/55"
                  />
                </div>

                <div className="md:col-span-2 flex flex-wrap gap-6 py-2">
                  <label className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasCleaning}
                      onChange={(e) => setHasCleaning(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    Cleaning Rotation
                  </label>
                  <label className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasMorningTiffin}
                      onChange={(e) => setHasMorningTiffin(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    Morning Tiffin Duty
                  </label>
                  <label className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasNightTiffin}
                      onChange={(e) => setHasNightTiffin(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    Night Tiffin Duty
                  </label>
                </div>

                {memberError && (
                  <div className="md:col-span-2 p-3 text-xs bg-rose-500/10 border border-rose-500/25 rounded-xl text-rose-500 font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" /> {memberError}
                  </div>
                )}

                {memberSuccess && (
                  <div className="md:col-span-2 p-3 text-xs bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-emerald-500 font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> {memberSuccess}
                  </div>
                )}

                <div className="md:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white text-xs font-bold uppercase transition-all active:scale-95 shadow-md shadow-indigo-500/15 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" /> Add Member
                  </button>
                </div>
              </form>
            </GlassCard>

            {/* Members List */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2 px-1">
                <Users className="w-5 h-5 text-indigo-500" /> Active Member Credentials ({dbMembers.length})
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {dbMembers.map((member) => (
                  <GlassCard
                    key={member.id}
                    className={`p-5 flex justify-between items-center ${
                      member.role === 'admin' ? 'border-indigo-500/30 bg-indigo-500/5' : 'border-slate-200/50 dark:border-white/5'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-800 dark:text-white text-base">
                          {member.name}
                        </span>
                        <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-black ${
                          member.role === 'admin' ? 'bg-indigo-500 text-white' : 'bg-slate-100 dark:bg-white/5 text-slate-400'
                        }`}>
                          {member.role}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-bold space-y-0.5">
                        <p>Password: <span className="font-mono text-indigo-500 dark:text-indigo-400">{member.password}</span></p>
                        <p className="flex flex-wrap gap-2 mt-1">
                          <span className={member.has_cleaning ? 'text-emerald-500' : 'text-slate-500 line-through'}>Cleaning</span>
                          <span className={member.has_morning_tiffin ? 'text-emerald-500' : 'text-slate-500 line-through'}>Morning Tiffin</span>
                          <span className={member.has_night_tiffin ? 'text-emerald-500' : 'text-slate-500 line-through'}>Night Tiffin</span>
                        </p>
                      </div>
                    </div>
                    {member.role !== 'admin' && (
                      <button
                        onClick={async () => {
                          if (member.id && confirm(`Are you sure you want to delete member account for "${member.name}"?`)) {
                            await deleteMember(member.id);
                          }
                        }}
                        className="p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition-all cursor-pointer active:scale-90"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </GlassCard>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
