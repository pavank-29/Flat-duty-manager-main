'use client';

import { useState } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isSameMonth,
  isToday,
} from 'date-fns';
import {
  getCleaningDuties,
  getNightTiffinCollector,
  getMorningTiffinCollector,
  DutySettings,
} from '@/utils/dutyEngine';
import { DbMember } from '@/hooks/useAdminData';
import { GlassCard } from './ui/glass-card';
import { ChefHat, Bath, Sun, Moon, ChevronLeft, ChevronRight, X, CalendarDays } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CalendarViewProps {
  settings: DutySettings;
  dbMembers?: DbMember[];
}

export default function CalendarView({ settings, dbMembers }: CalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const cleanStart = new Date(settings.cleaningStartSunday);
  const nightStart = new Date(settings.nightTiffinStartDate);
  const morningStart = new Date(settings.morningTiffinStartDate);

  // Month navigation
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  // Calendar dates generation
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 0 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

  const days = eachDayOfInterval({ start: startDate, end: endDate });

  const getDayDuties = (date: Date) => {
    const clean = getCleaningDuties(date, cleanStart, dbMembers);
    const night = getNightTiffinCollector(date, nightStart, dbMembers);
    const morning = getMorningTiffinCollector(date, morningStart, dbMembers);
    return { clean, night, morning };
  };

  return (
    <div className="space-y-6">
      {/* Calendar Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <CalendarDays className="w-8 h-8 text-indigo-500" />
            Calendar Schedule
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Browse duties and schedules month-by-month.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-white/50 dark:bg-black/20 border border-slate-200/50 dark:border-white/5 p-1 rounded-xl backdrop-blur-md shadow-sm">
          <button
            onClick={prevMonth}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="px-4 font-bold text-slate-800 dark:text-slate-200 min-w-[120px] text-center">
            {format(currentMonth, 'MMMM yyyy')}
          </span>
          <button
            onClick={nextMonth}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <GlassCard className="p-4 md:p-6" hoverEffect={false}>
        {/* Days of week header */}
        <div className="grid grid-cols-7 gap-2 mb-4 text-center border-b border-slate-200/50 dark:border-white/5 pb-3">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Day Grid */}
        <div className="grid grid-cols-7 gap-2 md:gap-3">
          {days.map((day) => {
            const { clean, night, morning } = getDayDuties(day);
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isDayToday = isToday(day);

            return (
              <div
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                className={`group min-h-[90px] md:min-h-[120px] p-2 border rounded-xl flex flex-col justify-between transition-all duration-200 cursor-pointer ${
                  isDayToday
                    ? 'bg-indigo-500/5 border-indigo-500 dark:border-indigo-400/80 shadow-[0_0_15px_rgba(99,102,241,0.15)]'
                    : isCurrentMonth
                    ? 'bg-white/40 dark:bg-zinc-900/40 border-slate-200/50 dark:border-white/5 hover:border-slate-300 dark:hover:border-white/20'
                    : 'bg-slate-50/10 dark:bg-zinc-950/20 border-slate-100/20 dark:border-white/2 opacity-40 hover:opacity-70'
                }`}
              >
                {/* Date number */}
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs md:text-sm font-bold flex items-center justify-center w-6 h-6 rounded-full transition-colors ${
                      isDayToday
                        ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20'
                        : 'text-slate-700 dark:text-slate-300 group-hover:text-indigo-500'
                    }`}
                  >
                    {format(day, 'd')}
                  </span>
                </div>

                {/* Duty Indicators */}
                <div className="mt-2 space-y-1 overflow-hidden">
                  {/* Cleaning badge */}
                  {clean.kitchen.length > 0 && (
                    <div className="flex items-center gap-1 text-[10px] md:text-xs font-semibold py-0.5 px-1.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/10 truncate">
                      <ChefHat className="w-2.5 h-2.5 shrink-0" />
                      <span className="hidden md:inline truncate">{clean.kitchen[0].split(' ')[0]} & {clean.kitchen[1].split(' ')[0]}</span>
                    </div>
                  )}

                  {/* Toilet badge */}
                  {clean.toilet.length > 0 && (
                    <div className="flex items-center gap-1 text-[10px] md:text-xs font-semibold py-0.5 px-1.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/10 truncate">
                      <Bath className="w-2.5 h-2.5 shrink-0" />
                      <span className="hidden md:inline truncate">{clean.toilet[0].split(' ')[0]} & {clean.toilet[1].split(' ')[0]}</span>
                    </div>
                  )}

                  {/* Morning Tiffin badge */}
                  {!morning.startsWith('Rotation') && (
                    <div className="flex items-center gap-1 text-[10px] md:text-xs font-semibold py-0.5 px-1.5 rounded-md bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/10 truncate">
                      <Sun className="w-2.5 h-2.5 shrink-0" />
                      <span className="hidden md:inline truncate">{morning.split(' ')[0]}</span>
                    </div>
                  )}

                  {/* Night Tiffin badge */}
                  {!night.startsWith('Rotation') && (
                    <div className="flex items-center gap-1 text-[10px] md:text-xs font-semibold py-0.5 px-1.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/10 truncate font-semibold">
                      <Moon className="w-2.5 h-2.5 shrink-0" />
                      <span className="hidden md:inline truncate">{night.split(' ')[0]}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      {/* Modal Dialog */}
      <AnimatePresence>
        {selectedDate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDate(null)}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-md"
            />

            {/* Modal Content */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className="relative w-full max-w-md bg-white/90 dark:bg-zinc-950/95 backdrop-blur-2xl border border-slate-200/50 dark:border-white/10 rounded-2xl shadow-2xl p-6 overflow-hidden z-10"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-white/5 pb-4 mb-4">
                <div>
                  <h3 className="text-xl font-bold text-slate-800 dark:text-white">
                    {format(selectedDate, 'EEEE, MMMM d')}
                  </h3>
                  <p className="text-xs font-semibold text-indigo-500 mt-0.5">DAILY SCHEDULE OVERVIEW</p>
                </div>
                <button
                  onClick={() => setSelectedDate(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Duties Details */}
              <div className="space-y-4">
                {(() => {
                  const { clean, night, morning } = getDayDuties(selectedDate);
                  return (
                    <>
                      {/* Kitchen Duty */}
                      <div className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/10 flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-emerald-500/10 shrink-0">
                          <ChefHat className="w-5 h-5 text-emerald-500" />
                        </div>
                        <div>
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">Kitchen Cleaning Duty</p>
                          <p className="text-base font-bold text-slate-800 dark:text-slate-200 mt-1">
                            {clean.kitchen.join(' & ')}
                          </p>
                        </div>
                      </div>

                      {/* Toilet Duty */}
                      <div className="p-3.5 rounded-xl bg-blue-500/5 border border-blue-500/10 flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-blue-500/10 shrink-0">
                          <Bath className="w-5 h-5 text-blue-500" />
                        </div>
                        <div>
                          <p className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">Toilet / Bathroom Duty</p>
                          <p className="text-base font-bold text-slate-800 dark:text-slate-200 mt-1">
                            {clean.toilet.join(' & ')}
                          </p>
                        </div>
                      </div>

                      {/* Morning Tiffin */}
                      <div className="p-3.5 rounded-xl bg-orange-500/5 border border-orange-500/10 flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-orange-500/10 shrink-0">
                          <Sun className="w-5 h-5 text-orange-500" />
                        </div>
                        <div>
                          <p className="text-xs text-orange-600 dark:text-orange-400 font-bold uppercase tracking-wider">Morning Tiffin Pickup</p>
                          <p className="text-base font-bold text-slate-800 dark:text-slate-200 mt-1">
                            {morning}
                          </p>
                        </div>
                      </div>

                      {/* Night Tiffin */}
                      <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/10 flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-purple-500/10 shrink-0">
                          <Moon className="w-5 h-5 text-purple-500" />
                        </div>
                        <div>
                          <p className="text-xs text-purple-600 dark:text-purple-400 font-bold uppercase tracking-wider">Night Tiffin Pickup</p>
                          <p className="text-base font-bold text-slate-800 dark:text-slate-200 mt-1">
                            {night}
                          </p>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Footer */}
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setSelectedDate(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-800 dark:text-slate-200 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
                >
                  Close Detail
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
