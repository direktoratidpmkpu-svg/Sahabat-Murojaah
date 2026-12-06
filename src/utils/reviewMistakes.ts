import {
  stripBasmalah,
  type AyahData,
  type SurahData,
} from '../game/mushafEngine';
import {
  getSortedMistakes,
  type MistakeBankMap,
  type MistakeRecord,
} from './mistakeBank';

export interface ReviewMistakeVerse {
  key: string;
  surahNumber: number;
  surahNameLatin: string;
  surahNameArabic: string;
  ayahNumber: number;
  mistakeCount: number;
  masteredStreak: number;
  ayah: AyahData;
}

export interface MistakeReviewSummary {
  verseCount: number;
  surahCount: number;
  totalMistakeHits: number;
  previewRecords: MistakeRecord[];
}

export function extractMistakeSurahNumbers(mistakes: MistakeBankMap): number[] {
  const unique = new Set<number>();
  for (const record of getSortedMistakes(mistakes)) {
    unique.add(record.surahNumber);
  }
  return Array.from(unique);
}

export function summarizeMistakeReview(
  mistakes: MistakeBankMap,
  previewLimit = 4
): MistakeReviewSummary {
  const sorted = getSortedMistakes(mistakes);
  const surahs = new Set<number>();
  let totalMistakeHits = 0;

  for (const item of sorted) {
    surahs.add(item.surahNumber);
    totalMistakeHits += item.mistakeCount;
  }

  return {
    verseCount: sorted.length,
    surahCount: surahs.size,
    totalMistakeHits,
    previewRecords: sorted.slice(0, Math.max(0, previewLimit)),
  };
}

/**
 * Resolves only the verses recorded in the mistake bank against loaded SurahData.
 * Preserves priority ordering (most frequent mistakes first, then most recent).
 */
export function buildReviewMistakeVerses(
  mistakes: MistakeBankMap,
  surahMap: Map<number, SurahData>
): ReviewMistakeVerse[] {
  const sorted = getSortedMistakes(mistakes);
  const verses: ReviewMistakeVerse[] = [];

  for (const record of sorted) {
    const surah = surahMap.get(record.surahNumber);
    if (!surah) continue;

    const rawAyah = surah.ayahs.find(
      (a) => a.numberInSurah === record.ayahNumber
    );
    if (!rawAyah) continue;

    const cleanText = stripBasmalah(
      rawAyah.text,
      surah.number,
      rawAyah.numberInSurah
    );

    verses.push({
      key: record.key,
      surahNumber: surah.number,
      surahNameLatin: surah.nameLatin,
      surahNameArabic: surah.nameArabic,
      ayahNumber: rawAyah.numberInSurah,
      mistakeCount: record.mistakeCount,
      masteredStreak: record.masteredStreak,
      ayah: {
        ...rawAyah,
        text: cleanText,
        sourceSurahNumber: surah.number,
        sourceSurahNameLatin: surah.nameLatin,
        sourceSurahNameArabic: surah.nameArabic,
        mistakeCount: record.mistakeCount,
        masteredStreak: record.masteredStreak,
      },
    });
  }

  return verses;
}
