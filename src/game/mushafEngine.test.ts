import test from 'node:test';
import assert from 'node:assert/strict';
import bundledSurahs from '../data/bundledSurahs.json';
import { JUZ_CATALOG } from '../data/juzCatalog';
import {
  BASMALAH_TEXT,
  applyHint,
  buildMeaningChoices,
  calculateStars,
  createMushafGame,
  evaluateGuess,
  getAccuracyPercent,
  getNextPageInSurah,
  getStartingPageForJuz,
  stripBasmalah,
  TIME_ATTACK_AYAH_BONUS_SEC,
  TIME_ATTACK_MISTAKE_PENALTY_SEC,
  tickTimeAttack,
  toArabicDigits,
  tokenizeAyah,
  type SurahData,
} from './mushafEngine';

const MOCK_SURAH: SurahData = {
  number: 112,
  nameArabic: 'سُورَةُ الإِخۡلَاصِ',
  nameLatin: 'Al-Ikhlas',
  meaningId: 'Memurnikan Keesaan Allah',
  revelationType: 'Makkiyah',
  juz: 30,
  startPage: 604,
  endPage: 604,
  ayahs: [
    {
      numberInSurah: 1,
      text: `${BASMALAH_TEXT} قُلْ هُوَ اللَّهُ أَحَدٌ`,
      translationId: 'Katakanlah: "Dialah Allah, Yang Maha Esa."',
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
      translationId: 'Dia tiada beranak dan tidak pula diperanakkan,',
      page: 604,
      juz: 30,
    },
    {
      numberInSurah: 4,
      text: 'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ',
      translationId: 'dan tidak ada seorangpun yang setara dengan Dia.',
      page: 604,
      juz: 30,
    },
  ],
};

test('toArabicDigits converts Latin numbers to Eastern Arabic numerals', () => {
  assert.equal(toArabicDigits(1), '١');
  assert.equal(toArabicDigits(20), '٢٠');
  assert.equal(toArabicDigits(594), '٥٩٤');
});

test('stripBasmalah removes leading Basmalah on surahs other than Al-Fatihah and At-Taubah', () => {
  assert.equal(
    stripBasmalah(`${BASMALAH_TEXT} قُلْ هُوَ اللَّهُ أَحَدٌ`, 112, 1),
    'قُلْ هُوَ اللَّهُ أَحَدٌ'
  );
  // Al-Fatihah ayah 1 keeps Basmalah and strips BOM
  assert.equal(
    stripBasmalah(`\uFEFF${BASMALAH_TEXT}`, 1, 1),
    BASMALAH_TEXT
  );
  // Ayah 2 is untouched
  assert.equal(stripBasmalah('اللَّهُ الصَّمَدُ', 112, 2), 'اللَّهُ الصَّمَدُ');
});

test('tokenizeAyah splits words cleanly and attaches standalone waqf marks', () => {
  const words = tokenizeAyah('قُلْ هُوَ ۖ اللَّهُ أَحَدٌ');
  assert.deepEqual(words, ['قُلْ', 'هُوَ ۖ', 'اللَّهُ', 'أَحَدٌ']);
});

test('buildWordChoices returns unique options with exact count for level 1 and 2', () => {
  const game1 = createMushafGame(MOCK_SURAH, 'tebak-ayat', 1, null, 42);
  assert.equal(game1.choices.length, 4);
  assert.equal(game1.choices.filter((c) => c.isCorrect).length, 1);
  assert.equal(new Set(game1.choices.map((c) => c.text)).size, 4);

  const game2 = createMushafGame(MOCK_SURAH, 'tebak-ayat', 2, null, 42);
  assert.equal(game2.choices.length, 6);
  assert.equal(game2.choices.filter((c) => c.isCorrect).length, 1);
  assert.equal(new Set(game2.choices.map((c) => c.text)).size, 6);
});

test('evaluateGuess advances word-by-word and reaches victory in Tebak Ayat', () => {
  let state = createMushafGame(MOCK_SURAH, 'tebak-ayat', 1, null, 123);
  const totalTokens = state.tokens.length;
  assert.equal(totalTokens, 15);

  for (let i = 0; i < totalTokens; i++) {
    const correctChoice = state.choices.find((c) => c.isCorrect);
    assert.ok(correctChoice, `Missing correct choice at step ${i}`);
    state = evaluateGuess(state, correctChoice.id, 123);
  }

  assert.equal(state.status, 'victory');
  assert.equal(state.correctCount, totalTokens);
  assert.equal(state.mistakeCount, 0);
  assert.equal(state.hearts, 5);
  assert.equal(
    calculateStars(
      getAccuracyPercent(state.correctCount, state.mistakeCount),
      state.hearts,
      state.maxHearts
    ),
    3
  );
});

test('wrong guesses decrement hearts and reach gameover at 0 hearts', () => {
  let state = createMushafGame(MOCK_SURAH, 'tebak-ayat', 2, null, 99);
  assert.equal(state.hearts, 3);

  for (let i = 0; i < 3; i++) {
    const wrongChoice = state.choices.find((c) => !c.isCorrect && !c.eliminated);
    assert.ok(wrongChoice);
    state = evaluateGuess(state, wrongChoice.id, 99);
  }

  assert.equal(state.hearts, 0);
  assert.equal(state.status, 'gameover');
  assert.equal(state.mistakeCount, 3);
});

test('applyHint eliminates distractors and decrements hint count', () => {
  const initial = createMushafGame(MOCK_SURAH, 'tebak-ayat', 2, null, 7);
  assert.equal(initial.hintsRemaining, 2);

  const afterHint = applyHint(initial);
  assert.equal(afterHint.hintsRemaining, 1);
  const eliminatedCount = afterHint.choices.filter((c) => c.eliminated).length;
  assert.ok(eliminatedCount >= 2);
  // Correct answer must never be eliminated
  assert.equal(afterHint.choices.find((c) => c.isCorrect)?.eliminated, false);
});

test('Tebak Arti mode generates valid meaning choices and completes cleanly', () => {
  let state = createMushafGame(MOCK_SURAH, 'tebak-arti', 1, null, 55);
  assert.equal(state.choices.length, 3);
  assert.equal(buildMeaningChoices(state.ayahs, 0, 2, 55).length, 4);

  for (let i = 0; i < state.ayahs.length; i++) {
    const correct = state.choices.find((c) => c.isCorrect);
    assert.ok(correct);
    state = evaluateGuess(state, correct.id, 55);
  }

  assert.equal(state.status, 'victory');
  assert.equal(state.correctCount, 4);
});

test('multi-page surah helpers navigate pages and respect preferred Juz', () => {
  const multiPageSurah: SurahData = {
    ...MOCK_SURAH,
    number: 2,
    nameLatin: 'Al-Baqarah',
    startPage: 2,
    endPage: 49,
    ayahs: [
      { numberInSurah: 1, text: 'الم', translationId: 'Alif Lam Mim', page: 2, juz: 1 },
      { numberInSurah: 142, text: 'سَيَقُولُ السُّفَهَاءُ', translationId: 'Orang-orang kurang akal...', page: 22, juz: 2 },
      { numberInSurah: 253, text: 'تِلْكَ الرُّسُلُ', translationId: 'Rasul-rasul itu...', page: 42, juz: 3 },
    ],
  };

  assert.equal(getStartingPageForJuz(multiPageSurah, 2), 22);
  assert.equal(getStartingPageForJuz(multiPageSurah, 3), 42);
  assert.equal(getNextPageInSurah([2, 22, 42], 2), 22);
  assert.equal(getNextPageInSurah([2, 22, 42], 42), null);
});

test('all 39 bundled offline surahs and 30 Juz catalog pass data integrity checks', () => {
  const list = bundledSurahs as SurahData[];
  assert.equal(list.length, 39);
  assert.equal(JUZ_CATALOG.length, 30);

  for (const surah of list) {
    assert.ok(surah.ayahs.length > 0, `Surah ${surah.number} has no ayahs`);
    const game = createMushafGame(surah, 'tebak-ayat', 1);
    assert.ok(game.tokens.length > 0, `Surah ${surah.number} produced 0 tokens`);
    assert.equal(game.choices.length, 4, `Surah ${surah.number} choice count mismatch`);
    assert.equal(
      game.choices.filter((c) => c.isCorrect).length,
      1,
      `Surah ${surah.number} missing unique correct choice`
    );
    // Verify no leftover Basmalah text in ayah 1 for non-Fatihah/Taubah surahs
    if (surah.number !== 1 && surah.number !== 9) {
      assert.equal(
        game.ayahs[0].text.startsWith(BASMALAH_TEXT),
        false,
        `Surah ${surah.number} still contains Basmalah in ayah 1`
      );
    }
  }
});

test('createMushafGame with startAyahNumber jumps directly to the target page and verse', () => {
  const list = bundledSurahs as SurahData[];
  const alMulk = list.find((s) => s.number === 67)!;

  // Al-Mulk ayah 15 is on Mushaf page 563 (second page of Al-Mulk)
  const gameWord = createMushafGame(alMulk, 'tebak-ayat', 1, null, 42, 15);
  assert.equal(gameWord.selectedPage, 563);
  assert.equal(gameWord.tokens[gameWord.currentTokenIndex]?.ayahNumber, 15);
  assert.equal(gameWord.tokens[gameWord.currentTokenIndex]?.wordIndexInAyah, 0);
  assert.equal(gameWord.ayahs[gameWord.currentAyahIndex]?.numberInSurah, 15);

  const gameMeaning = createMushafGame(alMulk, 'tebak-arti', 1, null, 42, 15);
  assert.equal(gameMeaning.selectedPage, 563);
  assert.equal(gameMeaning.ayahs[gameMeaning.currentAyahIndex]?.numberInSurah, 15);
});

test('Tantangan Waktu mode tracks countdown, ayah bonus, mistake penalty, and timeout gameover', () => {
  let state = createMushafGame(MOCK_SURAH, 'tantangan-waktu', 1, null, 77);
  assert.ok(state.timeLimitSeconds !== null && state.timeLimitSeconds >= 30);
  assert.equal(state.timeRemainingSeconds, state.timeLimitSeconds);

  // Tick down 5 seconds
  state = tickTimeAttack(state, 5);
  assert.equal(state.timeRemainingSeconds, state.timeLimitSeconds! - 5);

  // Wrong answer deducts TIME_ATTACK_MISTAKE_PENALTY_SEC
  const wrongChoice = state.choices.find((c) => !c.isCorrect)!;
  const beforeWrong = state.timeRemainingSeconds!;
  state = evaluateGuess(state, wrongChoice.id, 77);
  assert.equal(
    state.timeRemainingSeconds,
    beforeWrong - TIME_ATTACK_MISTAKE_PENALTY_SEC
  );

  // Completing ayah 1 (4 words) awards TIME_ATTACK_AYAH_BONUS_SEC
  const beforeAyahDone = state.timeRemainingSeconds!;
  for (let i = 0; i < 4; i++) {
    const correct = state.choices.find((c) => c.isCorrect)!;
    state = evaluateGuess(state, correct.id, 77);
  }
  assert.equal(state.lastFeedback?.type, 'ayah-complete');
  assert.equal(
    state.timeRemainingSeconds,
    beforeAyahDone + TIME_ATTACK_AYAH_BONUS_SEC
  );

  // Ticking remaining time to 0 triggers timeout gameover
  state = tickTimeAttack(state, state.timeRemainingSeconds!);
  assert.equal(state.status, 'gameover');
  assert.equal(state.gameOverReason, 'timeout');
  assert.equal(state.timeRemainingSeconds, 0);
});


