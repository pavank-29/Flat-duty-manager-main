'use client';

import { useState } from 'react';
import { format, addDays, startOfDay } from 'date-fns';
import {
  getCleaningDuties,
  getNightTiffinCollector,
  getMorningTiffinCollector,
  MEMBERS,
  DutySettings,
} from '@/utils/dutyEngine';
import { DbMember } from '@/hooks/useAdminData';
import { GlassCard } from './ui/glass-card';
import { Search as SearchIcon, ChefHat, Bath, Sun, Moon, Calendar, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

interface SearchViewProps {
  settings: DutySettings;
  dutyStatuses: Record<string, 'Pending' | 'Completed' | 'Missed'>;
  dbMembers: DbMember[];
}

interface PersonalDuty {
  date: Date;
  dateStr: string;
  type: 'kitchen' | 'toilet' | 'morning' | 'night';
  originalType: 'kitchen' | 'toilet' | 'morningTiffin' | 'nightTiffin';
  role: string; // e.g., 'Chef', 'Cleaner', 'Collector'
}

export default function SearchView({ settings, dutyStatuses, dbMembers }: SearchViewProps) {
  const [selectedMember, setSelectedMember] = useState<string>('');

  const cleanStart = new Date(settings.cleaningStartSunday);
  const nightStart = new Date(settings.nightTiffinStartDate);
  const morningStart = new Date(settings.morningTiffinStartDate);

  // Generate lists of duties for the selected member
  // Let's check past 15 days and upcoming 15 days
  const getMemberDuties = (member: string) => {
    const list: PersonalDuty[] = [];
    const today = startOfDay(new Date());

    // Loop through -15 days to +15 days
    for (let i = -15; i <= 15; i++) {
      const date = addDays(today, i);
      const dateStr = format(date, 'yyyy-MM-dd');
      const clean = getCleaningDuties(date, cleanStart, dbMembers);
      const morning = getMorningTiffinCollector(date, morningStart, dbMembers);
      const night = getNightTiffinCollector(date, nightStart, dbMembers);

      if (clean.kitchen.includes(member)) {
        list.push({ date, dateStr, type: 'kitchen', originalType: 'kitchen', role: 'Kitchen Chef' });
      }
      if (clean.toilet.includes(member)) {
        list.push({ date, dateStr, type: 'toilet', originalType: 'toilet', role: 'Toilet Cleaner' });
      }
      if (morning === member) {
        list.push({ date, dateStr, type: 'morning', originalType: 'morningTiffin', role: 'Morning Tiffin Collector' });
      }
      if (night === member) {
        list.push({ date, dateStr, type: 'night', originalType: 'nightTiffin', role: 'Night Tiffin Collector' });
      }
    }

    // Sort by date chronologically
    return list.sort((a, b) => a.date.getTime() - b.date.getTime());
  };

  const allDuties = selectedMember ? getMemberDuties(selectedMember) : [];
  const today = startOfDay(new Date());

  const pastDuties = allDuties.filter((d) => d.date < today);
  const upcomingDuties = allDuties.filter((d) => d.date >= today);

  const getBadgeStyles = (type: 'kitchen' | 'toilet' | 'morning' | 'night') => {
    switch (type) {
      case 'kitchen':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20';
      case 'toilet':
        return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20';
      case 'morning':
        return 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20';
      case 'night':
        return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20';
    }
  };

  const getIcon = (type: 'kitchen' | 'toilet' | 'morning' | 'night') => {
    switch (type) {
      case 'kitchen':
        return <ChefHat className="w-4 h-4" />;
      case 'toilet':
        return <Bath className="w-4 h-4" />;
      case 'morning':
        return <Sun className="w-4 h-4" />;
      case 'night':
        return <Moon className="w-4 h-4" />;
    }
  };

  const renderStatusBadge = (status: 'Pending' | 'Completed' | 'Missed') => {
    switch (status) {
      case 'Pending':
        return (
          <span className="text-[10px] font-extrabold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider border border-amber-500/20">
            Pending
          </span>
        );
      case 'Completed':
        return (
          <span className="text-[10px] font-extrabold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider border border-emerald-500/20">
            Completed
          </span>
        );
      case 'Missed':
        return (
          <span className="text-[10px] font-extrabold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider border border-rose-500/20">
            Missed
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
          <SearchIcon className="w-8 h-8 text-indigo-500" />
          Member Search
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          Search for a flatmate to inspect their schedule, past duties, and upcoming obligations.
        </p>
      </div>

      {/* Select Box */}
      <GlassCard className="border-indigo-500/15" hoverEffect={false}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
              Select a Member
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Choose a name to filter the calendar.</p>
          </div>
          <select
            value={selectedMember}
            onChange={(e) => setSelectedMember(e.target.value)}
            className="w-full sm:w-64 px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer"
          >
            <option value="">-- Choose Flatmate --</option>
            {(dbMembers && dbMembers.length > 0
              ? dbMembers.filter((m) => m.role === 'member').map((m) => m.name)
              : [...MEMBERS]
            ).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </GlassCard>

      {selectedMember ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Upcoming Duties */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 px-1">
              Upcoming Duties ({upcomingDuties.length})
            </h3>
            {upcomingDuties.length === 0 ? (
              <GlassCard className="text-center py-8 text-slate-400">No upcoming duties scheduled.</GlassCard>
            ) : (
              <div className="space-y-3">
                {upcomingDuties.map((d, i) => {
                  const status = dutyStatuses[`${d.dateStr}_${d.originalType}_${selectedMember}`] || 'Pending';
                  return (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      key={`${d.date.toISOString()}-${d.type}`}
                    >
                      <GlassCard className="py-4 px-5 flex items-center justify-between bg-white/40 dark:bg-zinc-900/40">
                        <div className="flex items-center gap-3">
                          <div className={`p-2.5 rounded-xl ${getBadgeStyles(d.type)}`}>
                            {getIcon(d.type)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                              {d.role}
                            </p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider mt-0.5">
                              {format(d.date, 'EEEE, MMM dd')}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider">
                            {d.date.getTime() === today.getTime() ? 'Today' : 'Upcoming'}
                          </span>
                          {status !== 'Pending' && renderStatusBadge(status)}
                        </div>
                      </GlassCard>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Past Duties */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 px-1">
              Past Duties ({pastDuties.length})
            </h3>
            {pastDuties.length === 0 ? (
              <GlassCard className="text-center py-8 text-slate-400">No past duties found in the selected range.</GlassCard>
            ) : (
              <div className="space-y-3">
                {pastDuties.slice().reverse().map((d, i) => {
                  const status = dutyStatuses[`${d.dateStr}_${d.originalType}_${selectedMember}`] || 'Pending';
                  return (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      key={`${d.date.toISOString()}-${d.type}`}
                    >
                      <GlassCard className="py-4 px-5 flex items-center justify-between bg-slate-50/10 dark:bg-zinc-950/20 border-slate-100/10 dark:border-white/5 opacity-80 hover:opacity-100">
                        <div className="flex items-center gap-3">
                          <div className={`p-2.5 rounded-xl ${getBadgeStyles(d.type)}`}>
                            {getIcon(d.type)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">
                              {d.role}
                            </p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider mt-0.5">
                              {format(d.date, 'EEEE, MMM dd')}
                            </p>
                          </div>
                        </div>
                        {renderStatusBadge(status)}
                      </GlassCard>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <GlassCard className="text-center py-12 text-slate-400" hoverEffect={false}>
          <Calendar className="w-12 h-12 text-indigo-500/30 mx-auto mb-4" />
          <p className="font-semibold text-slate-500">Please select a flatmate above to inspect their schedule.</p>
        </GlassCard>
      )}
    </div>
  );
}
