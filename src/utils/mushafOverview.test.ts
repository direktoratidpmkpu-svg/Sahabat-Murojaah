import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultFeaturedSurah } from '../data/surahRepository';
import {
  createMushafGame,
  createReviewMistakesGame,
  evaluateGuess,
} from '../game/mushafEngine';
import {
  buildSurahOverviewHeatmap,
  matchesOverviewFilter,
  normalizeAyahMasteryMap,
  recordAyahMasteryEntry,
} from './mushafOverview';
import { normalizeProgressStore } from './progressStorage';

test('buildSurahOverviewHeatmap classifies live session, persisted mastery, mistakes, and unpracticed ayahs', () => {
  const surah = getDefaultFeaturedSurah(); // Al-Balad (90), 20 ayahs
  let game = createMushafGame(surah, 'tebak-ayat', 1, null, 42);

  // Answer all words of Ayah 1 cleanly so Ayah 1 is completed in-session and Ayah 2 is active
  while (game.currentAyahIndex === 0 && game.status === 'playing') {
    const correct = game.choices.find((c) => c.isCorrect);
    assert.ok(correct);
    game = evaluateGuess(game, correct.id, 42);
  }

  const progress = normalizeProgressStore({
    ayahMastery: {
      '90:1': { cleanCount: 1, mistakeCount: 0, lastPracticedAt: 1700000001000 },
      '90:3': { cleanCount: 2, mistakeCount: 0, lastPracticedAt: 1700000002000 },
      '90:5': { cleanCount: 1, mistakeCount: 0, lastPracticedAt: 1700000003000 },
    },
    mistakes: {
      '90:4': {
        key: '90:4',
        surahNumber: 90,
        surahNameLatin: 'Al-Balad',
        ayahNumber: 4,
        arabicPreview: 'لَقَدْ خَلَقْنَا الْإِنْسَانَ',
        mistakeCount: 3,
        masteredStreak: 0,
        lastMistakeAt: 1700000004000,
      },
    },
  });

  const heatmap = buildSurahOverviewHeatmap(game, progress);

  assert.equal(heatmap.items.length, 20);
  // Ayah 1: completed in session + cleanCount 1 -> mastered
  assert.equal(heatmap.items[0].tier, 'mastered');
  assert.equal(heatmap.items[0].isCompletedInSession, true);

  // Ayah 2: currently active in session -> in-progress
  assert.equal(heatmap.items[1].tier, 'in-progress');
  assert.equal(heatmap.items[1].isCurrentInSession, true);
  assert.ok(heatmap.items[1].sessionWordProgress);

  // Ayah 3: cleanCount >= 2 -> mastered
  assert.equal(heatmap.items[2].tier, 'mastered');

  // Ayah 4: active mistake record -> needs-review
  assert.equal(heatmap.items[3].tier, 'needs-review');
  assert.equal(heatmap.items[3].activeMistakeCount, 3);

  // Ayah 5: cleanCount === 1 -> completed
  assert.equal(heatmap.items[4].tier, 'completed');

  // Ayah 6: unpracticed
  assert.equal(heatmap.items[5].tier, 'unpracticed');

  assert.equal(heatmap.summary.totalAyahs, 20);
  assert.equal(heatmap.summary.masteredCount, 2);
  assert.equal(heatmap.summary.completedCount, 1);
  assert.equal(heatmap.summary.inProgressCount, 1);
  assert.equal(heatmap.summary.needsReviewCount, 1);
  assert.equal(heatmap.summary.unpracticedCount, 15);
  assert.equal(heatmap.summary.coveredCount, 3);
  assert.equal(heatmap.summary.coveragePercent, 15);
});

test('historical 3-star Surah completion lifts non-mistake ayahs to mastered while preserving mistake highlights', () => {
  const surah = getDefaultFeaturedSurah();
  const game = createMushafGame(surah, 'tebak-arti', 1, null, 77);
  const progress = normalizeProgressStore({
    records: {
      '90:tebak-ayat': {
        stars: 3,
        bestScore: 950,
        bestAccuracy: 100,
        completedAt: 1700000010000,
      },
    },
    mistakes: {
      '90:10': {
        key: '90:10',
        surahNumber: 90,
        surahNameLatin: 'Al-Balad',
        ayahNumber: 10,
        arabicPreview: 'وَهَدَيْنَاهُ النَّجْدَيْنِ',
        mistakeCount: 1,
        masteredStreak: 0,
        lastMistakeAt: 1700000011000,
      },
    },
  });

  const heatmap = buildSurahOverviewHeatmap(game, progress);
  assert.equal(heatmap.items[0].tier, 'in-progress'); // Ayah 1 is active
  assert.equal(heatmap.items[1].tier, 'mastered'); // Historical 3★
  assert.equal(heatmap.items[9].tier, 'needs-review'); // Ayah 10 has active mistake
  assert.equal(heatmap.summary.masteredCount, 18);
  assert.equal(heatmap.summary.needsReviewCount, 1);
});

test('buildSurahOverviewHeatmap supports cross-surah review-mistakes sessions without key collisions', () => {
  const surah = getDefaultFeaturedSurah();
  const game = createReviewMistakesGame(
    [
      {
        ...surah.ayahs[0],
        sourceSurahNumber: 90,
        sourceSurahNameLatin: 'Al-Balad',
        mistakeCount: 2,
      },
      {
        ...surah.ayahs[0],
        numberInSurah: 1,
        sourceSurahNumber: 112,
        sourceSurahNameLatin: 'Al-Ikhlas',
        mistakeCount: 1,
      },
    ],
    'tebak-arti',
    1,
    99
  );

  const progress = normalizeProgressStore({});
  const heatmap = buildSurahOverviewHeatmap(game, progress);

  assert.equal(heatmap.items.length, 2);
  assert.equal(heatmap.items[0].surahNumber, 90);
  assert.equal(heatmap.items[0].tier, 'in-progress');
  assert.equal(heatmap.items[1].surahNumber, 112);
  assert.notEqual(heatmap.items[0].key, heatmap.items[1].key);
});

test('normalizeAyahMasteryMap, recordAyahMasteryEntry, and matchesOverviewFilter behave deterministically', () => {
  const normalized = normalizeAyahMasteryMap({
    '90:1': { cleanCount: 2, mistakeCount: 0, lastPracticedAt: 1700000000000 },
    'invalid-key': { cleanCount: 5, mistakeCount: 0, lastPracticedAt: 1700000000000 },
    '90:2': { cleanCount: 0, mistakeCount: 0, lastPracticedAt: 1700000000000 },
  });

  assert.deepEqual(Object.keys(normalized), ['90:1']);
  const updated = recordAyahMasteryEntry(normalized, 90, 1, false, 1700000005000);
  assert.equal(updated['90:1'].cleanCount, 3);
  const withMistake = recordAyahMasteryEntry(updated, 90, 4, true, 1700000006000);
  assert.equal(withMistake['90:4'].mistakeCount, 1);

  assert.equal(matchesOverviewFilter('mastered', 'completed'), true);
  assert.equal(matchesOverviewFilter('completed', 'completed'), true);
  assert.equal(matchesOverviewFilter('needs-review', 'completed'), false);
  assert.equal(matchesOverviewFilter('needs-review', 'needs-review'), true);
  assert.equal(matchesOverviewFilter('unpracticed', 'unpracticed'), true);
  assert.equal(matchesOverviewFilter('in-progress', 'unpracticed'), true);
});
