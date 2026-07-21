'use client';

import React from 'react';
import {
  MEMBERS,
  DutySettings,
  generateAllDuties,
} from '@/utils/dutyEngine';
import { isBefore, startOfDay } from 'date-fns';
import { Penalty, DbMember } from '@/hooks/useAdminData';
import { GlassCard } from './ui/glass-card';
import { BarChart3, ChefHat, Bath, Sun, Moon, Award, Medal, ShieldAlert, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface StatsViewProps {
  settings: DutySettings;
  penalties: Penalty[];
  dutyStatuses: Record<string, 'Pending' | 'Completed' | 'Missed'>;
  dbMembers: DbMember[];
}

export default function StatsView({ settings, penalties, dutyStatuses, dbMembers }: StatsViewProps) {
  
  // Calculate real member statistics
  const getRealMemberStats = (member: string) => {
    // Generate all duties up to today
    const allDuties = generateAllDuties(settings, new Date(), dbMembers);
    
    // Filter for this member
    const memberDuties = allDuties.filter((d) => d.assignedTo.includes(member));
    
    let kitchenCount = 0;
    let toiletCount = 0;
    let morningTiffinCount = 0;
    let nightTiffinCount = 0;
    let missedDuties = 0;

    const today = startOfDay(new Date());

    memberDuties.forEach((duty) => {
      const status = dutyStatuses[`${duty.date.toISOString()}_${duty.type}_${member}`] || 'Pending';
      const isPast = isBefore(duty.date, today);

      if (status === 'Completed') {
        if (duty.type === 'kitchen') kitchenCount++;
        else if (duty.type === 'toilet') toiletCount++;
        else if (duty.type === 'morningTiffin') morningTiffinCount++;
        else if (duty.type === 'nightTiffin') nightTiffinCount++;
      } else if (status === 'Missed' || (status === 'Pending' && isPast)) {
        missedDuties++;
      }
    });

    const totalCompleted = kitchenCount + toiletCount + morningTiffinCount + nightTiffinCount;
    
    // Completion rate
    const decidedCount = totalCompleted + missedDuties;
    const completionPercentage = decidedCount > 0 
      ? Math.round((totalCompleted / decidedCount) * 100) 
      : 100; // Default to 100% if no duties are decided yet

    // Penalty statistics
    const memberPenalties = penalties.filter((p) => p.memberName === member);
    const penaltyCount = memberPenalties.length;
    const paidPenalties = memberPenalties.filter((p) => p.status === 'Paid').length;
    const unpaidPenalties = memberPenalties.filter((p) => p.status === 'Unpaid').length;

    return {
      kitchenCount,
      toiletCount,
      morningTiffinCount,
      nightTiffinCount,
      totalCleaning: kitchenCount + toiletCount,
      totalTiffin: morningTiffinCount + nightTiffinCount,
      totalCompleted,
      completionPercentage,
      missedDuties,
      penaltyCount,
      paidPenalties,
      unpaidPenalties,
      // Field compatible for legacy highlight card checks
      totalDuties: totalCompleted, 
    };
  };

  const membersList = dbMembers && dbMembers.length > 0
    ? dbMembers.filter((m) => m.role === 'member').map((m) => m.name)
    : [...MEMBERS];

  const memberStats = membersList.map((member) => {
    const stats = getRealMemberStats(member);
    return {
      member,
      ...stats,
    };
  });

  // Sort by total completed duties for highlights (fallback to 0 if all equal)
  const sortedStats = [...memberStats].sort((a, b) => b.totalCompleted - a.totalCompleted);
  const highestDuties = sortedStats[0];

  // Find champions
  const cleanChampion = [...memberStats].sort((a, b) => b.totalCleaning - a.totalCleaning)[0];
  const tiffinChampion = [...memberStats].sort((a, b) => b.totalTiffin - a.totalTiffin)[0];

  // Check if there are any completed duties at all to display meaningful highlights
  const hasActivity = memberStats.some((s) => s.totalCompleted > 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
          <BarChart3 className="w-8 h-8 text-indigo-500" />
          Duty Statistics
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          Real performance indexes calculated from completed duties and recorded penalties.
        </p>
      </div>

      {/* Overview/Highlights */}
      {hasActivity ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Top Contributor */}
          <GlassCard className="bg-gradient-to-br from-indigo-500/5 to-purple-500/5 hover:y-0 border-indigo-500/10" hoverEffect={false}>
            <p className="text-xs font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">Top Contributor</p>
            <div className="flex items-center justify-between mt-3">
              <div>
                <p className="text-2xl font-extrabold text-slate-800 dark:text-white">{highestDuties.member}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  Completed {highestDuties.totalCompleted} duties ({highestDuties.completionPercentage}% Rate)
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                <Award className="w-6 h-6 text-indigo-500" />
              </div>
            </div>
          </GlassCard>

          {/* Cleaning Champion */}
          <GlassCard className="bg-gradient-to-br from-emerald-500/5 to-blue-500/5 hover:y-0 border-emerald-500/10" hoverEffect={false}>
            <p className="text-xs font-bold text-emerald-500 dark:text-emerald-400 uppercase tracking-wider">Cleaning Champion</p>
            <div className="flex items-center justify-between mt-3">
              <div>
                <p className="text-2xl font-extrabold text-slate-800 dark:text-white">{cleanChampion.member}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  {cleanChampion.totalCleaning} cleanings (Kitchen: {cleanChampion.kitchenCount}, Toilet: {cleanChampion.toiletCount})
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <Medal className="w-6 h-6 text-emerald-500" />
              </div>
            </div>
          </GlassCard>

          {/* Tiffin Champ */}
          <GlassCard className="bg-gradient-to-br from-orange-500/5 to-purple-500/5 hover:y-0 border-orange-500/10" hoverEffect={false}>
            <p className="text-xs font-bold text-orange-500 dark:text-orange-400 uppercase tracking-wider">Tiffin Collector Champ</p>
            <div className="flex items-center justify-between mt-3">
              <div>
                <p className="text-2xl font-extrabold text-slate-800 dark:text-white">{tiffinChampion.member}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  Collected {tiffinChampion.totalTiffin} tiffins (Morning: {tiffinChampion.morningTiffinCount}, Night: {tiffinChampion.nightTiffinCount})
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
                <Medal className="w-6 h-6 text-orange-500" />
              </div>
            </div>
          </GlassCard>
        </div>
      ) : (
        <div className="p-4 bg-slate-50 dark:bg-zinc-900/40 border border-slate-200/50 dark:border-white/5 rounded-2xl text-center text-xs font-semibold text-slate-400">
          Highlights will activate when duty completions are recorded in the Admin Panel.
        </div>
      )}

      {/* Statistics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {memberStats.map((stats, index) => {
          return (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              key={stats.member}
            >
              <GlassCard className="space-y-4 hover:border-indigo-500/30">
                {/* Header Row */}
                <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-white/5 pb-2">
                  <h3 className="font-extrabold text-lg text-slate-800 dark:text-white">
                    {stats.member}
                  </h3>
                  <span className="text-xs font-bold text-indigo-500 bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/15">
                    {stats.totalCompleted} Completed
                  </span>
                </div>

                {/* Completion Rate / Performance Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-400">
                    <span>Completion Rate</span>
                    <span className={`${stats.completionPercentage < 50 ? 'text-rose-500' : stats.completionPercentage < 80 ? 'text-amber-500' : 'text-emerald-500'}`}>
                      {stats.completionPercentage}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${stats.completionPercentage}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className={`h-full rounded-full ${
                        stats.completionPercentage < 50 
                          ? 'bg-rose-500' 
                          : stats.completionPercentage < 80 
                          ? 'bg-amber-500' 
                          : 'bg-emerald-500'
                      }`}
                    />
                  </div>
                </div>

                {/* Duty Details Grid */}
                <div className="grid grid-cols-2 gap-2 pt-2 text-xs font-semibold">
                  <div className="flex items-center gap-1.5 p-2 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                    <ChefHat className="w-3.5 h-3.5 text-emerald-500" />
                    <div>
                      <p className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Kitchen</p>
                      <p className="font-bold text-slate-700 dark:text-slate-300">{stats.kitchenCount} Done</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 p-2 rounded-lg bg-blue-500/5 border border-blue-500/10">
                    <Bath className="w-3.5 h-3.5 text-blue-500" />
                    <div>
                      <p className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Toilet</p>
                      <p className="font-bold text-slate-700 dark:text-slate-300">{stats.toiletCount} Done</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 p-2 rounded-lg bg-orange-500/5 border border-orange-500/10">
                    <Sun className="w-3.5 h-3.5 text-orange-500" />
                    <div>
                      <p className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Morning</p>
                      <p className="font-bold text-slate-700 dark:text-slate-300">{stats.morningTiffinCount} Done</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 p-2 rounded-lg bg-purple-500/5 border border-purple-500/10">
                    <Moon className="w-3.5 h-3.5 text-purple-500" />
                    <div>
                      <p className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Night</p>
                      <p className="font-bold text-slate-700 dark:text-slate-300">{stats.nightTiffinCount} Done</p>
                    </div>
                  </div>

                  {/* Missed Duties */}
                  <div className="flex items-center gap-1.5 p-2 rounded-lg bg-rose-500/5 border border-rose-500/10 col-span-2">
                    <XCircle className="w-3.5 h-3.5 text-rose-500" />
                    <div className="flex justify-between w-full pr-1">
                      <div>
                        <p className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Missed Duties</p>
                        <p className="font-bold text-rose-600 dark:text-rose-400">{stats.missedDuties} Times</p>
                      </div>
                    </div>
                  </div>

                  {/* Penalty stats details */}
                  <div className="flex flex-col gap-1 p-2 rounded-lg bg-slate-50 dark:bg-zinc-900/50 border border-slate-100 dark:border-white/5 col-span-2 text-[10px] space-y-1">
                    <div className="flex items-center justify-between text-slate-400 font-bold uppercase tracking-wider">
                      <span className="flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                        Penalties ({stats.penaltyCount})
                      </span>
                    </div>
                    <div className="flex justify-between text-xs pt-0.5 border-t border-slate-200/50 dark:border-white/5 mt-1 font-bold">
                      <span className="text-blue-500">Paid: {stats.paidPenalties}</span>
                      <span className="text-rose-500">Unpaid: {stats.unpaidPenalties}</span>
                    </div>
                  </div>

                </div>
              </GlassCard>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
