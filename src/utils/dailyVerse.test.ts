import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAILY_VERSE_REFS,
  formatIndonesianDateFromKey,
  getDailyVerse,
  getDailyVerseIndex,
  getMsUntilNextLocalMidnight,
} from './dailyVerse';

test('all curated DAILY_VERSE_REFS resolve with authentic Arabic text and Indonesian translation', () => {
  const startMs = Date.UTC(2026, 0, 1);
  for (let i = 0; i < DAILY_VERSE_REFS.length; i++) {
    const d = new Date(startMs + i * 86_400_000);
    const key = [
      d.getUTCFullYear(),
      String(d.getUTCMonth() + 1).padStart(2, '0'),
      String(d.getUTCDate()).padStart(2, '0'),
    ].join('-');

    const verse = getDailyVerse(key);
    assert.ok(verse.arabicText.length > 0, `Empty Arabic text for ${key}`);
    assert.ok(
      !verse.arabicText.startsWith('\uFEFF'),
      `BOM leaked into Arabic text for ${key}`
    );
    assert.ok(
      verse.translationId.length > 0,
      `Empty translation for ${key}`
    );
    const trustedHosts = new Set([
      'quran.kemenag.go.id',
      'quran.com',
      'www.hadits.id',
    ]);
    assert.ok(
      verse.tadabbur.theme.length > 0 &&
        verse.tadabbur.reflection.length >= 40 &&
        verse.tadabbur.actionPrompt.length >= 15 &&
        /Tafsir\s+/i.test(verse.tadabbur.tadabburReference) &&
        verse.tadabbur.renunganReference.length >= 10 &&
        verse.tadabbur.tadabburLinks.length >= 2 &&
        verse.tadabbur.renunganLinks.length >= 1,
      `Incomplete Tadabbur reflection or scholarly links for ${key}`
    );
    for (const link of [
      ...verse.tadabbur.tadabburLinks,
      ...verse.tadabbur.renunganLinks,
    ]) {
      const parsed = new URL(link.url);
      assert.equal(parsed.protocol, 'https:');
      assert.ok(
        trustedHosts.has(parsed.hostname),
        `Untrusted domain ${parsed.hostname} in ${key}`
      );
      assert.ok(link.label.length >= 5, `Empty link label in ${key}`);
    }
    // Ensure Basmalah was stripped from ayah 1 of non-Fatihah surahs (e.g. 67:1, 96:1, 108:1)
    if (verse.surahNumber !== 1 && verse.ayahNumber === 1) {
      assert.equal(
        verse.arabicText.startsWith('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'),
        false,
        `Basmalah should be stripped for ${verse.surahNumber}:1`
      );
    }
  }
});

test('getDailyVerse stays stable within a day and refreshes to a new verse every consecutive day', () => {
  const day1 = getDailyVerse('2026-12-02');
  const day1Again = getDailyVerse('2026-12-02');
  const day2 = getDailyVerse('2026-12-03');
  const yearEnd = getDailyVerse('2026-12-31');
  const newYear = getDailyVerse('2027-01-01');

  assert.deepEqual(day1, day1Again);
  assert.notEqual(
    `${day1.surahNumber}:${day1.ayahNumber}`,
    `${day2.surahNumber}:${day2.ayahNumber}`
  );
  assert.notEqual(
    `${yearEnd.surahNumber}:${yearEnd.ayahNumber}`,
    `${newYear.surahNumber}:${newYear.ayahNumber}`
  );

  // Consecutive days advance index by +1 mod length
  const idx1 = getDailyVerseIndex('2026-12-02');
  const idx2 = getDailyVerseIndex('2026-12-03');
  assert.equal(idx2, (idx1 + 1) % DAILY_VERSE_REFS.length);
});

test('formatIndonesianDateFromKey and getMsUntilNextLocalMidnight format and compute accurately', () => {
  assert.equal(formatIndonesianDateFromKey('2026-12-02'), 'Rabu, 2 Des 2026');
  const sample = new Date(2026, 11, 2, 23, 59, 50, 0);
  const ms = getMsUntilNextLocalMidnight(sample);
  assert.equal(ms, 11_000);
});
