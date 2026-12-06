import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASMALAH_TEXT,
  createReviewMistakesGame,
  evaluateGuess,
  type SurahData,
} from '../game/mushafEngine';
import type { MistakeBankMap } from './mistakeBank';
import {
  buildReviewMistakeVerses,
  extractMistakeSurahNumbers,
  summarizeMistakeReview,
} from './reviewMistakes';

const MOCK_SURAH_IKHLAS: SurahData = {
  number: 112,
  nameArabic: 'سُورَةُ الإِخْلَاصِ',
  nameLatin: 'Al-Ikhlas',
  meaningId: 'Ikhlas',
  revelationType: 'Makkiyah',
  juz: 30,
  startPage: 604,
  endPage: 604,
  ayahs: [
    {
      numberInSurah: 1,
      text: `${BASMALAH_TEXT} قُلْ هُوَ اللَّهُ أَحَدٌ`,
      translationId: 'Katakanlah: Dialah Allah, Yang Maha Esa.',
      page: 604,
      juz: 30,
    },
    {
      numberInSurah: 2,
      text: 'اللَّهُ الصَّمَدُ',
      translationId: 'Allah adalah Tuhan yang bergantung kepada-Nya segala sesuatu.',
      page: 604,
      juz: 30,
    },
    {
      numberInSurah: 3,
      text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
      translationId: 'Dia tiada beranak dan tidak pula diperanakkan.',
      page: 604,
      juz: 30,
    },
  ],
};

const MOCK_SURAH_KAUTSAR: SurahData = {
  number: 108,
  nameArabic: 'سُورَةُ الكَوْثَرِ',
  nameLatin: 'Al-Kautsar',
  meaningId: 'Nikmat yang Berlimpah',
  revelationType: 'Makkiyah',
  juz: 30,
  startPage: 602,
  endPage: 602,
  ayahs: [
    {
      numberInSurah: 1,
      text: `${BASMALAH_TEXT} إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ`,
      translationId: 'Sesungguhnya Kami telah memberikan kepadamu nikmat yang banyak.',
      page: 602,
      juz: 30,
    },
    {
      numberInSurah: 2,
      text: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ',
      translationId: 'Maka dirikanlah shalat karena Tuhanmu; dan berkorbanlah.',
      page: 602,
      juz: 30,
    },
  ],
};

const SAMPLE_MISTAKES: MistakeBankMap = {
  '112:1': {
    key: '112:1',
    surahNumber: 112,
    surahNameLatin: 'Al-Ikhlas',
    ayahNumber: 1,
    arabicPreview: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    mistakeCount: 3,
    masteredStreak: 1,
    lastMistakeAt: 1000,
  },
  '108:1': {
    key: '108:1',
    surahNumber: 108,
    surahNameLatin: 'Al-Kautsar',
    ayahNumber: 1,
    arabicPreview: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ',
    mistakeCount: 1,
    masteredStreak: 0,
    lastMistakeAt: 2000,
  },
};

test('summarizeMistakeReview handles empty and multi-surah mistake maps accurately', () => {
  const empty = summarizeMistakeReview({});
  assert.equal(empty.verseCount, 0);
  assert.equal(empty.surahCount, 0);
  assert.equal(empty.totalMistakeHits, 0);
  assert.deepEqual(empty.previewRecords, []);

  const summary = summarizeMistakeReview(SAMPLE_MISTAKES);
  assert.equal(summary.verseCount, 2);
  assert.equal(summary.surahCount, 2);
  assert.equal(summary.totalMistakeHits, 4);
  assert.equal(summary.previewRecords[0].key, '112:1');
  assert.equal(summary.previewRecords[1].key, '108:1');
});

test('extractMistakeSurahNumbers returns deduplicated Surah numbers in priority order', () => {
  const bank: MistakeBankMap = {
    ...SAMPLE_MISTAKES,
    '112:3': {
      key: '112:3',
      surahNumber: 112,
      surahNameLatin: 'Al-Ikhlas',
      ayahNumber: 3,
      arabicPreview: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
      mistakeCount: 2,
      masteredStreak: 0,
      lastMistakeAt: 1500,
    },
  };
  assert.deepEqual(extractMistakeSurahNumbers(bank), [112, 108]);
});

test('buildReviewMistakeVerses includes ONLY tracked mistake verses and strips Basmalah on ayah 1', () => {
  const surahMap = new Map<number, SurahData>([
    [112, MOCK_SURAH_IKHLAS],
    [108, MOCK_SURAH_KAUTSAR],
  ]);

  const verses = buildReviewMistakeVerses(SAMPLE_MISTAKES, surahMap);
  assert.equal(verses.length, 2);

  // Ordered by mistakeCount desc (112:1 first, then 108:1)
  assert.equal(verses[0].surahNumber, 112);
  assert.equal(verses[0].ayahNumber, 1);
  assert.equal(verses[0].ayah.text, 'قُلْ هُوَ اللَّهُ أَحَدٌ');
  assert.equal(verses[0].ayah.sourceSurahNumber, 112);
  assert.equal(verses[0].ayah.sourceSurahNameLatin, 'Al-Ikhlas');
  assert.equal(verses[0].ayah.mistakeCount, 3);
  assert.equal(verses[0].ayah.masteredStreak, 1);

  assert.equal(verses[1].surahNumber, 108);
  assert.equal(verses[1].ayahNumber, 1);
  assert.equal(verses[1].ayah.text, 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ');
  assert.equal(verses[1].ayah.sourceSurahNumber, 108);
  assert.equal(verses[1].ayah.sourceSurahNameLatin, 'Al-Kautsar');
});

test('createReviewMistakesGame separates colliding ayah numbers across Surahs via ayahIndex and plays cleanly to victory', () => {
  const surahMap = new Map<number, SurahData>([
    [112, MOCK_SURAH_IKHLAS],
    [108, MOCK_SURAH_KAUTSAR],
  ]);
  const verses = buildReviewMistakeVerses(SAMPLE_MISTAKES, surahMap);

  let state = createReviewMistakesGame(
    verses.map((v) => v.ayah),
    'tebak-ayat',
    1,
    12345
  );

  assert.equal(state.sessionKind, 'review-mistakes');
  assert.equal(state.ayahs.length, 2);
  // Al-Ikhlas:1 (4 words) + Al-Kautsar:1 (3 words) = 7 tokens total
  assert.equal(state.tokens.length, 7);
  assert.equal(state.tokens[0].ayahIndex, 0);
  assert.equal(state.tokens[4].ayahIndex, 1);

  let ayahCompleteEvents = 0;
  let steps = 0;
  while (state.status === 'playing' && steps < 20) {
    const correct = state.choices.find((c) => c.isCorrect);
    assert.ok(correct, 'expected a correct choice on every token');
    state = evaluateGuess(state, correct.id, 12345 + steps);
    if (state.lastFeedback?.type === 'ayah-complete') {
      ayahCompleteEvents++;
    }
    steps++;
  }

  assert.equal(state.status, 'victory');
  assert.equal(steps, 7);
  assert.equal(ayahCompleteEvents, 2, 'must fire ayah-complete for both colliding ayah-1 verses');
  assert.equal(state.correctCount, 7);
  assert.equal(state.mistakeCount, 0);
});

test('createReviewMistakesGame works cleanly in tebak-arti mode even with only 1 mistake verse', () => {
  const singleMistake: MistakeBankMap = {
    '112:1': SAMPLE_MISTAKES['112:1'],
  };
  const surahMap = new Map<number, SurahData>([[112, MOCK_SURAH_IKHLAS]]);
  const verses = buildReviewMistakeVerses(singleMistake, surahMap);

  let state = createReviewMistakesGame(
    verses.map((v) => v.ayah),
    'tebak-arti',
    2,
    999
  );

  assert.equal(state.sessionKind, 'review-mistakes');
  assert.equal(state.ayahs.length, 1);
  assert.equal(state.choices.length, 4);
  assert.equal(new Set(state.choices.map((c) => c.text)).size, 4);

  const correct = state.choices.find((c) => c.isCorrect);
  assert.ok(correct);
  state = evaluateGuess(state, correct.id, 1000);
  assert.equal(state.status, 'victory');
});
