'use client';

import { useState } from 'react';
import { format, addDays, subDays, startOfDay } from 'date-fns';
import {
  getCleaningDuties,
  getNightTiffinCollector,
  getMorningTiffinCollector,
  DutySettings,
} from '@/utils/dutyEngine';
import { DbMember } from '@/hooks/useAdminData';
import { GlassCard } from './ui/glass-card';
import { ChefHat, Bath, Sun, Moon, ArrowLeft, ArrowRight, Activity, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface TimelineViewProps {
  settings: DutySettings;
  dbMembers?: DbMember[];
  dutyStatuses?: Record<string, 'Completed' | 'Missed' | string>;
  toggleDutyStatus?: (dateStr: string, dutyType: 'kitchen' | 'toilet' | 'morningTiffin' | 'nightTiffin', member: string) => Promise<void>;
  currentUser?: { name: string; role: 'admin' | 'member' } | null;
}

export default function TimelineView({ settings, dbMembers, dutyStatuses = {}, toggleDutyStatus, currentUser }: TimelineViewProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
  const [direction, setDirection] = useState<number>(0); // -1 for left, 1 for right

  const cleanStart = new Date(settings.cleaningStartSunday);
  const nightStart = new Date(settings.nightTiffinStartDate);
  const morningStart = new Date(settings.morningTiffinStartDate);

  const nextDay = () => {
    setDirection(1);
    setSelectedDate((prev) => addDays(prev, 1));
  };

  const prevDay = () => {
    setDirection(-1);
    setSelectedDate((prev) => subDays(prev, 1));
  };

  const goToToday = () => {
    const today = startOfDay(new Date());
    setDirection(selectedDate > today ? -1 : 1);
    setSelectedDate(today);
  };

  const cleaning = getCleaningDuties(selectedDate, cleanStart, dbMembers);
  const nightTiffin = getNightTiffinCollector(selectedDate, nightStart, dbMembers);
  const morningTiffin = getMorningTiffinCollector(selectedDate, morningStart, dbMembers);

  // Animation variants
  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 100 : -100,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -100 : 100,
      opacity: 0,
    }),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <Activity className="w-8 h-8 text-indigo-500" />
            Duty Timeline
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Navigate infinitely through past and future duties day-by-day.
          </p>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center gap-2 bg-white/50 dark:bg-black/20 border border-slate-200/50 dark:border-white/5 p-1 rounded-xl backdrop-blur-md shadow-sm self-start sm:self-center">
          <button
            onClick={prevDay}
            className="flex items-center gap-1 py-2 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Previous
          </button>
          <button
            onClick={goToToday}
            className="flex items-center gap-1.5 py-2 px-4 rounded-lg bg-indigo-500 text-white hover:bg-indigo-600 transition-colors cursor-pointer text-xs font-bold shadow-md shadow-indigo-500/20"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Today
          </button>
          <button
            onClick={nextDay}
            className="flex items-center gap-1 py-2 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer text-xs font-bold"
          >
            Next <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Date display & Assignments wrapper */}
      <div className="overflow-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={selectedDate.toISOString()}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'tween', duration: 0.2 }}
            className="space-y-6"
          >
            {/* Selected Date Card */}
            <div className="text-center py-4">
              <h3 className="text-2xl font-extrabold text-slate-800 dark:text-white">
                {format(selectedDate, 'EEEE, MMMM dd, yyyy')}
              </h3>
              <p className="text-slate-400 dark:text-slate-500 text-xs uppercase tracking-wider font-bold mt-1">
                {selectedDate.getTime() === startOfDay(new Date()).getTime() ? (
                  <span className="text-indigo-500 dark:text-indigo-400 font-extrabold bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/15">Active Today</span>
                ) : (
                  <span>Selected Date</span>
                )}
              </p>
            </div>

            {/* Assignments Layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Cleaning Crew (Kitchen & Toilet) */}
              <GlassCard
                glowColor="green"
                className={`space-y-5 transition-all ${
                  cleaning.kitchen.length > 0 &&
                  (dutyStatuses[`${selectedDate.toISOString()}_kitchen_${cleaning.kitchen[0]}`] === 'Completed' &&
                    dutyStatuses[`${selectedDate.toISOString()}_kitchen_${cleaning.kitchen[1]}`] === 'Completed')
                    ? 'ring-2 ring-emerald-500 bg-emerald-500/5'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-emerald-500/10 pb-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/10">
                    <ChefHat className="w-3.5 h-3.5" />
                    Kitchen Duty
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-medium">Weekly rotate</span>
                    {cleaning.kitchen.length > 0 &&
                      (dutyStatuses[`${selectedDate.toISOString()}_kitchen_${cleaning.kitchen[0]}`] === 'Completed' &&
                        dutyStatuses[`${selectedDate.toISOString()}_kitchen_${cleaning.kitchen[1]}`] === 'Completed') && (
                        <span className="text-[10px] bg-emerald-500 text-white px-2 py-0.5 rounded font-bold">Completed ✓</span>
                      )}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider text-[10px]">Duty team:</p>
                  <div className="flex flex-col gap-2">
                    {cleaning.kitchen.length > 0 ? (
                      <>
                        <div className="flex items-center justify-between p-2 rounded-xl border border-emerald-500/10 bg-emerald-500/5">
                          <span className="text-lg font-extrabold text-slate-800 dark:text-slate-200">{cleaning.kitchen[0]}</span>
                          <button
                            onClick={() => {
                              if (toggleDutyStatus && (currentUser?.role === 'admin' || currentUser?.name !== cleaning.kitchen[0])) {
                                toggleDutyStatus(selectedDate.toISOString(), 'kitchen', cleaning.kitchen[0]);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                              currentUser?.role === 'admin' || currentUser?.name !== cleaning.kitchen[0] ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                            } ${
                              dutyStatuses[`${selectedDate.toISOString()}_kitchen_${cleaning.kitchen[0]}`] === 'Completed'
                                ? 'bg-emerald-500 text-white'
                                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {dutyStatuses[`${selectedDate.toISOString()}_kitchen_${cleaning.kitchen[0]}`] === 'Completed' ? 'Completed ✓' : 'Mark Done'}
                          </button>
                        </div>
                        <div className="flex items-center justify-between p-2 rounded-xl border border-emerald-500/10 bg-emerald-500/5">
                          <span className="text-lg font-extrabold text-slate-800 dark:text-slate-200">{cleaning.kitchen[1]}</span>
                          <button
                            onClick={() => {
                              if (toggleDutyStatus && (currentUser?.role === 'admin' || currentUser?.name !== cleaning.kitchen[1])) {
                                toggleDutyStatus(selectedDate.toISOString(), 'kitchen', cleaning.kitchen[1]);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                              currentUser?.role === 'admin' || currentUser?.name !== cleaning.kitchen[1] ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                            } ${
                              dutyStatuses[`${selectedDate.toISOString()}_kitchen_${cleaning.kitchen[1]}`] === 'Completed'
                                ? 'bg-emerald-500 text-white'
                                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {dutyStatuses[`${selectedDate.toISOString()}_kitchen_${cleaning.kitchen[1]}`] === 'Completed' ? 'Completed ✓' : 'Mark Done'}
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-200">No Duty (Sundays Only)</p>
                    )}
                  </div>
                </div>
              </GlassCard>

              <GlassCard
                glowColor="blue"
                className={`space-y-5 transition-all ${
                  cleaning.toilet.length > 0 &&
                  (dutyStatuses[`${selectedDate.toISOString()}_toilet_${cleaning.toilet[0]}`] === 'Completed' &&
                    dutyStatuses[`${selectedDate.toISOString()}_toilet_${cleaning.toilet[1]}`] === 'Completed')
                    ? 'ring-2 ring-blue-500 bg-blue-500/5'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-blue-500/10 pb-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/10">
                    <Bath className="w-3.5 h-3.5" />
                    Toilet Duty
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-medium">Weekly rotate</span>
                    {cleaning.toilet.length > 0 &&
                      (dutyStatuses[`${selectedDate.toISOString()}_toilet_${cleaning.toilet[0]}`] === 'Completed' &&
                        dutyStatuses[`${selectedDate.toISOString()}_toilet_${cleaning.toilet[1]}`] === 'Completed') && (
                        <span className="text-[10px] bg-blue-500 text-white px-2 py-0.5 rounded font-bold">Completed ✓</span>
                      )}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider text-[10px]">Duty team:</p>
                  <div className="flex flex-col gap-2">
                    {cleaning.toilet.length > 0 ? (
                      <>
                        <div className="flex items-center justify-between p-2 rounded-xl border border-blue-500/10 bg-blue-500/5">
                          <span className="text-lg font-extrabold text-slate-800 dark:text-slate-200">{cleaning.toilet[0]}</span>
                          <button
                            onClick={() => {
                              if (toggleDutyStatus && (currentUser?.role === 'admin' || currentUser?.name !== cleaning.toilet[0])) {
                                toggleDutyStatus(selectedDate.toISOString(), 'toilet', cleaning.toilet[0]);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                              currentUser?.role === 'admin' || currentUser?.name !== cleaning.toilet[0] ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                            } ${
                              dutyStatuses[`${selectedDate.toISOString()}_toilet_${cleaning.toilet[0]}`] === 'Completed'
                                ? 'bg-blue-500 text-white'
                                : 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400'
                            }`}
                          >
                            {dutyStatuses[`${selectedDate.toISOString()}_toilet_${cleaning.toilet[0]}`] === 'Completed' ? 'Completed ✓' : 'Mark Done'}
                          </button>
                        </div>
                        <div className="flex items-center justify-between p-2 rounded-xl border border-blue-500/10 bg-blue-500/5">
                          <span className="text-lg font-extrabold text-slate-800 dark:text-slate-200">{cleaning.toilet[1]}</span>
                          <button
                            onClick={() => {
                              if (toggleDutyStatus && (currentUser?.role === 'admin' || currentUser?.name !== cleaning.toilet[1])) {
                                toggleDutyStatus(selectedDate.toISOString(), 'toilet', cleaning.toilet[1]);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                              currentUser?.role === 'admin' || currentUser?.name !== cleaning.toilet[1] ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                            } ${
                              dutyStatuses[`${selectedDate.toISOString()}_toilet_${cleaning.toilet[1]}`] === 'Completed'
                                ? 'bg-blue-500 text-white'
                                : 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400'
                            }`}
                          >
                            {dutyStatuses[`${selectedDate.toISOString()}_toilet_${cleaning.toilet[1]}`] === 'Completed' ? 'Completed ✓' : 'Mark Done'}
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-200">No Duty (Sundays Only)</p>
                    )}
                  </div>
                </div>
              </GlassCard>

              {/* Tiffin Pickups */}
              <GlassCard
                glowColor="orange"
                className={`space-y-5 transition-all ${
                  dutyStatuses[`${selectedDate.toISOString()}_morningTiffin_${morningTiffin}`] === 'Completed'
                    ? 'ring-2 ring-orange-500 bg-orange-500/5'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-orange-500/10 pb-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/10">
                    <Sun className="w-3.5 h-3.5" />
                    Morning Tiffin
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-medium">Daily rotate</span>
                    {dutyStatuses[`${selectedDate.toISOString()}_morningTiffin_${morningTiffin}`] === 'Completed' && (
                      <span className="text-[10px] bg-orange-500 text-white px-2 py-0.5 rounded font-bold">Completed ✓</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold uppercase">Collector</p>
                    <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-200">
                      {morningTiffin}
                    </p>
                    {morningTiffin !== 'No Active Members' && !morningTiffin.includes('Rotation Starts') && (
                      <button
                        onClick={() => {
                          if (toggleDutyStatus) {
                            if (currentUser?.role === 'admin' || currentUser?.name !== morningTiffin) {
                              toggleDutyStatus(selectedDate.toISOString(), 'morningTiffin', morningTiffin);
                            }
                          }
                        }}
                        className={`mt-2 px-3 py-1.5 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 text-xs font-bold transition-colors ${
                          currentUser?.role === 'admin' || currentUser?.name !== morningTiffin ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                        }`}
                      >
                        Toggle Status
                      </button>
                    )}
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
                    <Sun className="w-6 h-6 text-orange-500" />
                  </div>
                </div>
              </GlassCard>

              <GlassCard
                glowColor="purple"
                className={`space-y-5 transition-all ${
                  dutyStatuses[`${selectedDate.toISOString()}_nightTiffin_${nightTiffin}`] === 'Completed'
                    ? 'ring-2 ring-purple-500 bg-purple-500/5'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-purple-500/10 pb-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/10">
                    <Moon className="w-3.5 h-3.5" />
                    Night Tiffin
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-medium">Daily rotate</span>
                    {dutyStatuses[`${selectedDate.toISOString()}_nightTiffin_${nightTiffin}`] === 'Completed' && (
                      <span className="text-[10px] bg-purple-500 text-white px-2 py-0.5 rounded font-bold">Completed ✓</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold uppercase">Collector</p>
                    <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-200">
                      {nightTiffin}
                    </p>
                    {nightTiffin !== 'No Active Members' && !nightTiffin.includes('Rotation Starts') && (
                      <button
                        onClick={() => {
                          if (toggleDutyStatus) {
                            if (currentUser?.role === 'admin' || currentUser?.name !== nightTiffin) {
                              toggleDutyStatus(selectedDate.toISOString(), 'nightTiffin', nightTiffin);
                            }
                          }
                        }}
                        className={`mt-2 px-3 py-1.5 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 text-xs font-bold transition-colors ${
                          currentUser?.role === 'admin' || currentUser?.name !== nightTiffin ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                        }`}
                      >
                        Toggle Status
                      </button>
                    )}
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                    <Moon className="w-6 h-6 text-purple-500" />
                  </div>
                </div>
              </GlassCard>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
