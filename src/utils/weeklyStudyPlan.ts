import { JUZ_CATALOG } from '../data/juzCatalog';
import { ALL_SURAH_META } from '../data/surahRepository';
import type { SurahMeta } from '../game/mushafEngine';
import { getLocalDateKey } from './dailyStreak';
import type { ProgressStore } from './progressStorage';

export type StudyPlanPace = 'ringan' | 'seimbang' | 'intensif';
export type StudyPlanOrder = 'juz-30-ke-1' | 'juz-1-ke-30';
export type StudyFocusType =
  | 'perbaikan'
  | 'murojaah'
  | 'target-baru'
  | 'evaluasi';

export interface StudyPlanPreferences {
  pace: StudyPlanPace;
  startOrder: StudyPlanOrder;
  customDailyVerses: number | null;
}

export const DEFAULT_STUDY_PLAN_PREFS: StudyPlanPreferences = {
  pace: 'seimbang',
  startOrder: 'juz-30-ke-1',
  customDailyVerses: null,
};

export interface StudyPlanTask {
  id: string;
  surahNumber: number;
  surahNameLatin: string;
  surahNameArabic: string;
  juz: number;
  startAyah: number;
  endAyah: number;
  verseCount: number;
  kind: StudyFocusType;
  reason: string;
}

export interface StudyPlanDay {
  dayIndex: number;
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  isToday: boolean;
  targetVerses: number;
  focusType: StudyFocusType;
  primaryJuz: number;
  tasks: StudyPlanTask[];
}

export interface WeeklyStudyPlan {
  recommendedDailyVerses: number;
  effectiveDailyVerses: number;
  weeklyTotalVerses: number;
  averageAccuracy: number | null;
  recentDailyAverage: number;
  unresolvedMistakesCount: number;
  masteredSurahsCount: number;
  totalSurahsCount: number;
  masteredVersesCount: number;
  totalQuranVerses: number;
  coveredJuzCount: number;
  estimatedWeeksTo30Juz: number;
  todayVersesDone: number;
  adaptationNote: string;
  days: StudyPlanDay[];
}

const TOTAL_QURAN_VERSES = ALL_SURAH_META.reduce(
  (sum, s) => sum + s.numberOfAyahs,
  0
);

const INDONESIAN_DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const INDONESIAN_DAYS_FULL = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const PACE_MULTIPLIER: Record<StudyPlanPace, number> = {
  ringan: 0.75,
  seimbang: 1.0,
  intensif: 1.5,
};

const PACE_FLOOR: Record<StudyPlanPace, number> = {
  ringan: 6,
  seimbang: 12,
  intensif: 24,
};

const PACE_CEILING: Record<StudyPlanPace, number> = {
  ringan: 25,
  seimbang: 45,
  intensif: 80,
};

export function normalizeStudyPlanPreferences(
  input: unknown
): StudyPlanPreferences {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_STUDY_PLAN_PREFS };
  }
  const raw = input as Partial<StudyPlanPreferences>;
  const pace: StudyPlanPace =
    raw.pace === 'ringan' || raw.pace === 'intensif' ? raw.pace : 'seimbang';
  const startOrder: StudyPlanOrder =
    raw.startOrder === 'juz-1-ke-30' ? 'juz-1-ke-30' : 'juz-30-ke-1';
  const customDailyVerses =
    typeof raw.customDailyVerses === 'number' &&
    Number.isFinite(raw.customDailyVerses) &&
    raw.customDailyVerses >= 5 &&
    raw.customDailyVerses <= 120
      ? Math.round(raw.customDailyVerses)
      : null;

  return { pace, startOrder, customDailyVerses };
}

interface SurahMasterySummary {
  surah: SurahMeta;
  juz: number;
  bestStars: number;
  bestAccuracy: number;
  lastCompletedAt: number;
  mistakeAyahs: number[];
  tier: 'perlu-ulang' | 'berkembang' | 'mantap' | 'belum';
}

function getPrimaryJuzForSurah(surahNumber: number): number {
  const match = JUZ_CATALOG.find(
    (j) => surahNumber >= j.startSurah && surahNumber <= j.endSurah
  );
  return match?.juz ?? 30;
}

function analyzeSurahMastery(
  progress: ProgressStore,
  nowMs: number
): SurahMasterySummary[] {
  const statsBySurah = new Map<
    number,
    { bestStars: number; bestAccuracy: number; lastCompletedAt: number }
  >();

  for (const [key, rec] of Object.entries(progress.records)) {
    const surahNumber = Number(key.split(':')[0]);
    if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
      continue;
    }
    const existing = statsBySurah.get(surahNumber);
    if (!existing) {
      statsBySurah.set(surahNumber, {
        bestStars: rec.stars,
        bestAccuracy: rec.bestAccuracy,
        lastCompletedAt: rec.completedAt,
      });
    } else {
      existing.bestStars = Math.max(existing.bestStars, rec.stars);
      existing.bestAccuracy = Math.max(existing.bestAccuracy, rec.bestAccuracy);
      existing.lastCompletedAt = Math.max(
        existing.lastCompletedAt,
        rec.completedAt
      );
    }
  }

  const mistakesBySurah = new Map<number, number[]>();
  for (const entry of Object.values(progress.mistakes)) {
    const arr = mistakesBySurah.get(entry.surahNumber) ?? [];
    arr.push(entry.ayahNumber);
    mistakesBySurah.set(entry.surahNumber, arr);
  }
  for (const arr of mistakesBySurah.values()) {
    arr.sort((a, b) => a - b);
  }

  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;

  return ALL_SURAH_META.map((surah) => {
    const stat = statsBySurah.get(surah.number);
    const mistakeAyahs = mistakesBySurah.get(surah.number) ?? [];
    const juz = getPrimaryJuzForSurah(surah.number);

    if (!stat) {
      return {
        surah,
        juz,
        bestStars: 0,
        bestAccuracy: 0,
        lastCompletedAt: 0,
        mistakeAyahs,
        tier: mistakeAyahs.length > 0 ? 'perlu-ulang' : 'belum',
      };
    }

    const isStale =
      stat.lastCompletedAt > 0 && nowMs - stat.lastCompletedAt > fourteenDaysMs;

    let tier: SurahMasterySummary['tier'];
    if (
      mistakeAyahs.length > 0 ||
      stat.bestStars <= 1 ||
      stat.bestAccuracy < 80 ||
      (isStale && stat.bestStars < 3)
    ) {
      tier = 'perlu-ulang';
    } else if (stat.bestStars === 2 || stat.bestAccuracy < 95 || isStale) {
      tier = 'berkembang';
    } else {
      tier = 'mantap';
    }

    return {
      surah,
      juz,
      bestStars: stat.bestStars,
      bestAccuracy: stat.bestAccuracy,
      lastCompletedAt: stat.lastCompletedAt,
      mistakeAyahs,
      tier,
    };
  });
}

function computeRecentDailyAverage(
  progress: ProgressStore,
  nowDate: Date
): number {
  let activeDays = 0;
  let totalVerses = 0;
  for (let offset = 0; offset < 14; offset++) {
    const d = new Date(
      nowDate.getFullYear(),
      nowDate.getMonth(),
      nowDate.getDate() - offset
    );
    const key = getLocalDateKey(d);
    const entry = progress.dailyHistory[key];
    if (entry && entry.verses > 0) {
      activeDays += 1;
      totalVerses += entry.verses;
    }
  }
  if (activeDays === 0) return 0;
  return Math.round(totalVerses / activeDays);
}

interface PlanQueueItem {
  surah: SurahMeta;
  juz: number;
  nextAyah: number;
  remainingAyahs: number;
  kind: StudyFocusType;
  reason: string;
}

function buildOrderedSurahList(
  summaries: SurahMasterySummary[],
  order: StudyPlanOrder
): SurahMasterySummary[] {
  if (order === 'juz-1-ke-30') {
    return [...summaries].sort((a, b) => a.surah.number - b.surah.number);
  }
  // Juz 30 -> Juz 1: group by Juz descending, keeping natural Surah order inside each Juz
  return [...summaries].sort((a, b) => {
    if (b.juz !== a.juz) return b.juz - a.juz;
    return a.surah.number - b.surah.number;
  });
}

export function generateWeeklyStudyPlan(
  progress: ProgressStore,
  prefsInput: Partial<StudyPlanPreferences> = DEFAULT_STUDY_PLAN_PREFS,
  nowDate: Date = new Date()
): WeeklyStudyPlan {
  const prefs = normalizeStudyPlanPreferences(prefsInput);
  const nowMs = nowDate.getTime();
  const summaries = analyzeSurahMastery(progress, nowMs);

  const completedSummaries = summaries.filter((s) => s.bestStars > 0);
  const masteredSurahsCount = summaries.filter(
    (s) => s.tier === 'mantap' || s.tier === 'berkembang'
  ).length;
  const masteredVersesCount = completedSummaries.reduce(
    (sum, s) => sum + s.surah.numberOfAyahs,
    0
  );

  const coveredJuzSet = new Set<number>();
  for (const s of completedSummaries) {
    coveredJuzSet.add(s.juz);
  }

  const averageAccuracy =
    completedSummaries.length > 0
      ? Math.round(
          completedSummaries.reduce((sum, s) => sum + s.bestAccuracy, 0) /
            completedSummaries.length
        )
      : null;

  const recentDailyAverage = computeRecentDailyAverage(progress, nowDate);
  const unresolvedMistakesCount = Object.keys(progress.mistakes).length;

  // Adaptive baseline daily verses from past mastery + daily history + daily target
  const targetHint =
    progress.dailyTarget.metric === 'verses'
      ? progress.dailyTarget.targetValue
      : Math.max(10, Math.round(progress.dailyTarget.targetValue * 1.2));

  let baseDaily =
    recentDailyAverage > 0
      ? Math.round(recentDailyAverage * 0.65 + targetHint * 0.35)
      : Math.max(12, targetHint);

  let masteryFactor = 1.0;
  let adaptationNote =
    'Target awal yang nyaman untuk mulai menuntaskan 30 Juz secara bertahap.';

  if (unresolvedMistakesCount >= 4 || (averageAccuracy !== null && averageAccuracy < 80)) {
    masteryFactor = 0.8;
    adaptationNote =
      'Beban harian diringankan agar fokus memperbaiki ayat rawan tertukar dan meningkatkan akurasi.';
  } else if (
    averageAccuracy !== null &&
    averageAccuracy >= 92 &&
    unresolvedMistakesCount <= 1 &&
    completedSummaries.length >= 2
  ) {
    masteryFactor = 1.18;
    adaptationNote = `Akurasi rata-rata ${averageAccuracy}% sangat baik — porsi harian dinaikkan agar cakupan 30 Juz lebih cepat.`;
  } else if (recentDailyAverage > 0) {
    adaptationNote = `Disesuaikan dengan rata-rata latihan Anda (${recentDailyAverage} ayat/hari aktif) serta evaluasi hafalan.`;
  } else if (unresolvedMistakesCount > 0) {
    adaptationNote = `Memprioritaskan ${unresolvedMistakesCount} ayat rawan tertukar di awal pekan lalu melanjutkan 30 Juz.`;
  }

  const scaled = Math.round(
    baseDaily * masteryFactor * PACE_MULTIPLIER[prefs.pace]
  );
  const recommendedDailyVerses = Math.max(
    PACE_FLOOR[prefs.pace],
    Math.min(PACE_CEILING[prefs.pace], scaled)
  );
  const effectiveDailyVerses =
    prefs.customDailyVerses ?? recommendedDailyVerses;

  // Build prioritized systematic queues
  const mistakeItems: PlanQueueItem[] = summaries
    .filter((s) => s.mistakeAyahs.length > 0)
    .sort((a, b) => b.mistakeAyahs.length - a.mistakeAyahs.length)
    .map((s) => {
      const firstMistake = s.mistakeAyahs[0];
      const windowEnd = Math.min(
        s.surah.numberOfAyahs,
        Math.max(
          s.mistakeAyahs[s.mistakeAyahs.length - 1],
          firstMistake + Math.min(5, s.surah.numberOfAyahs - firstMistake)
        )
      );
      return {
        surah: s.surah,
        juz: s.juz,
        nextAyah: firstMistake,
        remainingAyahs: Math.max(1, windowEnd - firstMistake + 1),
        kind: 'perbaikan',
        reason: `Perbaiki ${s.mistakeAyahs.length} ayat rawan`,
      };
    });

  const reviewItems: PlanQueueItem[] = buildOrderedSurahList(
    summaries.filter(
      (s) =>
        s.mistakeAyahs.length === 0 &&
        (s.tier === 'perlu-ulang' || s.tier === 'berkembang')
    ),
    prefs.startOrder
  )
    .sort((a, b) => {
      // Weakest accuracy first, then oldest completed
      if (a.bestAccuracy !== b.bestAccuracy) {
        return a.bestAccuracy - b.bestAccuracy;
      }
      return a.lastCompletedAt - b.lastCompletedAt;
    })
    .map((s) => ({
      surah: s.surah,
      juz: s.juz,
      nextAyah: 1,
      remainingAyahs: s.surah.numberOfAyahs,
      kind: 'murojaah',
      reason:
        s.bestAccuracy < 85
          ? `Akurasi ${s.bestAccuracy}% · perlu penguatan`
          : `Murojaah penguatan (${s.bestStars}★)`,
    }));

  const newItems: PlanQueueItem[] = buildOrderedSurahList(
    summaries.filter((s) => s.tier === 'belum'),
    prefs.startOrder
  ).map((s) => ({
    surah: s.surah,
    juz: s.juz,
    nextAyah: 1,
    remainingAyahs: s.surah.numberOfAyahs,
    kind: 'target-baru',
    reason: `Cakupan baru Juz ${s.juz}`,
  }));

  // Fallback maintenance queue if user has mastered all 114 surahs!
  const maintenanceItems: PlanQueueItem[] = buildOrderedSurahList(
    summaries.filter((s) => s.tier === 'mantap'),
    prefs.startOrder
  )
    .sort((a, b) => a.lastCompletedAt - b.lastCompletedAt)
    .map((s) => ({
      surah: s.surah,
      juz: s.juz,
      nextAyah: 1,
      remainingAyahs: s.surah.numberOfAyahs,
      kind: 'murojaah',
      reason: `Jaga hafalan Juz ${s.juz}`,
    }));

  // Combined queue: mistakes first, then review interleaved with systematic new Juz progression
  const pullFromQueue = (
    queue: PlanQueueItem[],
    maxVerses: number,
    tasksOut: StudyPlanTask[],
    dayIdx: number
  ): number => {
    let taken = 0;
    while (taken < maxVerses && queue.length > 0 && tasksOut.length < 3) {
      const head = queue[0];
      const quotaLeft = maxVerses - taken;
      // Avoid tiny 1–2 ayah leftover tail on a surah if it can fit cleanly
      const chunk =
        head.remainingAyahs <= quotaLeft + 2 && head.remainingAyahs <= maxVerses
          ? head.remainingAyahs
          : Math.min(head.remainingAyahs, quotaLeft);

      const startAyah = head.nextAyah;
      const endAyah = Math.min(
        head.surah.numberOfAyahs,
        startAyah + chunk - 1
      );
      const actualCount = Math.max(1, endAyah - startAyah + 1);

      tasksOut.push({
        id: `d${dayIdx}-s${head.surah.number}-a${startAyah}`,
        surahNumber: head.surah.number,
        surahNameLatin: head.surah.nameLatin,
        surahNameArabic: head.surah.nameArabic,
        juz: head.juz,
        startAyah,
        endAyah,
        verseCount: actualCount,
        kind: head.kind,
        reason: head.reason,
      });

      taken += actualCount;
      head.nextAyah = endAyah + 1;
      head.remainingAyahs -= actualCount;
      if (head.remainingAyahs <= 0) {
        queue.shift();
      }
    }
    return taken;
  };

  const days: StudyPlanDay[] = [];
  let weeklyTotalVerses = 0;

  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    const d = new Date(
      nowDate.getFullYear(),
      nowDate.getMonth(),
      nowDate.getDate() + dayIndex
    );
    const dateKey = getLocalDateKey(d);
    const weekday = d.getDay();
    const shortLabel =
      dayIndex === 0
        ? 'Hari Ini'
        : dayIndex === 1
          ? 'Besok'
          : INDONESIAN_DAYS_SHORT[weekday];
    const fullLabel =
      dayIndex === 0
        ? `Hari Ini · ${INDONESIAN_DAYS_FULL[weekday]}`
        : `${INDONESIAN_DAYS_FULL[weekday]}, ${d.getDate()}/${d.getMonth() + 1}`;

    // Slightly lighter consolidation day on Day 7 (~85% load) for review balance
    const dayBudget =
      dayIndex === 6
        ? Math.max(5, Math.round(effectiveDailyVerses * 0.85))
        : effectiveDailyVerses;

    const tasks: StudyPlanTask[] = [];
    let filled = 0;

    // 1. Always prioritize unresolved mistakes early in the week
    if (mistakeItems.length > 0 && filled < dayBudget) {
      filled += pullFromQueue(
        mistakeItems,
        Math.min(dayBudget - filled, Math.max(4, Math.round(dayBudget * 0.5))),
        tasks,
        dayIndex
      );
    }

    // 2. Allocate spaced review (higher share on Day 3 & Day 7)
    const reviewShare =
      dayIndex === 6 ? 0.7 : dayIndex === 2 ? 0.5 : 0.35;
    if (reviewItems.length > 0 && filled < dayBudget) {
      filled += pullFromQueue(
        reviewItems,
        Math.max(3, Math.round((dayBudget - filled) * reviewShare)),
        tasks,
        dayIndex
      );
    }

    // 3. Advance systematically through untouched 30-Juz Surahs
    if (newItems.length > 0 && filled < dayBudget) {
      filled += pullFromQueue(newItems, dayBudget - filled, tasks, dayIndex);
    }

    // 4. Fill any remaining budget from remaining review or maintenance queues
    if (filled < dayBudget && reviewItems.length > 0) {
      filled += pullFromQueue(reviewItems, dayBudget - filled, tasks, dayIndex);
    }
    if (filled < dayBudget && maintenanceItems.length > 0) {
      filled += pullFromQueue(
        maintenanceItems,
        dayBudget - filled,
        tasks,
        dayIndex
      );
    }

    const actualVerses = tasks.reduce((sum, t) => sum + t.verseCount, 0);
    weeklyTotalVerses += actualVerses;

    let focusType: StudyFocusType = 'target-baru';
    if (dayIndex === 6) {
      focusType = 'evaluasi';
    } else if (tasks.some((t) => t.kind === 'perbaikan')) {
      focusType = 'perbaikan';
    } else if (tasks.every((t) => t.kind === 'murojaah')) {
      focusType = 'murojaah';
    }

    days.push({
      dayIndex,
      dateKey,
      shortLabel,
      fullLabel,
      isToday: dayIndex === 0,
      targetVerses: actualVerses || dayBudget,
      focusType,
      primaryJuz: tasks[0]?.juz ?? (prefs.startOrder === 'juz-1-ke-30' ? 1 : 30),
      tasks,
    });
  }

  const remainingVerses = Math.max(0, TOTAL_QURAN_VERSES - masteredVersesCount);
  const estimatedWeeksTo30Juz =
    remainingVerses === 0
      ? 0
      : Math.max(1, Math.ceil(remainingVerses / Math.max(1, weeklyTotalVerses)));

  const todayKey = getLocalDateKey(nowDate);
  const todayVersesDone =
    progress.dailyActivity.activityDate === todayKey
      ? progress.dailyActivity.versesToday
      : progress.dailyHistory[todayKey]?.verses ?? 0;

  return {
    recommendedDailyVerses,
    effectiveDailyVerses,
    weeklyTotalVerses,
    averageAccuracy,
    recentDailyAverage,
    unresolvedMistakesCount,
    masteredSurahsCount,
    totalSurahsCount: ALL_SURAH_META.length,
    masteredVersesCount,
    totalQuranVerses: TOTAL_QURAN_VERSES,
    coveredJuzCount: coveredJuzSet.size,
    estimatedWeeksTo30Juz,
    todayVersesDone,
    adaptationNote,
    days,
  };
}
