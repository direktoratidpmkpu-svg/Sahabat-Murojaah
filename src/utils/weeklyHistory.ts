import { daysBetweenDateKeys, getLocalDateKey } from './dailyStreak';

export interface DailyHistoryEntry {
  verses: number;
  seconds: number;
}

export type DailyHistoryMap = Record<string, DailyHistoryEntry>;

export interface WeeklyConsistencyPoint {
  dateKey: string;
  dayLabel: string;
  fullDateLabel: string;
  isToday: boolean;
  verses: number;
  minutes: number;
  seconds: number;
}

export interface WeeklyConsistencySummary {
  totalVerses: number;
  totalSeconds: number;
  totalMinutes: number;
  activeDays: number;
  hasActivity: boolean;
}

const SHORT_DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MAX_HISTORY_RETENTION_DAYS = 35;

export function normalizeDailyHistoryMap(
  input: unknown,
  fallbackActivity?: {
    activityDate: string | null;
    versesToday: number;
    secondsToday: number;
  }
): DailyHistoryMap {
  const result: DailyHistoryMap = {};

  if (input && typeof input === 'object' && !Array.isArray(input)) {
    for (const [key, raw] of Object.entries(input as Record<string, unknown>)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      if (!raw || typeof raw !== 'object') continue;
      const entry = raw as Partial<DailyHistoryEntry>;
      const verses =
        typeof entry.verses === 'number' &&
        Number.isFinite(entry.verses) &&
        entry.verses > 0
          ? Math.floor(entry.verses)
          : 0;
      const seconds =
        typeof entry.seconds === 'number' &&
        Number.isFinite(entry.seconds) &&
        entry.seconds > 0
          ? Math.floor(entry.seconds)
          : 0;
      if (verses > 0 || seconds > 0) {
        result[key] = { verses, seconds };
      }
    }
  }

  // Backward-compatible backfill from single-day dailyActivity if missing
  if (
    fallbackActivity?.activityDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(fallbackActivity.activityDate) &&
    (fallbackActivity.versesToday > 0 || fallbackActivity.secondsToday > 0)
  ) {
    const existing = result[fallbackActivity.activityDate];
    result[fallbackActivity.activityDate] = {
      verses: Math.max(existing?.verses ?? 0, Math.floor(fallbackActivity.versesToday)),
      seconds: Math.max(
        existing?.seconds ?? 0,
        Math.floor(fallbackActivity.secondsToday)
      ),
    };
  }

  return result;
}

export function recordDailyHistoryEntry(
  history: DailyHistoryMap,
  delta: { verses?: number; seconds?: number },
  todayKey: string = getLocalDateKey()
): DailyHistoryMap {
  const addVerses =
    typeof delta.verses === 'number' &&
    Number.isFinite(delta.verses) &&
    delta.verses > 0
      ? Math.floor(delta.verses)
      : 0;
  const addSeconds =
    typeof delta.seconds === 'number' &&
    Number.isFinite(delta.seconds) &&
    delta.seconds > 0
      ? Math.floor(delta.seconds)
      : 0;

  const next: DailyHistoryMap = {};
  for (const [dateKey, entry] of Object.entries(history)) {
    const age = daysBetweenDateKeys(dateKey, todayKey);
    if (!Number.isNaN(age) && age <= MAX_HISTORY_RETENTION_DAYS) {
      next[dateKey] = { ...entry };
    }
  }

  if (addVerses > 0 || addSeconds > 0) {
    const prev = next[todayKey] ?? { verses: 0, seconds: 0 };
    next[todayKey] = {
      verses: prev.verses + addVerses,
      seconds: prev.seconds + addSeconds,
    };
  }

  return next;
}

export function buildWeeklyConsistencySeries(
  history: DailyHistoryMap,
  referenceDate: Date = new Date()
): WeeklyConsistencyPoint[] {
  const baseYear = referenceDate.getFullYear();
  const baseMonth = referenceDate.getMonth();
  const baseDay = referenceDate.getDate();

  const points: WeeklyConsistencyPoint[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(baseYear, baseMonth, baseDay - offset);
    const dateKey = getLocalDateKey(d);
    const entry = history[dateKey];
    const verses = entry ? Math.max(0, Math.floor(entry.verses)) : 0;
    const seconds = entry ? Math.max(0, Math.floor(entry.seconds)) : 0;
    const minutes = Math.round((seconds / 60) * 10) / 10;

    const shortDay = SHORT_DAYS_ID[d.getDay()];
    const shortMonth = SHORT_MONTHS_ID[d.getMonth()];
    const isToday = offset === 0;

    points.push({
      dateKey,
      dayLabel: isToday ? 'Hari ini' : shortDay,
      fullDateLabel: `${shortDay}, ${d.getDate()} ${shortMonth}`,
      isToday,
      verses,
      minutes,
      seconds,
    });
  }

  return points;
}

export function getWeeklyConsistencySummary(
  series: WeeklyConsistencyPoint[]
): WeeklyConsistencySummary {
  let totalVerses = 0;
  let totalSeconds = 0;
  let activeDays = 0;

  for (const pt of series) {
    totalVerses += pt.verses;
    totalSeconds += pt.seconds;
    if (pt.verses > 0 || pt.seconds > 0) {
      activeDays++;
    }
  }

  const totalMinutes = Math.round((totalSeconds / 60) * 10) / 10;

  return {
    totalVerses,
    totalSeconds,
    totalMinutes,
    activeDays,
    hasActivity: activeDays > 0,
  };
}

export function formatStudyDurationId(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  if (safe === 0) return '0 mnt';
  if (safe < 60) return `${safe} dtk`;
  const mins = Math.round((safe / 60) * 10) / 10;
  const formatted = Number.isInteger(mins)
    ? String(mins)
    : mins.toFixed(1).replace('.', ',');
  return `${formatted} mnt`;
}
