import test from 'node:test';
import assert from 'node:assert/strict';
import type { ProgressStore } from './progressStorage';
import {
  DEFAULT_STUDY_PLAN_PREFS,
  generateWeeklyStudyPlan,
  normalizeStudyPlanPreferences,
} from './weeklyStudyPlan';

function makeBaseProgress(
  overrides: Partial<ProgressStore> = {}
): ProgressStore {
  return {
    records: {},
    totalSessionsCompleted: 0,
    totalVersesCompleted: 0,
    dailyStreak: 0,
    longestDailyStreak: 0,
    lastCompletedDate: null,
    dailyTarget: { metric: 'verses', targetValue: 10 },
    dailyActivity: {
      activityDate: '2026-12-02',
      versesToday: 0,
      secondsToday: 0,
    },
    dailyHistory: {},
    unlockedAchievements: {},
    mistakes: {},
    ayahMastery: {},
    lastReadBookmark: null,
    studyPlanPrefs: { ...DEFAULT_STUDY_PLAN_PREFS },
    srsSchedule: {},
    ...overrides,
  };
}

const FIXED_DATE = new Date(2026, 11, 2, 10, 0, 0);

test('generates a complete 7-day plan for new users covering Juz 30 to 1 by default', () => {
  const plan = generateWeeklyStudyPlan(
    makeBaseProgress(),
    DEFAULT_STUDY_PLAN_PREFS,
    FIXED_DATE
  );

  assert.equal(plan.days.length, 7);
  assert.equal(plan.totalQuranVerses, 6236);
  assert.equal(plan.days[0].isToday, true);
  assert.equal(plan.days[0].primaryJuz, 30);
  assert.ok(plan.recommendedDailyVerses >= 12);
  assert.ok(plan.weeklyTotalVerses >= 70);
  assert.ok(plan.estimatedWeeksTo30Juz > 0);
  for (const day of plan.days) {
    assert.ok(day.tasks.length >= 1);
    assert.ok(day.targetVerses > 0);
  }
});

test('adapts daily verse quota upward for high mastery and downward when mistakes/low accuracy exist', () => {
  const strongProgress = makeBaseProgress({
    records: {
      '90:tebak-ayat': {
        stars: 3,
        bestScore: 500,
        bestAccuracy: 98,
        completedAt: FIXED_DATE.getTime() - 1000,
      },
      '112:tebak-ayat': {
        stars: 3,
        bestScore: 200,
        bestAccuracy: 100,
        completedAt: FIXED_DATE.getTime() - 2000,
      },
    },
    dailyHistory: {
      '2026-12-01': { verses: 24, seconds: 300 },
      '2026-11-30': { verses: 22, seconds: 280 },
    },
  });

  const strugglingProgress = makeBaseProgress({
    records: {
      '90:tebak-ayat': {
        stars: 1,
        bestScore: 150,
        bestAccuracy: 68,
        completedAt: FIXED_DATE.getTime() - 1000,
      },
    },
    dailyHistory: {
      '2026-12-01': { verses: 14, seconds: 300 },
    },
    mistakes: {
      '90:4': {
        key: '90:4',
        surahNumber: 90,
        surahNameLatin: 'Al-Balad',
        ayahNumber: 4,
        arabicPreview: 'لَقَدْ خَلَقْنَا الْإِنْسَانَ فِي كَبَدٍ',
        mistakeCount: 3,
        masteredStreak: 0,
        lastMistakeAt: FIXED_DATE.getTime(),
      },
      '90:5': {
        key: '90:5',
        surahNumber: 90,
        surahNameLatin: 'Al-Balad',
        ayahNumber: 5,
        arabicPreview: 'أَيَحْسَبُ أَنْ لَنْ يَقْدِرَ عَلَيْهِ أَحَدٌ',
        mistakeCount: 2,
        masteredStreak: 0,
        lastMistakeAt: FIXED_DATE.getTime(),
      },
      '90:6': {
        key: '90:6',
        surahNumber: 90,
        surahNameLatin: 'Al-Balad',
        ayahNumber: 6,
        arabicPreview: 'يَقُولُ أَهْلَكْتُ مَالًا لُبَدًا',
        mistakeCount: 2,
        masteredStreak: 0,
        lastMistakeAt: FIXED_DATE.getTime(),
      },
      '90:7': {
        key: '90:7',
        surahNumber: 90,
        surahNameLatin: 'Al-Balad',
        ayahNumber: 7,
        arabicPreview: 'أَيَحْسَبُ أَنْ لَمْ يَرَهُ أَحَدٌ',
        mistakeCount: 2,
        masteredStreak: 0,
        lastMistakeAt: FIXED_DATE.getTime(),
      },
    },
  });

  const strongPlan = generateWeeklyStudyPlan(
    strongProgress,
    DEFAULT_STUDY_PLAN_PREFS,
    FIXED_DATE
  );
  const strugglingPlan = generateWeeklyStudyPlan(
    strugglingProgress,
    DEFAULT_STUDY_PLAN_PREFS,
    FIXED_DATE
  );

  assert.ok(
    strongPlan.recommendedDailyVerses > strugglingPlan.recommendedDailyVerses
  );
  assert.equal(strugglingPlan.days[0].focusType, 'perbaikan');
  assert.equal(strugglingPlan.days[0].tasks[0].surahNumber, 90);
  assert.equal(strugglingPlan.days[0].tasks[0].startAyah, 4);
});

test('supports Juz 1 to 30 systematic progression and splits long surahs cleanly into daily verse chunks', () => {
  const plan = generateWeeklyStudyPlan(
    makeBaseProgress(),
    { pace: 'seimbang', startOrder: 'juz-1-ke-30', customDailyVerses: 15 },
    FIXED_DATE
  );

  assert.equal(plan.days[0].primaryJuz, 1);
  assert.equal(plan.days[0].tasks[0].surahNumber, 1);
  assert.equal(plan.days[0].tasks[0].verseCount, 7);
  // Day 1 continues cleanly into Al-Baqarah starting at ayah 1
  assert.equal(plan.days[0].tasks[1].surahNumber, 2);
  assert.equal(plan.days[0].tasks[1].startAyah, 1);
  // Day 2 picks up Al-Baqarah right after Day 1's endAyah
  assert.equal(plan.days[1].tasks[0].surahNumber, 2);
  assert.equal(
    plan.days[1].tasks[0].startAyah,
    plan.days[0].tasks[1].endAyah + 1
  );
});

test('pace presets strictly scale daily verse recommendations and normalizeStudyPlanPreferences validates input', () => {
  const progress = makeBaseProgress({
    dailyHistory: { '2026-12-01': { verses: 20, seconds: 200 } },
  });
  const light = generateWeeklyStudyPlan(
    progress,
    { pace: 'ringan', startOrder: 'juz-30-ke-1', customDailyVerses: null },
    FIXED_DATE
  );
  const balanced = generateWeeklyStudyPlan(
    progress,
    { pace: 'seimbang', startOrder: 'juz-30-ke-1', customDailyVerses: null },
    FIXED_DATE
  );
  const intensive = generateWeeklyStudyPlan(
    progress,
    { pace: 'intensif', startOrder: 'juz-30-ke-1', customDailyVerses: null },
    FIXED_DATE
  );

  assert.ok(light.recommendedDailyVerses < balanced.recommendedDailyVerses);
  assert.ok(balanced.recommendedDailyVerses < intensive.recommendedDailyVerses);
  assert.ok(intensive.estimatedWeeksTo30Juz < light.estimatedWeeksTo30Juz);

  assert.deepEqual(normalizeStudyPlanPreferences({ pace: 'invalid', customDailyVerses: 999 }), {
    pace: 'seimbang',
    startOrder: 'juz-30-ke-1',
    customDailyVerses: null,
  });
});
