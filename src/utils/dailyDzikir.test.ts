import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_SURAH_META } from '../data/surahRepository';
import {
  DAILY_DZIKIR_LIST,
  DZIKIR_TARGET_OPTIONS,
  formatDzikirForClipboard,
  formatDzikirTargetLabel,
  getDailyDzikir,
  getDailyDzikirCatalog,
  getEffectiveDzikirTarget,
  incrementDzikirCount,
  normalizeDzikirCounterStore,
  normalizeDzikirTargetStore,
  resetDzikirCount,
  setDzikirTarget,
} from './dailyDzikir';

test('getDailyDzikir returns deterministic daily Quranic dhikr and wraps negative/positive offsets cleanly', () => {
  const first = getDailyDzikir('2026-12-05', 0);
  const sameDay = getDailyDzikir('2026-12-05', 0);
  assert.equal(first.id, sameDay.id);
  assert.equal(first.totalCount, DAILY_DZIKIR_LIST.length);
  assert.ok(first.referenceLabel.startsWith('QS. '));

  const next = getDailyDzikir('2026-12-05', 1);
  assert.notEqual(next.id, first.id);
  assert.equal(next.index, (first.index + 1) % DAILY_DZIKIR_LIST.length);

  const wrappedBack = getDailyDzikir('2026-12-05', -DAILY_DZIKIR_LIST.length);
  assert.equal(wrappedBack.id, first.id);
});

test('formatDzikirForClipboard includes title, reference, Arabic text, transliteration, and meaning', () => {
  const dzikir = getDailyDzikir('2026-12-05', 0);
  const text = formatDzikirForClipboard(dzikir);
  assert.ok(text.includes(dzikir.title));
  assert.ok(text.includes(dzikir.referenceLabel));
  assert.ok(text.includes(dzikir.arabicText));
  assert.ok(text.includes(dzikir.transliteration));
  assert.ok(text.includes(dzikir.meaningId));
});

test('dzikir counter increments, resets, and automatically clears on a new calendar day', () => {
  let store = normalizeDzikirCounterStore(null, '2026-12-05');
  assert.deepEqual(store, { dateKey: '2026-12-05', counts: {} });

  store = incrementDzikirCount(store, 'hasbunallah-ali-imran', '2026-12-05');
  store = incrementDzikirCount(store, 'hasbunallah-ali-imran', '2026-12-05');
  assert.equal(store.counts['hasbunallah-ali-imran'], 2);

  // Resetting removes count for that dhikr only
  store = incrementDzikirCount(store, 'dzikir-yunus-anbiya', '2026-12-05');
  store = resetDzikirCount(store, 'hasbunallah-ali-imran', '2026-12-05');
  assert.equal(store.counts['hasbunallah-ali-imran'], undefined);
  assert.equal(store.counts['dzikir-yunus-anbiya'], 1);

  // New day automatically starts fresh
  const nextDay = normalizeDzikirCounterStore(store, '2026-12-06');
  assert.deepEqual(nextDay, { dateKey: '2026-12-06', counts: {} });
});

test('customizable dzikir targets support Bebas, 3x, 7x, 10x, 33x and sanitize invalid entries', () => {
  assert.deepEqual(DZIKIR_TARGET_OPTIONS, ['free', 3, 7, 10, 33]);
  assert.equal(formatDzikirTargetLabel('free'), 'Bebas');
  assert.equal(formatDzikirTargetLabel(33), '33x');

  const hasbiyallah = DAILY_DZIKIR_LIST.find(
    (item) => item.id === 'hasbiyallah-taubah'
  )!;
  const hasbunallah = DAILY_DZIKIR_LIST.find(
    (item) => item.id === 'hasbunallah-ali-imran'
  )!;

  assert.equal(getEffectiveDzikirTarget(hasbiyallah, {}), 7);
  assert.equal(getEffectiveDzikirTarget(hasbunallah, {}), 'free');

  let targets = normalizeDzikirTargetStore({
    'hasbunallah-ali-imran': 33,
    'invalid-number': 99,
    'invalid-type': 'ten',
  });
  assert.deepEqual(targets, { 'hasbunallah-ali-imran': 33 });
  assert.equal(getEffectiveDzikirTarget(hasbunallah, targets), 33);

  targets = setDzikirTarget(targets, 'hasbiyallah-taubah', 'free');
  assert.equal(getEffectiveDzikirTarget(hasbiyallah, targets), 'free');
  assert.equal(getEffectiveDzikirTarget(hasbunallah, targets), 33);
});

test('all Dzikir Harian ayah bounds match standard Mushaf counts and kidsOnly excludes bereavement dhikr', () => {
  const metaMap = new Map(ALL_SURAH_META.map((m) => [m.number, m]));
  for (const item of DAILY_DZIKIR_LIST) {
    const meta = metaMap.get(item.surahNumber);
    assert.ok(meta, `Surah ${item.surahNumber} must exist`);
    assert.ok(
      item.startAyah >= 1 &&
        item.endAyah >= item.startAyah &&
        item.endAyah <= meta.numberOfAyahs,
      `Dzikir ${item.id} (${item.surahNumber}:${item.startAyah}-${item.endAyah}) exceeds ${meta.numberOfAyahs} ayahs`
    );
  }

  const kidsCatalog = getDailyDzikirCatalog(true);
  assert.ok(kidsCatalog.length >= 8 && kidsCatalog.length < DAILY_DZIKIR_LIST.length);
  assert.ok(kidsCatalog.every((item) => item.kidsSuitable));
  assert.equal(
    kidsCatalog.some((item) => item.id === 'istirja-baqarah'),
    false
  );

  for (let offset = 0; offset < kidsCatalog.length; offset++) {
    const dzikir = getDailyDzikir('2026-12-06', offset, true);
    assert.equal(dzikir.kidsSuitable, true);
    assert.equal(dzikir.totalCount, kidsCatalog.length);
  }
});

