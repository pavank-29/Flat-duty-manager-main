'use client';

import { useState } from 'react';
import { format, startOfWeek, addDays, addWeeks, subWeeks } from 'date-fns';
import {
  getCleaningDuties,
  getNightTiffinCollector,
  getMorningTiffinCollector,
  DutySettings,
} from '@/utils/dutyEngine';
import { DbMember } from '@/hooks/useAdminData';
import { GlassCard } from './ui/glass-card';
import { ChefHat, Bath, Sun, Moon, ChevronLeft, ChevronRight, CalendarRange } from 'lucide-react';

interface WeekViewProps {
  settings: DutySettings;
  dbMembers?: DbMember[];
  dutyStatuses?: Record<string, 'Completed' | 'Missed' | string>;
  toggleDutyStatus?: (dateStr: string, dutyType: 'kitchen' | 'toilet' | 'morningTiffin' | 'nightTiffin', member: string) => Promise<void>;
  currentUser?: { name: string; role: 'admin' | 'member' } | null;
}

export default function WeekView({ settings, dbMembers, dutyStatuses = {}, toggleDutyStatus, currentUser }: WeekViewProps) {
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(
    startOfWeek(new Date(), { weekStartsOn: 0 })
  );

  const cleanStart = new Date(settings.cleaningStartSunday);
  const nightStart = new Date(settings.nightTiffinStartDate);
  const morningStart = new Date(settings.morningTiffinStartDate);

  // Week navigation
  const nextWeek = () => setCurrentWeekStart(addWeeks(currentWeekStart, 1));
  const prevWeek = () => setCurrentWeekStart(subWeeks(currentWeekStart, 1));
  const goToCurrentWeek = () => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 0 }));

  // Generate 7 days of the week (Sunday -> Saturday)
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));

  const getDayDuties = (date: Date) => {
    const clean = getCleaningDuties(date, cleanStart, dbMembers);
    const night = getNightTiffinCollector(date, nightStart, dbMembers);
    const morning = getMorningTiffinCollector(date, morningStart, dbMembers);
    return { clean, night, morning };
  };

  return (
    <div className="space-y-6">
      {/* Week Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <CalendarRange className="w-8 h-8 text-indigo-500" />
            Weekly Schedule
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Overview of the complete week&apos;s rota (Sunday to Saturday).
          </p>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center gap-2 bg-white/50 dark:bg-black/20 border border-slate-200/50 dark:border-white/5 p-1 rounded-xl backdrop-blur-md shadow-sm self-start sm:self-center">
          <button
            onClick={prevWeek}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={goToCurrentWeek}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-500 text-white hover:bg-indigo-600 transition-colors cursor-pointer"
          >
            Current Week
          </button>
          <button
            onClick={nextWeek}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Week Date Range info */}
      <div className="text-center py-2 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl max-w-sm mx-auto">
        <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
          {format(currentWeekStart, 'MMM dd, yyyy')} — {format(addDays(currentWeekStart, 6), 'MMM dd, yyyy')}
        </p>
      </div>

      {/* Responsive Days List/Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
        {weekDays.map((day) => {
          const { clean, night, morning } = getDayDuties(day);
          const dateStr = format(day, 'yyyy-MM-dd');
          const isTodayDate = dateStr === format(new Date(), 'yyyy-MM-dd');

          return (
            <GlassCard
              key={dateStr}
              hoverEffect={true}
              className={`flex flex-col justify-between space-y-4 border transition-all duration-200 ${
                isTodayDate
                  ? 'bg-indigo-500/5 border-indigo-500 dark:border-indigo-400/80 shadow-[0_0_20px_rgba(99,102,241,0.15)] ring-1 ring-indigo-500/20'
                  : 'bg-white/60 dark:bg-zinc-950/60 border-slate-200/50 dark:border-white/5'
              }`}
            >
              {/* Day Header */}
              <div className="border-b border-slate-200/50 dark:border-white/5 pb-2">
                <p className="text-xs font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                  {format(day, 'EEEE')}
                </p>
                <h4 className="text-lg font-extrabold text-slate-800 dark:text-white mt-0.5">
                  {format(day, 'MMM dd')}
                </h4>
                {isTodayDate && (
                  <span className="inline-block mt-1 text-[10px] font-extrabold text-white bg-indigo-500 px-2 py-0.5 rounded-full uppercase tracking-widest shadow-sm">
                    Today
                  </span>
                )}
              </div>

              {/* Weekly Duties (Kitchen / Toilet) */}
              <div className="space-y-3">
                {/* Kitchen */}
                {clean.kitchen.length > 0 ? (
                  <div
                    className={`flex flex-col gap-1 p-2 rounded-xl border transition-all ${
                      (dutyStatuses[`${dateStr}_kitchen_${clean.kitchen[0]}`] === 'Completed' && (clean.kitchen.length === 1 || dutyStatuses[`${dateStr}_kitchen_${clean.kitchen[1]}`] === 'Completed'))
                        ? 'bg-emerald-500/20 border-emerald-500/40'
                        : 'bg-emerald-500/5 border-emerald-500/10'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      <div className="flex items-center gap-1">
                        <ChefHat className="w-3 h-3" />
                        Kitchen
                      </div>
                      {(dutyStatuses[`${dateStr}_kitchen_${clean.kitchen[0]}`] === 'Completed' && (clean.kitchen.length === 1 || dutyStatuses[`${dateStr}_kitchen_${clean.kitchen[1]}`] === 'Completed')) && (
                        <span className="text-[10px] bg-emerald-500 text-white px-1.5 py-0.5 rounded flex items-center justify-center font-bold">✓</span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-300 space-y-1">
                      <div 
                        onClick={() => {
                          if (toggleDutyStatus && currentUser?.role === 'admin') {
                            toggleDutyStatus(dateStr, 'kitchen', clean.kitchen[0]);
                          }
                        }}
                        className={`flex items-center justify-between p-1 rounded transition-all ${
                          currentUser?.role === 'admin'
                            ? 'cursor-pointer hover:bg-black/5 dark:hover:bg-white/5'
                            : 'opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <span>{clean.kitchen[0]}</span>
                        {dutyStatuses[`${dateStr}_kitchen_${clean.kitchen[0]}`] === 'Completed' && <span className="text-emerald-500">✓</span>}
                      </div>
                      {clean.kitchen.length > 1 && (
                        <div 
                          onClick={() => {
                            if (toggleDutyStatus && currentUser?.role === 'admin') {
                              toggleDutyStatus(dateStr, 'kitchen', clean.kitchen[1]);
                            }
                          }}
                          className={`flex items-center justify-between p-1 rounded text-[10px] text-slate-400 font-semibold transition-all ${
                            currentUser?.role === 'admin'
                              ? 'cursor-pointer hover:bg-black/5 dark:hover:bg-white/5'
                              : 'opacity-50 cursor-not-allowed'
                          }`}
                        >
                          <span>& {clean.kitchen[1]}</span>
                          {dutyStatuses[`${dateStr}_kitchen_${clean.kitchen[1]}`] === 'Completed' && <span className="text-emerald-500">✓</span>}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1 p-2 rounded-xl bg-slate-100/5 border border-dashed border-slate-200/20 dark:border-white/5 opacity-40">
                    <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      <ChefHat className="w-3 h-3" />
                      Kitchen
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">
                      No active duty
                    </div>
                  </div>
                )}

                {/* Toilet */}
                {clean.toilet.length > 0 ? (
                  <div
                    className={`flex flex-col gap-1 p-2 rounded-xl border transition-all ${
                      (dutyStatuses[`${dateStr}_toilet_${clean.toilet[0]}`] === 'Completed' && (clean.toilet.length === 1 || dutyStatuses[`${dateStr}_toilet_${clean.toilet[1]}`] === 'Completed'))
                        ? 'bg-blue-500/20 border-blue-500/40'
                        : 'bg-blue-500/5 border-blue-500/10'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                      <div className="flex items-center gap-1">
                        <Bath className="w-3 h-3" />
                        Toilet
                      </div>
                      {(dutyStatuses[`${dateStr}_toilet_${clean.toilet[0]}`] === 'Completed' && (clean.toilet.length === 1 || dutyStatuses[`${dateStr}_toilet_${clean.toilet[1]}`] === 'Completed')) && (
                        <span className="text-[10px] bg-blue-500 text-white px-1.5 py-0.5 rounded flex items-center justify-center font-bold">✓</span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-300 space-y-1">
                      <div 
                        onClick={() => {
                          if (toggleDutyStatus && currentUser?.role === 'admin') {
                            toggleDutyStatus(dateStr, 'toilet', clean.toilet[0]);
                          }
                        }}
                        className={`flex items-center justify-between p-1 rounded transition-all ${
                          currentUser?.role === 'admin'
                            ? 'cursor-pointer hover:bg-black/5 dark:hover:bg-white/5'
                            : 'opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <span>{clean.toilet[0]}</span>
                        {dutyStatuses[`${dateStr}_toilet_${clean.toilet[0]}`] === 'Completed' && <span className="text-blue-500">✓</span>}
                      </div>
                      {clean.toilet.length > 1 && (
                        <div 
                          onClick={() => {
                            if (toggleDutyStatus && currentUser?.role === 'admin') {
                              toggleDutyStatus(dateStr, 'toilet', clean.toilet[1]);
                            }
                          }}
                          className={`flex items-center justify-between p-1 rounded text-[10px] text-slate-400 font-semibold transition-all ${
                            currentUser?.role === 'admin'
                              ? 'cursor-pointer hover:bg-black/5 dark:hover:bg-white/5'
                              : 'opacity-50 cursor-not-allowed'
                          }`}
                        >
                          <span>& {clean.toilet[1]}</span>
                          {dutyStatuses[`${dateStr}_toilet_${clean.toilet[1]}`] === 'Completed' && <span className="text-blue-500">✓</span>}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1 p-2 rounded-xl bg-slate-100/5 border border-dashed border-slate-200/20 dark:border-white/5 opacity-40">
                    <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      <Bath className="w-3 h-3" />
                      Toilet
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">
                      No active duty
                    </div>
                  </div>
                )}

                {/* Morning Tiffin */}
                <div
                  onClick={() => {
                    if (toggleDutyStatus && morning !== 'No Active Members' && !morning.includes('Rotation Starts')) {
                      if (currentUser?.role === 'admin') {
                        toggleDutyStatus(dateStr, 'morningTiffin', morning);
                      }
                    }
                  }}
                  className={`flex flex-col gap-1 p-2 rounded-xl border transition-all ${
                    (currentUser?.role === 'admin') ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                  } ${
                    dutyStatuses[`${dateStr}_morningTiffin_${morning}`] === 'Completed'
                      ? 'bg-orange-500/20 border-orange-500/40'
                      : 'bg-orange-500/5 border-orange-500/10 hover:bg-orange-500/10'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider">
                    <div className="flex items-center gap-1">
                      <Sun className="w-3 h-3" />
                      Morning
                    </div>
                    {dutyStatuses[`${dateStr}_morningTiffin_${morning}`] === 'Completed' && (
                      <span className="text-[10px] bg-orange-500 text-white px-1.5 py-0.5 rounded flex items-center justify-center font-bold">✓</span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                    {morning}
                  </div>
                </div>

                {/* Night Tiffin */}
                <div
                  onClick={() => {
                    if (toggleDutyStatus && night !== 'No Active Members' && !night.includes('Rotation Starts')) {
                      if (currentUser?.role === 'admin') {
                        toggleDutyStatus(dateStr, 'nightTiffin', night);
                      }
                    }
                  }}
                  className={`flex flex-col gap-1 p-2 rounded-xl border transition-all ${
                    (currentUser?.role === 'admin') ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                  } ${
                    dutyStatuses[`${dateStr}_nightTiffin_${night}`] === 'Completed'
                      ? 'bg-purple-500/20 border-purple-500/40'
                      : 'bg-purple-500/5 border-purple-500/10 hover:bg-purple-500/10'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
                    <div className="flex items-center gap-1">
                      <Moon className="w-3 h-3" />
                      Night
                    </div>
                    {dutyStatuses[`${dateStr}_nightTiffin_${night}`] === 'Completed' && (
                      <span className="text-[10px] bg-purple-500 text-white px-1.5 py-0.5 rounded flex items-center justify-center font-bold">✓</span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                    {night}
                  </div>
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
