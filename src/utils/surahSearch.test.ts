import test from 'node:test';
import assert from 'node:assert/strict';
import surahMetaJson from '../data/surahMeta.json';
import type { SurahMeta } from '../game/mushafEngine';
import { searchSurahAndVerse } from './surahSearch';

const ALL_SURAHS = surahMetaJson as SurahMeta[];

test('searchSurahAndVerse parses numeric Surah:Ayah and Surah Ayah references', () => {
  const res1 = searchSurahAndVerse(ALL_SURAHS, '90:10');
  assert.equal(res1.validationError, null);
  assert.equal(res1.verseJump?.surah.number, 90);
  assert.equal(res1.verseJump?.ayahNumber, 10);

  const res2 = searchSurahAndVerse(ALL_SURAHS, '67 15');
  assert.equal(res2.validationError, null);
  assert.equal(res2.verseJump?.surah.number, 67);
  assert.equal(res2.verseJump?.ayahNumber, 15);

  const res3 = searchSurahAndVerse(ALL_SURAHS, '2:255');
  assert.equal(res3.validationError, null);
  assert.equal(res3.verseJump?.surah.number, 2);
  assert.equal(res3.verseJump?.ayahNumber, 255);
});

test('searchSurahAndVerse parses Indonesian/English Surah names with verse numbers', () => {
  const balad = searchSurahAndVerse(ALL_SURAHS, 'Al-Balad 10');
  assert.equal(balad.validationError, null);
  assert.equal(balad.verseJump?.surah.number, 90);
  assert.equal(balad.verseJump?.ayahNumber, 10);

  const baqarah = searchSurahAndVerse(ALL_SURAHS, 'Al-Baqarah ayat 255');
  assert.equal(baqarah.validationError, null);
  assert.equal(baqarah.verseJump?.surah.number, 2);
  assert.equal(baqarah.verseJump?.ayahNumber, 255);

  const fatihah = searchSurahAndVerse(ALL_SURAHS, 'Al-Fatihah:5');
  assert.equal(fatihah.validationError, null);
  assert.equal(fatihah.verseJump?.surah.number, 1);
  assert.equal(fatihah.verseJump?.ayahNumber, 5);

  const ikhlas = searchSurahAndVerse(ALL_SURAHS, 'Al-Ikhlas 3');
  assert.equal(ikhlas.validationError, null);
  assert.equal(ikhlas.verseJump?.surah.number, 112);
  assert.equal(ikhlas.verseJump?.ayahNumber, 3);
});

test('searchSurahAndVerse returns helpful validation errors for out-of-range Surah or verse numbers', () => {
  const badVerse = searchSurahAndVerse(ALL_SURAHS, '90:25');
  assert.equal(badVerse.verseJump, null);
  assert.ok(badVerse.validationError?.includes('20 ayat'));

  const zeroVerse = searchSurahAndVerse(ALL_SURAHS, 'Al-Mulk 0');
  assert.equal(zeroVerse.verseJump, null);
  assert.ok(zeroVerse.validationError?.includes('30 ayat'));

  const badSurah = searchSurahAndVerse(ALL_SURAHS, '120:1');
  assert.equal(badSurah.verseJump, null);
  assert.ok(badSurah.validationError?.includes('1 sampai 114'));
});

test('searchSurahAndVerse matches Surah names in Latin and Arabic without verse number', () => {
  const byName = searchSurahAndVerse(ALL_SURAHS, 'Yasin');
  assert.equal(byName.verseJump, null);
  assert.equal(byName.matchingSurahs[0]?.number, 36);

  const byArabic = searchSurahAndVerse(ALL_SURAHS, 'البلد');
  assert.equal(byArabic.verseJump, null);
  assert.equal(byArabic.matchingSurahs[0]?.number, 90);
});
