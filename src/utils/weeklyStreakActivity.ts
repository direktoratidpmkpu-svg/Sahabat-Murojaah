import {
  daysBetweenDateKeys,
  getEffectiveDailyStreak,
  getLocalDateKey,
  hasCompletedToday,
  type DailyStreakState,
} from './dailyStreak';
import type { DailyTargetConfig } from './dailyTarget';
import {
  buildWeeklyConsistencySeries,
  formatStudyDurationId,
  type DailyHistoryMap,
} from './weeklyHistory';

export interface WeeklyStreakBarDay {
  dateKey: string;
  shortDayLabel: string;
  fullDateLabel: string;
  isToday: boolean;
  verses: number;
  seconds: number;
  minutes: number;
  durationLabel: string;
  isActive: boolean;
  isInCurrentStreak: boolean;
  metDailyTarget: boolean;
  /** Bar fill percentage in [0, 100] (0 for inactive days). */
  barHeightPercent: number;
}

export interface WeeklyStreakActivityModel {
  days: WeeklyStreakBarDay[];
  effectiveStreak: number;
  doneToday: boolean;
  activeDaysCount: number;
  streakDaysInWeek: number;
  totalWeekVerses: number;
  maxScaleVerses: number;
  /** Position of daily verse target reference line in [0, 100], or null if metric is minutes. */
  targetLinePercent: number | null;
  encouragementText: string;
}

export function buildWeeklyStreakActivity(
  dailyHistory: DailyHistoryMap,
  streakState: DailyStreakState,
  dailyTarget: DailyTargetConfig,
  referenceDate: Date = new Date()
): WeeklyStreakActivityModel {
  const todayKey = getLocalDateKey(referenceDate);
  const effectiveStreak = getEffectiveDailyStreak(streakState, todayKey);
  const doneToday = hasCompletedToday(streakState, todayKey);
  const baseSeries = buildWeeklyConsistencySeries(dailyHistory, referenceDate);

  const verseTarget =
    dailyTarget.metric === 'verses' && dailyTarget.targetValue > 0
      ? dailyTarget.targetValue
      : null;

  const rawDays = baseSeries.map((pt) => {
    let isInCurrentStreak = false;
    if (effectiveStreak > 0 && streakState.lastCompletedDate) {
      const daysBeforeLast = daysBetweenDateKeys(
        pt.dateKey,
        streakState.lastCompletedDate
      );
      if (
        !Number.isNaN(daysBeforeLast) &&
        daysBeforeLast >= 0 &&
        daysBeforeLast < effectiveStreak
      ) {
        isInCurrentStreak = true;
      }
    }

    const isActive = pt.verses > 0 || pt.seconds > 0 || isInCurrentStreak;
    const metDailyTarget =
      dailyTarget.metric === 'verses'
        ? pt.verses >= Math.max(1, dailyTarget.targetValue)
        : pt.seconds >= Math.max(60, dailyTarget.targetValue * 60);

    return {
      dateKey: pt.dateKey,
      shortDayLabel: pt.isToday ? 'Hari' : pt.dayLabel,
      fullDateLabel: pt.fullDateLabel,
      isToday: pt.isToday,
      verses: pt.verses,
      seconds: pt.seconds,
      minutes: pt.minutes,
      durationLabel: formatStudyDurationId(pt.seconds),
      isActive,
      isInCurrentStreak,
      metDailyTarget,
    };
  });

  const maxVersesInWeek = rawDays.reduce(
    (max, d) => Math.max(max, d.verses),
    0
  );
  const maxScaleVerses = Math.max(
    maxVersesInWeek,
    verseTarget ?? 0,
    5
  );

  const days: WeeklyStreakBarDay[] = rawDays.map((d) => {
    let barHeightPercent = 0;
    if (d.verses > 0) {
      const scaled = Math.round((d.verses / maxScaleVerses) * 100);
      barHeightPercent = Math.min(100, Math.max(22, scaled));
    } else if (d.isActive) {
      // Active day via minutes or streak record with 0 verse delta recorded
      barHeightPercent = 28;
    }

    return {
      ...d,
      barHeightPercent,
    };
  });

  const activeDaysCount = days.filter((d) => d.isActive).length;
  const streakDaysInWeek = days.filter((d) => d.isInCurrentStreak).length;
  const totalWeekVerses = days.reduce((sum, d) => sum + d.verses, 0);

  const targetLinePercent =
    verseTarget !== null
      ? Math.min(95, Math.max(15, Math.round((verseTarget / maxScaleVerses) * 100)))
      : null;

  let encouragementText: string;
  if (activeDaysCount === 7) {
    encouragementText = 'Luar biasa! Penuh 7/7 hari istiqamah pada pekan ini.';
  } else if (effectiveStreak > 0 && !doneToday) {
    encouragementText = `Pertahankan streak ${effectiveStreak} hari Anda — selesaikan 1 sesi hari ini agar tetap terjaga.`;
  } else if (doneToday && activeDaysCount >= 4) {
    encouragementText = `Masyaallah! ${activeDaysCount}/7 hari aktif pada pekan ini — terus pertahankan konsistensi Anda.`;
  } else if (doneToday) {
    encouragementText = `Target hari ini telah aktif. ${activeDaysCount}/7 hari aktif dalam 7 hari terakhir.`;
  } else if (activeDaysCount > 0) {
    encouragementText = `${activeDaysCount}/7 hari aktif pekan ini. Mulai 1 sesi hari ini untuk membangun streak baru.`;
  } else {
    encouragementText = 'Mulai 1 sesi hari ini untuk mencatat aktivitas pertama Anda.';
  }

  return {
    days,
    effectiveStreak,
    doneToday,
    activeDaysCount,
    streakDaysInWeek,
    totalWeekVerses,
    maxScaleVerses,
    targetLinePercent,
    encouragementText,
  };
}
