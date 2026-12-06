import test from 'node:test';
import assert from 'node:assert/strict';
import bundledSurahsJson from '../data/bundledSurahs.json';
import {
  createMushafGame,
  getAvailablePages,
  type SurahData,
} from '../game/mushafEngine';
import {
  createBookmarkFromGame,
  formatBookmarkSavedAt,
  isCurrentPageBookmarked,
  normalizeReadingBookmark,
} from './readingBookmark';

const surahs = bundledSurahsJson as SurahData[];
const anNaba = surahs.find((s) => s.number === 78)!;
const alBalad = surahs.find((s) => s.number === 90)!;

test('createBookmarkFromGame captures exact multi-page Surah page and ayah', () => {
  const anNabaPages = getAvailablePages(anNaba);
  assert.ok(anNabaPages.length >= 2, 'An-Naba should span multiple Mushaf pages');
  const secondPage = anNabaPages[1];
  const game = createMushafGame(anNaba, 'tebak-ayat', 2, secondPage, 42);
  const bookmark = createBookmarkFromGame(game, 1_700_000_000_000);

  assert.equal(bookmark.surahNumber, 78);
  assert.equal(bookmark.surahNameLatin, anNaba.nameLatin);
  assert.equal(bookmark.page, secondPage);
  assert.equal(bookmark.ayahNumber, game.ayahs[0].numberInSurah);
  assert.equal(bookmark.mode, 'tebak-ayat');
  assert.equal(bookmark.level, 2);
  assert.equal(isCurrentPageBookmarked(bookmark, game), true);

  // Different page in the same Surah is not marked as the exact saved page
  const firstPageGame = createMushafGame(
    anNaba,
    'tebak-ayat',
    2,
    anNabaPages[0],
    42
  );
  assert.equal(isCurrentPageBookmarked(bookmark, firstPageGame), false);
});

test('normalizeReadingBookmark rejects invalid shapes and preserves valid bookmarks', () => {
  assert.equal(normalizeReadingBookmark(null), null);
  assert.equal(normalizeReadingBookmark({ surahNumber: 0, page: 1 }), null);
  assert.equal(
    normalizeReadingBookmark({
      surahNumber: 120,
      surahNameLatin: 'Invalid',
      page: 1,
      ayahNumber: 1,
      juz: 1,
    }),
    null
  );

  const valid = normalizeReadingBookmark({
    surahNumber: alBalad.number,
    surahNameLatin: alBalad.nameLatin,
    surahNameArabic: alBalad.nameArabic,
    page: 594,
    ayahNumber: 10,
    juz: 30,
    mode: 'tantangan-waktu',
    level: 1,
    savedAt: 1_700_000_000_000,
  });

  assert.ok(valid);
  assert.equal(valid.surahNumber, 90);
  assert.equal(valid.page, 594);
  assert.equal(valid.ayahNumber, 10);
  assert.equal(valid.mode, 'tantangan-waktu');
});

test('formatBookmarkSavedAt formats recent and older timestamps cleanly', () => {
  const now = new Date(2026, 11, 2, 15, 0, 0).getTime();
  assert.equal(formatBookmarkSavedAt(now - 20_000, now), 'Baru saja');
  assert.equal(formatBookmarkSavedAt(now - 12 * 60_000, now), '12 mnt lalu');
  assert.equal(formatBookmarkSavedAt(now - 3 * 3_600_000, now), '3 jam lalu');
  assert.equal(
    formatBookmarkSavedAt(new Date(2026, 10, 29, 10, 0, 0).getTime(), now),
    '29 Nov'
  );
});
