import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGlobalJuzProgress,
  filterJuzProgressPoints,
  getStatusLabelId,
} from './globalProgress';
import { normalizeProgressStore } from './progressStorage';

test('buildGlobalJuzProgress handles empty progress across all 30 Juz with sensible starter priorities', () => {
  const empty = normalizeProgressStore({});
  const { points, summary } = buildGlobalJuzProgress(empty);

  assert.equal(points.length, 30);
  assert.equal(points[0].juz, 1);
  assert.equal(points[0].completionPercent, 0);
  assert.equal(points[0].chartValue, 4);
  assert.equal(points[29].juz, 30);
  assert.equal(summary.overallPercent, 0);
  assert.equal(summary.completedSurahsTotal, 0);
  assert.equal(summary.totalSurahsQuran, 114);
  assert.equal(summary.unstartedJuzCount, 30);
  assert.equal(summary.masteredJuzCount, 0);
  assert.equal(summary.needsAttentionJuzCount, 0);
  assert.equal(summary.hasAnyProgress, false);
  // Starter priorities should suggest Juz 30, Juz 1, Juz 29
  assert.deepEqual(
    summary.priorityJuzList.map((p) => p.juz),
    [30, 1, 29]
  );
});

test('buildGlobalJuzProgress classifies mastered, in-progress, and needs-attention Juz accurately', () => {
  const store = normalizeProgressStore({
    records: {
      // Juz 1 spans Surahs 1 and 2 -> both completed with 3 stars = mastered
      '1:tebak-ayat': {
        stars: 3,
        bestScore: 500,
        bestAccuracy: 100,
        completedAt: 1700000001000,
      },
      '2:tebak-arti': {
        stars: 3,
        bestScore: 1200,
        bestAccuracy: 98,
        completedAt: 1700000002000,
      },
      // Juz 29 spans Surahs 67..77 (11 surahs) -> 2 completed cleanly with 3 stars = in-progress
      '67:tebak-ayat': {
        stars: 3,
        bestScore: 800,
        bestAccuracy: 95,
        completedAt: 1700000003000,
      },
      '68:tebak-ayat': {
        stars: 2,
        bestScore: 700,
        bestAccuracy: 88,
        completedAt: 1700000004000,
      },
      // Juz 30 spans Surahs 78..114 (37 surahs) -> 1 completed with 1 star + active mistakes = needs-attention
      '90:tebak-ayat': {
        stars: 1,
        bestScore: 300,
        bestAccuracy: 65,
        completedAt: 1700000005000,
      },
    },
    mistakes: {
      '90:4': {
        key: '90:4',
        surahNumber: 90,
        surahNameLatin: 'Al-Balad',
        ayahNumber: 4,
        arabicText: 'لَقَدْ خَلَقْنَا الْإِنْسَانَ فِي كَبَدٍ',
        mistakeCount: 3,
        lastMistakeAt: 1700000006000,
        consecutiveCleanCount: 0,
      },
      '114:1': {
        key: '114:1',
        surahNumber: 114,
        surahNameLatin: 'An-Nas',
        ayahNumber: 1,
        arabicText: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
        mistakeCount: 1,
        lastMistakeAt: 1700000007000,
        consecutiveCleanCount: 0,
      },
    },
  });

  const { points, summary } = buildGlobalJuzProgress(store);
  const juz1 = points[0];
  const juz2 = points[1];
  const juz29 = points[28];
  const juz30 = points[29];

  // Juz 1: 2/2 surahs, 3.0 avg stars, 0 mistakes -> mastered
  assert.equal(juz1.status, 'mastered');
  assert.equal(juz1.completionPercent, 100);
  assert.equal(juz1.averageStars, 3);

  // Juz 2: Surah 2 only, completed with 3 stars -> mastered
  assert.equal(juz2.status, 'mastered');
  assert.equal(juz2.completionPercent, 100);

  // Juz 29: 2/11 surahs = 18%, avg 2.5 stars, 0 mistakes -> in-progress
  assert.equal(juz29.status, 'in-progress');
  assert.equal(juz29.completedSurahs, 2);
  assert.equal(juz29.totalSurahs, 11);
  assert.equal(juz29.completionPercent, 18);

  // Juz 30: 1/37 surahs = 3%, 2 mistakes -> needs-attention & ranked #1 priority
  assert.equal(juz30.status, 'needs-attention');
  assert.equal(juz30.mistakeCount, 2);
  assert.equal(summary.priorityJuzList[0].juz, 30);
  assert.equal(summary.completedSurahsTotal, 5);
  assert.equal(summary.totalActiveMistakes, 2);
  assert.equal(summary.hasAnyProgress, true);
  assert.ok(summary.overallPercent > 0);
});

test('multi-mode records for the same surah deduplicate and use highest star rating', () => {
  const store = normalizeProgressStore({
    records: {
      '1:tebak-ayat': {
        stars: 1,
        bestScore: 200,
        bestAccuracy: 70,
        completedAt: 1700000001000,
      },
      '1:tebak-arti': {
        stars: 3,
        bestScore: 600,
        bestAccuracy: 100,
        completedAt: 1700000002000,
      },
      '1:tantangan-waktu': {
        stars: 2,
        bestScore: 450,
        bestAccuracy: 90,
        completedAt: 1700000003000,
      },
    },
  });

  const { points, summary } = buildGlobalJuzProgress(store);
  const juz1 = points[0];

  // Surah 1 counted once out of 2 surahs in Juz 1 (50%), best star rating = 3
  assert.equal(juz1.completedSurahs, 1);
  assert.equal(juz1.completionPercent, 50);
  assert.equal(juz1.averageStars, 3);
  assert.equal(juz1.status, 'in-progress');
  assert.equal(summary.completedSurahsTotal, 1);
});

test('Juz with 0% completed surahs but active mistakes gets alert chartValue and needs-attention status', () => {
  const store = normalizeProgressStore({
    mistakes: {
      '36:2': {
        key: '36:2',
        surahNumber: 36,
        surahNameLatin: 'Yasin',
        ayahNumber: 2,
        arabicText: 'وَالْقُرْآنِ الْحَكِيمِ',
        mistakeCount: 2,
        lastMistakeAt: 1700000001000,
        consecutiveCleanCount: 0,
      },
    },
  });

  const { points } = buildGlobalJuzProgress(store);
  const juz22 = points[21]; // Surah 33..36
  const juz23 = points[22]; // Surah 36..39

  assert.equal(juz22.status, 'needs-attention');
  assert.equal(juz22.completionPercent, 0);
  assert.equal(juz22.chartValue, 10);
  assert.equal(juz23.status, 'needs-attention');

  const attentionOnly = filterJuzProgressPoints(points, 'attention');
  assert.deepEqual(
    attentionOnly.map((p) => p.juz),
    [22, 23]
  );

  const startedOnly = filterJuzProgressPoints(points, 'started');
  assert.deepEqual(
    startedOnly.map((p) => p.juz),
    [22, 23]
  );

  assert.equal(getStatusLabelId('needs-attention'), 'Perlu Perhatian');
  assert.equal(getStatusLabelId('mastered'), 'Tuntas');
});
