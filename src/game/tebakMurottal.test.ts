import test from 'node:test';
import assert from 'node:assert/strict';
import { BUNDLED_SURAHS, ALL_SURAH_META } from '../data/surahRepository';
import { applyHint } from './mushafEngine';
import {
  advanceMurottalQuestion,
  buildMurottalChoices,
  createTebakMurottalGame,
  evaluateMurottalGuess,
  extractVerseOpeningClue,
  revealMurottalClue,
  selectMurottalPoolSurahs,
} from './tebakMurottal';

test('selectMurottalPoolSurahs filters short-surahs, juz-30, all-offline, and single-surah accurately', () => {
  const shortPool = selectMurottalPoolSurahs(BUNDLED_SURAHS, 'short-surahs');
  assert.ok(shortPool.length >= 20);
  assert.ok(shortPool.every((s) => s.number >= 93 && s.number <= 114));

  const juz30Pool = selectMurottalPoolSurahs(BUNDLED_SURAHS, 'juz-30');
  assert.ok(juz30Pool.length >= 37);
  assert.ok(juz30Pool.every((s) => s.number >= 78));

  const allPool = selectMurottalPoolSurahs(BUNDLED_SURAHS, 'all-offline');
  assert.equal(allPool.length, BUNDLED_SURAHS.length);

  const alBalad = BUNDLED_SURAHS.find((s) => s.number === 90)!;
  const singlePool = selectMurottalPoolSurahs(
    BUNDLED_SURAHS,
    'single-surah',
    alBalad
  );
  assert.equal(singlePool.length, 1);
  assert.equal(singlePool[0].number, 90);
});

test('buildMurottalChoices creates unique in-range Surah & Ayah options with same-surah and cross-surah distractors', () => {
  const pool = selectMurottalPoolSurahs(BUNDLED_SURAHS, 'juz-30');
  const alBalad = pool.find((s) => s.number === 90)!;
  const metaMap = new Map(ALL_SURAH_META.map((m) => [m.number, m]));
  const targetAyah = {
    ...alBalad.ayahs[3],
    sourceSurahNumber: 90,
    sourceSurahNameLatin: alBalad.nameLatin,
    sourceSurahNameArabic: alBalad.nameArabic,
  };

  const l1Choices = buildMurottalChoices(
    targetAyah,
    pool,
    ALL_SURAH_META,
    1,
    12345
  );
  assert.equal(l1Choices.length, 4);
  assert.equal(l1Choices.filter((c) => c.isCorrect).length, 1);

  const l2Choices = buildMurottalChoices(
    targetAyah,
    pool,
    ALL_SURAH_META,
    2,
    12345
  );
  assert.equal(l2Choices.length, 6);
  assert.equal(l2Choices.filter((c) => c.isCorrect).length, 1);

  // All options must have unique (surahNumber, ayahNumber) and valid ayah range
  const keys = new Set<string>();
  for (const opt of l2Choices) {
    assert.ok(opt.surahNumber && opt.ayahNumber);
    const key = `${opt.surahNumber}:${opt.ayahNumber}`;
    assert.equal(keys.has(key), false, `Duplicate option ${key}`);
    keys.add(key);

    const meta = metaMap.get(opt.surahNumber);
    assert.ok(meta, `Surah ${opt.surahNumber} must exist in metadata`);
    assert.ok(
      opt.ayahNumber >= 1 && opt.ayahNumber <= meta.numberOfAyahs,
      `Ayah ${opt.ayahNumber} out of bounds for Surah ${opt.surahNumber}`
    );
  }

  // Should include at least one same-surah distractor AND at least one other-surah distractor
  const wrongOpts = l2Choices.filter((c) => !c.isCorrect);
  assert.ok(wrongOpts.some((c) => c.surahNumber === 90));
  assert.ok(wrongOpts.some((c) => c.surahNumber !== 90));
});

test('createTebakMurottalGame plays through wrong guess, hint, clue, reveal, next question, and victory', () => {
  const pool = selectMurottalPoolSurahs(BUNDLED_SURAHS, 'short-surahs');
  let state = createTebakMurottalGame({
    poolSurahs: pool,
    allSurahMeta: ALL_SURAH_META,
    scopeId: 'short-surahs',
    level: 1,
    questionCount: 3,
    seed: 2026,
  });

  assert.equal(state.mode, 'tebak-murottal');
  assert.equal(state.sessionKind, 'murottal-quiz');
  assert.equal(state.ayahs.length, 3);
  assert.equal(state.choices.length, 4);
  assert.equal(state.hearts, 5);
  assert.equal(state.murottalMeta?.awaitingNext, false);

  // Wrong answer deducts heart & eliminates choice
  const wrongChoice = state.choices.find((c) => !c.isCorrect)!;
  state = evaluateMurottalGuess(state, wrongChoice.id);
  assert.equal(state.hearts, 4);
  assert.equal(state.mistakeCount, 1);
  assert.equal(
    state.choices.find((c) => c.id === wrongChoice.id)?.eliminated,
    true
  );
  assert.equal(state.murottalMeta?.awaitingNext, false);

  // Hint eliminates remaining distractors cleanly
  state = applyHint(state);
  assert.equal(state.hintsRemaining, 2);
  assert.ok(state.choices.filter((c) => !c.isCorrect && !c.eliminated).length <= 1);

  // Opening clue toggle works without leaking surah name
  state = revealMurottalClue(state);
  assert.equal(state.murottalMeta?.clueRevealed, true);

  // Correct answer reveals verse & waits for advance
  const correct1 = state.choices.find((c) => c.isCorrect)!;
  state = evaluateMurottalGuess(state, correct1.id);
  assert.equal(state.correctCount, 1);
  assert.equal(state.murottalMeta?.awaitingNext, true);
  assert.equal(state.currentAyahIndex, 0);
  assert.equal(state.status, 'playing');

  // Double-clicking while awaitingNext is a no-op
  const scoreBefore = state.score;
  state = evaluateMurottalGuess(state, correct1.id);
  assert.equal(state.score, scoreBefore);

  // Advance to Q2, Q3, and victory
  state = advanceMurottalQuestion(state, pool, ALL_SURAH_META, 2026);
  assert.equal(state.currentAyahIndex, 1);
  assert.equal(state.murottalMeta?.awaitingNext, false);
  assert.equal(state.murottalMeta?.clueRevealed, false);

  const correct2 = state.choices.find((c) => c.isCorrect)!;
  state = evaluateMurottalGuess(state, correct2.id);
  state = advanceMurottalQuestion(state, pool, ALL_SURAH_META, 2026);
  assert.equal(state.currentAyahIndex, 2);

  const correct3 = state.choices.find((c) => c.isCorrect)!;
  state = evaluateMurottalGuess(state, correct3.id);
  assert.equal(state.status, 'playing'); // still revealed so user verifies final verse
  state = advanceMurottalQuestion(state, pool, ALL_SURAH_META, 2026);
  assert.equal(state.status, 'victory');
  assert.equal(state.correctCount, 3);
});

test('extractVerseOpeningClue returns concise opening words with ellipsis without full verse spoiler', () => {
  assert.equal(
    extractVerseOpeningClue('لَا أُقْسِمُ بِهَٰذَا الْبَلَدِ', 2),
    'لَا أُقْسِمُ ...'
  );
  assert.equal(extractVerseOpeningClue('وَالضُّحَىٰ', 2), 'وَالضُّحَىٰ ...');
});

test('Mode Anak Juz 30-restricted metadata keeps single-surah An-Naba (78) distractors strictly within Juz 30', () => {
  const anNaba = BUNDLED_SURAHS.find((s) => s.number === 78)!;
  const juz30Meta = ALL_SURAH_META.filter((m) => m.number >= 78 && m.number <= 114);
  const pool = selectMurottalPoolSurahs(BUNDLED_SURAHS, 'single-surah', anNaba);

  const state = createTebakMurottalGame({
    poolSurahs: pool,
    allSurahMeta: juz30Meta,
    scopeId: 'single-surah',
    level: 1,
    focusedSurah: anNaba,
    seed: 9999,
  });

  assert.equal(state.choices.length, 4);
  for (const choice of state.choices) {
    assert.ok(
      choice.surahNumber !== undefined &&
        choice.surahNumber >= 78 &&
        choice.surahNumber <= 114,
      `Expected Juz 30 Surah, got ${choice.surahNumber}`
    );
  }
});

