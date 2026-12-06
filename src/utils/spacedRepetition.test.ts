import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToDateKey,
  buildEffectiveSrsMap,
  computeSrsQuality,
  diffDateKeysDays,
  getSpacedRepetitionSummary,
  normalizeSrsMap,
  recordSrsReview,
} from './spacedRepetition';

test('SM-2 spaced repetition expands intervals on consecutive strong reviews and resets on struggle', () => {
  assert.equal(computeSrsQuality(3, 98), 5);
  assert.equal(computeSrsQuality(3, 88), 4);
  assert.equal(computeSrsQuality(2, 74), 3);
  assert.equal(computeSrsQuality(1, 55), 2);

  // 1st review: strong (3 stars, 96%) -> 2 days
  const r1 = recordSrsReview(undefined, {
    surahNumber: 90,
    stars: 3,
    accuracy: 96,
    todayKey: '2026-12-01',
  });
  assert.equal(r1.repetitions, 1);
  assert.equal(r1.intervalDays, 2);
  assert.equal(r1.nextReviewDate, '2026-12-03');

  // 2nd review: solid (3 stars, 90%) -> 3 days
  const r2 = recordSrsReview(r1, {
    surahNumber: 90,
    stars: 3,
    accuracy: 90,
    todayKey: '2026-12-03',
  });
  assert.equal(r2.repetitions, 2);
  assert.equal(r2.intervalDays, 3);
  assert.equal(r2.nextReviewDate, '2026-12-06');

  // 3rd review: solid -> expands interval beyond 3 days
  const r3 = recordSrsReview(r2, {
    surahNumber: 90,
    stars: 3,
    accuracy: 92,
    todayKey: '2026-12-06',
  });
  assert.equal(r3.repetitions, 3);
  assert.ok(r3.intervalDays >= 7, `expected >= 7, got ${r3.intervalDays}`);
  assert.equal(
    r3.nextReviewDate,
    addDaysToDateKey('2026-12-06', r3.intervalDays)
  );

  // 4th review: struggled (1 star, 52%) -> resets repetitions to 0 and schedules tomorrow
  const r4 = recordSrsReview(r3, {
    surahNumber: 90,
    stars: 1,
    accuracy: 52,
    todayKey: '2026-12-15',
  });
  assert.equal(r4.repetitions, 0);
  assert.equal(r4.intervalDays, 1);
  assert.equal(r4.nextReviewDate, '2026-12-16');
  assert.ok(r4.easeFactor < r3.easeFactor);
});

test('getSpacedRepetitionSummary prioritizes overdue Surahs ahead of due-today and upcoming', () => {
  const srsSchedule = {
    '108': {
      surahNumber: 108,
      easeFactor: 2.5,
      intervalDays: 3,
      repetitions: 2,
      lastReviewedDate: '2026-12-02',
      nextReviewDate: '2026-12-05', // due today
      lastAccuracy: 95,
      lastStars: 3 as const,
    },
    '90': {
      surahNumber: 90,
      easeFactor: 2.2,
      intervalDays: 2,
      repetitions: 1,
      lastReviewedDate: '2026-12-01',
      nextReviewDate: '2026-12-03', // overdue by 2 days
      lastAccuracy: 82,
      lastStars: 2 as const,
    },
    '112': {
      surahNumber: 112,
      easeFactor: 2.6,
      intervalDays: 7,
      repetitions: 3,
      lastReviewedDate: '2026-12-04',
      nextReviewDate: '2026-12-11', // upcoming in 6 days
      lastAccuracy: 100,
      lastStars: 3 as const,
    },
  };

  const summary = getSpacedRepetitionSummary(
    {
      srsSchedule,
      records: {},
      mistakes: {
        '90:4': {
          key: '90:4',
          surahNumber: 90,
          surahNameLatin: 'Al-Balad',
          ayahNumber: 4,
          arabicPreview: 'لَقَدْ خَلَقْنَا',
          mistakeCount: 2,
          masteredStreak: 0,
          lastMistakeAt: Date.now(),
        },
      },
    },
    '2026-12-05'
  );

  assert.equal(summary.overdueCount, 1);
  assert.equal(summary.dueTodayCount, 1);
  assert.equal(summary.dueItems.length, 2);
  assert.equal(summary.upcomingItems.length, 1);
  assert.equal(summary.topRecommendation?.surah.number, 90);
  assert.equal(summary.topRecommendation?.status, 'overdue');
  assert.equal(summary.topRecommendation?.daysUntilDue, -2);
  assert.equal(summary.upcomingItems[0].surah.number, 112);
  assert.equal(diffDateKeysDays('2026-12-05', '2026-12-11'), 6);
});

test('buildEffectiveSrsMap backfills schedule from existing completion records and normalizeSrsMap filters invalid entries', () => {
  const completedAt = Date.UTC(2026, 11, 1, 12, 0, 0); // 2026-12-01
  const effective = buildEffectiveSrsMap(undefined, {
    '114:tebak-ayat': {
      stars: 2,
      bestScore: 120,
      bestAccuracy: 80,
      completedAt,
    },
  });

  assert.ok(effective['114']);
  assert.equal(effective['114'].surahNumber, 114);
  assert.equal(effective['114'].intervalDays, 1);

  const normalized = normalizeSrsMap({
    '114': effective['114'],
    '999': { surahNumber: 999, lastReviewedDate: '2026-12-01', nextReviewDate: '2026-12-02' },
    bad: 'invalid',
    '1': { surahNumber: 1, lastReviewedDate: 'not-a-date', nextReviewDate: '2026-12-02' },
  });

  assert.deepEqual(Object.keys(normalized), ['114']);
  assert.equal(normalized['114'].surahNumber, 114);
});
