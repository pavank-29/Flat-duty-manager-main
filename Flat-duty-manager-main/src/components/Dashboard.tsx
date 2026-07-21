'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import {
  getCleaningDuties,
  getNightTiffinCollector,
  getMorningTiffinCollector,
  getNextDutyDays,
  MEMBERS,
  DutySettings,
} from '@/utils/dutyEngine';
import { DbMember } from '@/hooks/useAdminData';
import { GlassCard } from './ui/glass-card';
import { ChefHat, Bath, Sparkles, Sun, Moon, Calendar, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

interface DashboardProps {
  settings: DutySettings;
  onNavigate: (view: string) => void;
  dutyStatuses: Record<string, 'Pending' | 'Completed' | 'Missed'>;
  currentUser: { name: string; role: 'admin' | 'member' } | null;
  dbMembers: DbMember[];
}

export default function Dashboard({ settings, onNavigate, dutyStatuses, currentUser, dbMembers }: DashboardProps) {
  const selectedMember = currentUser ? currentUser.name : '';
  const activeMemberNames = dbMembers && dbMembers.length > 0
    ? dbMembers.filter((m) => m.role === 'member').map((m) => m.name)
    : [...MEMBERS];
  const [today, setToday] = useState<Date>(new Date());

  // Keep date updated
  useEffect(() => {
    setToday(new Date());
    const timer = setInterval(() => setToday(new Date()), 60000); // refresh every minute
    return () => clearInterval(timer);
  }, []);

  const todayStr = format(today, 'yyyy-MM-dd');

  const renderStatusBadge = (status: 'Pending' | 'Completed' | 'Missed') => {
    switch (status) {
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            Pending
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            Completed
          </span>
        );
      case 'Missed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            Missed
          </span>
        );
    }
  };


  const cleanStart = new Date(settings.cleaningStartSunday);
  const nightStart = new Date(settings.nightTiffinStartDate);
  const morningStart = new Date(settings.morningTiffinStartDate);

  // Calculations for today
  const cleaning = getCleaningDuties(today, cleanStart, dbMembers);
  const nightTiffin = getNightTiffinCollector(today, nightStart, dbMembers);
  const morningTiffin = getMorningTiffinCollector(today, morningStart, dbMembers);

  // Countdown calculations if a member is selected
  const countdowns = selectedMember
    ? {
        kitchen: getNextDutyDays(selectedMember, settings, today, 'kitchen', dbMembers),
        toilet: getNextDutyDays(selectedMember, settings, today, 'toilet', dbMembers),
        morning: getNextDutyDays(selectedMember, settings, today, 'morningTiffin', dbMembers),
        night: getNextDutyDays(selectedMember, settings, today, 'nightTiffin', dbMembers),
      }
    : null;

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  } as const;

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1, transition: { type: 'spring' as const, stiffness: 100 } },
  } as const;

  return (
    <div className="space-y-8">
      {/* Welcome & Date Section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 dark:from-white dark:via-indigo-200 dark:to-white bg-clip-text text-transparent">
            Flat Duty Manager
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">
            Automated flatmate schedules, rotating every week and day.
          </p>
        </div>
        <GlassCard className="py-3 px-6 flex items-center gap-3 border-indigo-500/20 dark:border-indigo-500/30 shadow-indigo-500/5 bg-indigo-500/5 hover:y-0" hoverEffect={false}>
          <Calendar className="w-5 h-5 text-indigo-500" />
          <div className="text-right">
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold">Today&apos;s Date</p>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{format(today, 'EEEE, MMMM dd, yyyy')}</p>
          </div>
        </GlassCard>
      </div>

      {/* Today's Duties Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        {/* Kitchen Duty */}
        <motion.div variants={itemVariants}>
          <GlassCard glowColor="green" className="h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <ChefHat className="w-3.5 h-3.5" />
                  Kitchen Duty
                </span>
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500">Weekly Rotation</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-2">Today&apos;s Kitchen Chefs</h3>
              <div className="flex flex-col gap-2 mt-4">
                {cleaning.kitchen.length > 0 ? (
                  cleaning.kitchen.map((member) => {
                    const status = dutyStatuses[`${todayStr}_kitchen_${member}`] || 'Pending';
                    return (
                      <div
                        key={member}
                        className="flex flex-col p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10 dark:bg-emerald-500/5 dark:border-emerald-500/10"
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{member}</span>
                          {renderStatusBadge(status)}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-4 rounded-xl bg-slate-100/5 border border-dashed border-slate-200/20 dark:border-white/5 text-center text-slate-400 dark:text-slate-500 font-medium text-sm">
                    No active duty today. Next cleaning on Sunday.
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={() => onNavigate('week')}
              className="mt-6 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:gap-2 transition-all duration-200 cursor-pointer self-start"
            >
              See Week Schedule <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </GlassCard>
        </motion.div>

        {/* Toilet Duty */}
        <motion.div variants={itemVariants}>
          <GlassCard glowColor="blue" className="h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                  <Bath className="w-3.5 h-3.5" />
                  Toilet / Bathroom
                </span>
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500">Weekly Rotation</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-2">Today&apos;s Cleaning Crew</h3>
              <div className="flex flex-col gap-2 mt-4">
                {cleaning.toilet.length > 0 ? (
                  cleaning.toilet.map((member) => {
                    const status = dutyStatuses[`${todayStr}_toilet_${member}`] || 'Pending';
                    return (
                      <div
                        key={member}
                        className="flex flex-col p-3 rounded-xl bg-blue-500/5 border border-blue-500/10 dark:bg-blue-500/5 dark:border-blue-500/10"
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{member}</span>
                          {renderStatusBadge(status)}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-4 rounded-xl bg-slate-100/5 border border-dashed border-slate-200/20 dark:border-white/5 text-center text-slate-400 dark:text-slate-500 font-medium text-sm">
                    No active duty today. Next cleaning on Sunday.
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={() => onNavigate('week')}
              className="mt-6 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:gap-2 transition-all duration-200 cursor-pointer self-start"
            >
              See Week Schedule <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </GlassCard>
        </motion.div>

        {/* Morning Tiffin */}
        <motion.div variants={itemVariants}>
          <GlassCard glowColor="orange" className="h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                  <Sun className="w-3.5 h-3.5" />
                  Morning Tiffin
                </span>
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500">Daily Rotation (4 Members)</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-2">Morning Collector</h3>
              <div className="mt-4 p-4 rounded-xl bg-orange-500/5 border border-orange-500/10 flex flex-col gap-3">
                <div className="flex items-center justify-between w-full">
                  <div>
                    <div className="flex items-center gap-3">
                      <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">{morningTiffin}</p>
                      {activeMemberNames.includes(morningTiffin) && 
                        renderStatusBadge(dutyStatuses[`${todayStr}_morningTiffin_${morningTiffin}`] || 'Pending')
                      }
                    </div>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Responsible for morning pickup today</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
                    <Sun className="w-6 h-6 text-orange-500 animate-pulse" />
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={() => onNavigate('timeline')}
              className="mt-6 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:gap-2 transition-all duration-200 cursor-pointer self-start"
            >
              Go to Timeline <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </GlassCard>
        </motion.div>

        {/* Night Tiffin */}
        <motion.div variants={itemVariants}>
          <GlassCard glowColor="purple" className="h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                  <Moon className="w-3.5 h-3.5" />
                  Night Tiffin
                </span>
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500">Daily Rotation (6 Members)</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-2">Night Collector</h3>
              <div className="mt-4 p-4 rounded-xl bg-purple-500/5 border border-purple-500/10 flex flex-col gap-3">
                <div className="flex items-center justify-between w-full">
                  <div>
                    <div className="flex items-center gap-3">
                      <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">{nightTiffin}</p>
                      {activeMemberNames.includes(nightTiffin) && 
                        renderStatusBadge(dutyStatuses[`${todayStr}_nightTiffin_${nightTiffin}`] || 'Pending')
                      }
                    </div>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Responsible for evening pickup today</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center shrink-0">
                    <Moon className="w-6 h-6 text-purple-500 animate-pulse" />
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={() => onNavigate('timeline')}
              className="mt-6 inline-flex items-center gap-1 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:gap-2 transition-all duration-200 cursor-pointer self-start"
            >
              Go to Timeline <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </GlassCard>
        </motion.div>
      </motion.div>

      {/* Personalized Countdown Section */}
      {selectedMember && countdowns && (
        <GlassCard className="border-indigo-500/15">
          <div className="space-y-2 mb-6">
            <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-indigo-500" />
              Your Custom Schedule ({selectedMember})
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Personalized countdowns and rotation schedules for your upcoming duties.
            </p>
          </div>
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {/* Kitchen Countdown */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/10">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
                <ChefHat className="w-5 h-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Kitchen Duty</p>
                <p className="text-lg font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                  {countdowns.kitchen === 0 ? (
                    <span className="text-emerald-500 font-extrabold animate-pulse">Active Today</span>
                  ) : countdowns.kitchen === 1 ? (
                    'Tomorrow'
                  ) : (
                    `In ${countdowns.kitchen} days`
                  )}
                </p>
              </div>
            </div>

            {/* Toilet Countdown */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-blue-500/5 border border-blue-500/10">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">
                <Bath className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Toilet Cleaning</p>
                <p className="text-lg font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                  {countdowns.toilet === 0 ? (
                    <span className="text-blue-500 font-extrabold animate-pulse">Active Today</span>
                  ) : countdowns.toilet === 1 ? (
                    'Tomorrow'
                  ) : (
                    `In ${countdowns.toilet} days`
                  )}
                </p>
              </div>
            </div>

            {/* Morning Tiffin Countdown */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-orange-500/5 border border-orange-500/10">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center shrink-0">
                <Sun className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Morning Tiffin</p>
                <p className="text-lg font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                  {countdowns.morning === -1 ? (
                    <span className="text-slate-400 dark:text-slate-500 text-sm font-semibold italic">Exempt</span>
                  ) : countdowns.morning === 0 ? (
                    <span className="text-orange-500 font-extrabold animate-pulse">Active Today</span>
                  ) : countdowns.morning === 1 ? (
                    'Tomorrow'
                  ) : (
                    `In ${countdowns.morning} days`
                  )}
                </p>
              </div>
            </div>

            {/* Night Tiffin Countdown */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-purple-500/5 border border-purple-500/10">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center shrink-0">
                <Moon className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Night Tiffin</p>
                <p className="text-lg font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                  {countdowns.night === 0 ? (
                    <span className="text-purple-500 font-extrabold animate-pulse">Active Today</span>
                  ) : countdowns.night === 1 ? (
                    'Tomorrow'
                  ) : (
                    `In ${countdowns.night} days`
                  )}
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
