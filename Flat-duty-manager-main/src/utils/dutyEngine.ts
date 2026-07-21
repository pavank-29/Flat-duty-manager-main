import {
  differenceInCalendarWeeks,
  differenceInCalendarDays,
  startOfWeek,
  addDays,
  isBefore,
  startOfDay,
  format,
} from 'date-fns';

export const MEMBERS = [
  "Ayush",
  "Siddhant",
  "Pavan",
  "Lalit",
  "Krish",
  "Siddhant Surana"
] as const;

export type Member = typeof MEMBERS[number];

export const CLEANING_PAIRS = [
  ["Ayush", "Siddhant"], // Pair 1
  ["Pavan", "Lalit"],   // Pair 2
  ["Krish", "Siddhant Surana"] // Pair 3
] as const;

export const NIGHT_TIFFIN_MEMBERS = MEMBERS; // All 6 members
export const MORNING_TIFFIN_MEMBERS = ["Ayush", "Siddhant", "Pavan", "Lalit"] as const; // Only 4 members

export interface DutySettings {
  cleaningStartSunday: string; // ISO string YYYY-MM-DD
  nightTiffinStartDate: string; // ISO string YYYY-MM-DD
  morningTiffinStartDate: string; // ISO string YYYY-MM-DD
}

export const DEFAULT_SETTINGS: DutySettings = {
  cleaningStartSunday: "2026-07-12",
  nightTiffinStartDate: "2026-07-20",
  morningTiffinStartDate: "2026-07-20",
};

export interface MemberConfig {
  name: string;
  has_morning_tiffin: boolean;
  has_night_tiffin: boolean;
  has_cleaning: boolean;
}

// Modulo helper for handling negative numbers correctly in rotation
const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * Calculates the cleaning duties (Kitchen & Toilet) for a given date.
 * Kitchen and bathroom duties are only active on Sundays.
 */
export function getCleaningDuties(date: Date, startSunday: Date, membersList?: MemberConfig[]) {
  // Check if the query date is a Sunday
  const isCleaningDay = date.getDay() === 0;

  // Filter cleaning members dynamically
  const cleaningMembers = membersList && membersList.length > 0
    ? membersList.filter((m) => m.has_cleaning).map((m) => m.name).sort((a, b) => {
        const idxA = MEMBERS.indexOf(a as Member);
        const idxB = MEMBERS.indexOf(b as Member);
        return (idxA !== -1 ? idxA : 999) - (idxB !== -1 ? idxB : 999);
      })
    : [...MEMBERS];

  if (!isCleaningDay) {
    return {
      kitchen: [] as string[],
      toilet: [] as string[],
      noDuty: cleaningMembers,
      isCleaningDay: false,
    };
  }

  // Find Sunday of the week containing 'date'
  const querySunday = startOfWeek(date, { weekStartsOn: 0 });
  const startSun = startOfWeek(startSunday, { weekStartsOn: 0 });

  const weeksDiff = differenceInCalendarWeeks(querySunday, startSun, { weekStartsOn: 0 });

  // Generate cleaning pairs dynamically
  let cleaningPairs: string[][] = [];
  if (membersList && membersList.length > 0) {
    for (let i = 0; i < cleaningMembers.length; i += 2) {
      if (i + 1 < cleaningMembers.length) {
        cleaningPairs.push([cleaningMembers[i], cleaningMembers[i + 1]]);
      } else {
        cleaningPairs.push([cleaningMembers[i]]);
      }
    }
  } else {
    cleaningPairs = CLEANING_PAIRS.map((p) => [...p]);
  }

  const numPairs = cleaningPairs.length || 1;
  const cycleIndex = mod(weeksDiff, numPairs);

  const kitchenPair = cleaningPairs[cycleIndex] || [];
  const toiletPair = cleaningPairs[(cycleIndex + 1) % numPairs] || [];

  const noDutyPair: string[] = [];
  cleaningPairs.forEach((pair, idx) => {
    if (idx !== cycleIndex && idx !== (cycleIndex + 1) % numPairs) {
      noDutyPair.push(...pair);
    }
  });

  return {
    kitchen: kitchenPair,
    toilet: toiletPair,
    noDuty: noDutyPair,
    isCleaningDay: true,
  };
}

export function getNightTiffinCollector(date: Date, startDate: Date, membersList?: MemberConfig[]): string {
  const sDate = startOfDay(startDate);
  const qDate = startOfDay(date);
  if (isBefore(qDate, sDate)) {
    return `Rotation Starts on ${format(sDate, 'dd MMMM yyyy')}`;
  }

  const nightMembers = membersList && membersList.length > 0
    ? membersList.filter((m) => m.has_night_tiffin).map((m) => m.name).sort((a, b) => {
        const idxA = MEMBERS.indexOf(a as Member);
        const idxB = MEMBERS.indexOf(b as Member);
        return (idxA !== -1 ? idxA : 999) - (idxB !== -1 ? idxB : 999);
      })
    : [...NIGHT_TIFFIN_MEMBERS];

  if (nightMembers.length === 0) return 'No Active Members';

  const daysDiff = differenceInCalendarDays(qDate, sDate);
  const index = mod(daysDiff, nightMembers.length);
  return nightMembers[index];
}

export function getMorningTiffinCollector(date: Date, startDate: Date, membersList?: MemberConfig[]): string {
  const sDate = startOfDay(startDate);
  const qDate = startOfDay(date);
  if (isBefore(qDate, sDate)) {
    return `Rotation Starts on ${format(sDate, 'dd MMMM yyyy')}`;
  }

  const morningMembers = membersList && membersList.length > 0
    ? membersList.filter((m) => m.has_morning_tiffin).map((m) => m.name).sort((a, b) => {
        const idxA = MEMBERS.indexOf(a as Member);
        const idxB = MEMBERS.indexOf(b as Member);
        return (idxA !== -1 ? idxA : 999) - (idxB !== -1 ? idxB : 999);
      })
    : [...MORNING_TIFFIN_MEMBERS];

  if (morningMembers.length === 0) return 'No Active Members';

  const daysDiff = differenceInCalendarDays(qDate, sDate);
  const index = mod(daysDiff, morningMembers.length);
  return morningMembers[index];
}

/**
 * Calculates statistics for all members from the start date to the current end date
 */
export function getMemberStats(
  member: string,
  settings: DutySettings,
  endDate: Date,
  membersList?: MemberConfig[]
) {
  const cleanStart = startOfDay(new Date(settings.cleaningStartSunday));
  const nightStart = startOfDay(new Date(settings.nightTiffinStartDate));
  const morningStart = startOfDay(new Date(settings.morningTiffinStartDate));
  const end = startOfDay(endDate);

  let kitchenCount = 0;
  let toiletCount = 0;
  let nightTiffinCount = 0;
  let morningTiffinCount = 0;

  // 1. Cleaning Duties (Weekly loop)
  if (!isBefore(end, cleanStart)) {
    let currentWeek = cleanStart;
    while (!isBefore(end, currentWeek)) {
      const duties = getCleaningDuties(currentWeek, cleanStart, membersList);
      if (duties.kitchen.includes(member)) kitchenCount++;
      if (duties.toilet.includes(member)) toiletCount++;
      currentWeek = addDays(currentWeek, 7);
    }
  }

  // 2. Night Tiffin Duties (Daily loop)
  if (!isBefore(end, nightStart)) {
    let currentDay = nightStart;
    const limit = differenceInCalendarDays(end, nightStart);
    for (let i = 0; i <= limit; i++) {
      const collector = getNightTiffinCollector(currentDay, nightStart, membersList);
      if (collector === member) nightTiffinCount++;
      currentDay = addDays(currentDay, 1);
    }
  }

  // 3. Morning Tiffin Duties (Daily loop)
  if (!isBefore(end, morningStart)) {
    let currentDay = morningStart;
    const limit = differenceInCalendarDays(end, morningStart);
    for (let i = 0; i <= limit; i++) {
      const collector = getMorningTiffinCollector(currentDay, morningStart, membersList);
      if (collector === member) morningTiffinCount++;
      currentDay = addDays(currentDay, 1);
    }
  }

  return {
    kitchenCount,
    toiletCount,
    nightTiffinCount,
    morningTiffinCount,
    totalCleaning: kitchenCount + toiletCount,
    totalTiffin: nightTiffinCount + morningTiffinCount,
    totalDuties: kitchenCount + toiletCount + nightTiffinCount + morningTiffinCount,
  };
}

/**
 * Calculates the number of days until a member's next duty of a specific type.
 * Returns -1 if they never have that duty.
 */
export function getNextDutyDays(
  member: string,
  settings: DutySettings,
  fromDate: Date,
  dutyType: 'kitchen' | 'toilet' | 'morningTiffin' | 'nightTiffin',
  membersList?: MemberConfig[]
): number {
  const from = startOfDay(fromDate);
  const cleanStart = startOfDay(new Date(settings.cleaningStartSunday));
  const nightStart = startOfDay(new Date(settings.nightTiffinStartDate));
  const morningStart = startOfDay(new Date(settings.morningTiffinStartDate));

  if (dutyType === 'morningTiffin') {
    const morningMembers = membersList && membersList.length > 0
      ? membersList.filter((m) => m.has_morning_tiffin).map((m) => m.name)
      : [...MORNING_TIFFIN_MEMBERS];
    if (!morningMembers.includes(member)) return -1;
  }

  if (dutyType === 'nightTiffin') {
    const nightMembers = membersList && membersList.length > 0
      ? membersList.filter((m) => m.has_night_tiffin).map((m) => m.name)
      : [...NIGHT_TIFFIN_MEMBERS];
    if (!nightMembers.includes(member)) return -1;
  }

  if (dutyType === 'kitchen' || dutyType === 'toilet') {
    const cleaningMembers = membersList && membersList.length > 0
      ? membersList.filter((m) => m.has_cleaning).map((m) => m.name)
      : [...MEMBERS];
    if (!cleaningMembers.includes(member)) return -1;
  }

  // Iterate up to 100 days ahead to find the next occurrence
  for (let i = 0; i < 100; i++) {
    const checkDate = addDays(from, i);
    
    if (dutyType === 'kitchen') {
      const duties = getCleaningDuties(checkDate, cleanStart, membersList);
      if (duties.kitchen.includes(member)) {
        return i;
      }
    } else if (dutyType === 'toilet') {
      const duties = getCleaningDuties(checkDate, cleanStart, membersList);
      if (duties.toilet.includes(member)) {
        return i;
      }
    } else if (dutyType === 'nightTiffin') {
      const collector = getNightTiffinCollector(checkDate, nightStart, membersList);
      if (collector === member) {
        return i;
      }
    } else if (dutyType === 'morningTiffin') {
      const collector = getMorningTiffinCollector(checkDate, morningStart, membersList);
      if (collector === member) {
        return i;
      }
    }
  }

  return -1;
}

export interface ScheduledDuty {
  id: string; // e.g. "2026-07-20_kitchen"
  dateStr: string; // "2026-07-20"
  date: Date;
  type: 'kitchen' | 'toilet' | 'morningTiffin' | 'nightTiffin';
  assignedTo: string[];
}

export function generateAllDuties(
  settings: DutySettings,
  endDate: Date = new Date(),
  membersList?: MemberConfig[]
): ScheduledDuty[] {
  const duties: ScheduledDuty[] = [];
  const cleanStart = startOfDay(new Date(settings.cleaningStartSunday));
  const morningStart = startOfDay(new Date(settings.morningTiffinStartDate));
  const nightStart = startOfDay(new Date(settings.nightTiffinStartDate));
  const end = startOfDay(endDate);

  // 1. Kitchen & Toilet: Weekly on Sundays
  if (!isBefore(end, cleanStart)) {
    let current = cleanStart;
    while (!isBefore(end, current)) {
      const clean = getCleaningDuties(current, cleanStart, membersList);
      const dateStr = format(current, 'yyyy-MM-dd');
      
      if (clean.isCleaningDay) {
        // Kitchen
        if (clean.kitchen.length > 0) {
          duties.push({
            id: `${dateStr}_kitchen`,
            dateStr,
            date: current,
            type: 'kitchen',
            assignedTo: [...clean.kitchen],
          });
        }

        // Toilet
        if (clean.toilet.length > 0) {
          duties.push({
            id: `${dateStr}_toilet`,
            dateStr,
            date: current,
            type: 'toilet',
            assignedTo: [...clean.toilet],
          });
        }
      }

      current = addDays(current, 7);
    }
  }

  // 2. Morning Tiffin: Daily
  if (!isBefore(end, morningStart)) {
    let current = morningStart;
    while (!isBefore(end, current)) {
      const collector = getMorningTiffinCollector(current, morningStart, membersList);
      const dateStr = format(current, 'yyyy-MM-dd');
      
      duties.push({
        id: `${dateStr}_morningTiffin`,
        dateStr,
        date: current,
        type: 'morningTiffin',
        assignedTo: [collector],
      });

      current = addDays(current, 1);
    }
  }

  // 3. Night Tiffin: Daily
  if (!isBefore(end, nightStart)) {
    let current = nightStart;
    while (!isBefore(end, current)) {
      const collector = getNightTiffinCollector(current, nightStart, membersList);
      const dateStr = format(current, 'yyyy-MM-dd');
      
      duties.push({
        id: `${dateStr}_nightTiffin`,
        dateStr,
        date: current,
        type: 'nightTiffin',
        assignedTo: [collector],
      });

      current = addDays(current, 1);
    }
  }

  return duties;
}
