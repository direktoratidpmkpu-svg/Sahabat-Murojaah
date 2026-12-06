import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_SURAH_META } from '../data/surahRepository';
import {
  DAILY_DUA_LIST,
  getDailyDua,
  getDailyDuaCatalog,
  getDailyDuaIndex,
} from './dailyDua';

test('all curated Doa Harian entries have valid Quranic metadata, Arabic text, meaning, and Kemenag links', () => {
  assert.ok(DAILY_DUA_LIST.length >= 10);
  const seenIds = new Set<string>();

  for (const item of DAILY_DUA_LIST) {
    assert.ok(item.id.trim().length > 0);
    assert.equal(seenIds.has(item.id), false, `Duplicate dua id: ${item.id}`);
    seenIds.add(item.id);
    assert.ok(item.title.trim().length > 0);
    assert.ok(item.arabicText.trim().length > 0);
    assert.ok(item.transliteration.trim().length > 0);
    assert.ok(item.meaningId.trim().length > 0);
    assert.ok(item.surahNumber >= 1 && item.surahNumber <= 114);
    assert.ok(item.startAyah >= 1 && item.endAyah >= item.startAyah);
  }
});

test('getDailyDuaIndex advances deterministically by +1 each calendar day and wraps cleanly', () => {
  const idx1 = getDailyDuaIndex('2026-12-01');
  const idx2 = getDailyDuaIndex('2026-12-02');
  const idx3 = getDailyDuaIndex('2026-12-03');

  assert.equal(idx2, (idx1 + 1) % DAILY_DUA_LIST.length);
  assert.equal(idx3, (idx2 + 1) % DAILY_DUA_LIST.length);
  // Same date always yields identical result
  assert.equal(getDailyDua('2026-12-02').id, getDailyDua('2026-12-02').id);
});

test('getDailyDua builds formatted reference, Kemenag link, and supports positive/negative browse offsets', () => {
  const today = getDailyDua('2026-12-02');
  assert.ok(today.referenceLabel.startsWith('QS. '));
  assert.ok(today.kemenagUrl.startsWith('https://quran.kemenag.go.id/quran/per-ayat/surah/'));
  assert.equal(today.formattedDateId, 'Rabu, 2 Des 2026');

  const next = getDailyDua('2026-12-02', 1);
  assert.notEqual(next.id, today.id);
  assert.equal(next.index, (today.index + 1) % DAILY_DUA_LIST.length);

  const prev = getDailyDua('2026-12-02', -1);
  assert.equal(
    prev.index,
    (today.index - 1 + DAILY_DUA_LIST.length) % DAILY_DUA_LIST.length
  );

  // Full cycle returns to the exact same supplication
  const cycled = getDailyDua('2026-12-02', DAILY_DUA_LIST.length);
  assert.equal(cycled.id, today.id);
});

test('all Doa Harian ayah bounds match standard Mushaf counts and kidsOnly filters child-appropriate entries', () => {
  const metaMap = new Map(ALL_SURAH_META.map((m) => [m.number, m]));
  for (const item of DAILY_DUA_LIST) {
    const meta = metaMap.get(item.surahNumber);
    assert.ok(meta, `Surah ${item.surahNumber} must exist`);
    assert.ok(
      item.startAyah >= 1 && item.endAyah <= meta.numberOfAyahs,
      `Doa ${item.id} (${item.surahNumber}:${item.startAyah}-${item.endAyah}) exceeds ${meta.numberOfAyahs} ayahs`
    );
  }

  const kidsCatalog = getDailyDuaCatalog(true);
  assert.ok(kidsCatalog.length >= 10 && kidsCatalog.length < DAILY_DUA_LIST.length);
  assert.ok(kidsCatalog.every((item) => item.kidsSuitable));
  assert.equal(
    kidsCatalog.some((item) => item.id === 'penyejuk-hati-furqan'),
    false
  );
  assert.equal(
    kidsCatalog.some((item) => item.id === 'kesabaran-keteguhan-baqarah'),
    false
  );

  for (let offset = 0; offset < kidsCatalog.length; offset++) {
    const dua = getDailyDua('2026-12-06', offset, true);
    assert.equal(dua.kidsSuitable, true);
    assert.equal(dua.totalCount, kidsCatalog.length);
  }
});

