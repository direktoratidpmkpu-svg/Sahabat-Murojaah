import type { SurahMeta } from '../game/mushafEngine';

export interface VerseJumpTarget {
  surah: SurahMeta;
  ayahNumber: number;
}

export interface SurahSearchResult {
  query: string;
  verseJump: VerseJumpTarget | null;
  validationError: string | null;
  matchingSurahs: SurahMeta[];
}

/**
 * Normalizes Latin Surah names so common Indonesian/English spellings
 * (e.g. "Al-Fatihah", "Al-Baqarah", "Al-Ikhlas", "Yasin", "Al Balad")
 * match standard transliterations ("Al-Faatiha", "Al-Baqara", "Al-Ikhlaas", "Yaseen").
 */
export function normalizeSurahName(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .replace(/^qs/, '')
    .replace(/^surah/, '')
    .replace(/^surat/, '')
    .replace(/aa+/g, 'a')
    .replace(/ee+/g, 'i')
    .replace(/ii+/g, 'i')
    .replace(/oo+/g, 'u')
    .replace(/uu+/g, 'u')
    .replace(/sh/g, 's')
    .replace(/sy/g, 's')
    .replace(/dh/g, 'd')
    .replace(/th/g, 't')
    .replace(/ah$/g, 'a');
}

function stripArabicDiacritics(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/^سورة\s*/, '')
    .trim();
}

function scoreSurahMatch(surah: SurahMeta, rawQuery: string): number {
  const qLower = rawQuery.trim().toLowerCase();
  if (!qLower) return 0;

  if (String(surah.number) === qLower) return 100;

  const latinLower = surah.nameLatin.toLowerCase();
  if (latinLower === qLower) return 95;
  if (latinLower.startsWith(qLower)) return 80;
  if (latinLower.includes(qLower)) return 65;

  const qNorm = normalizeSurahName(rawQuery);
  const sNorm = normalizeSurahName(surah.nameLatin);
  const sNormNoAl = sNorm.replace(/^(al|an|ar|as|at|az|ad)/, '');
  const qNormNoAl = qNorm.replace(/^(al|an|ar|as|at|az|ad)/, '');

  if (qNorm.length >= 2) {
    if (sNorm === qNorm) return 92;
    if (qNormNoAl.length >= 2 && sNormNoAl === qNormNoAl) return 88;
    if (sNorm.startsWith(qNorm)) return 75;
    if (qNormNoAl.length >= 2 && sNormNoAl.startsWith(qNormNoAl)) return 72;
    if (sNorm.includes(qNorm)) return 55;
    if (qNormNoAl.length >= 3 && sNormNoAl.includes(qNormNoAl)) return 50;
  }

  // Arabic script match
  const qArabic = stripArabicDiacritics(rawQuery);
  if (qArabic.length >= 2 && /[\u0600-\u06FF]/.test(qArabic)) {
    const sArabic = stripArabicDiacritics(surah.nameArabic);
    if (sArabic === qArabic) return 95;
    if (sArabic.includes(qArabic)) return 75;
  }

  return 0;
}

function findMatchingSurahs(
  allSurahs: SurahMeta[],
  surahQuery: string
): SurahMeta[] {
  return allSurahs
    .map((surah) => ({ surah, score: scoreSurahMatch(surah, surahQuery) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.surah.number - b.surah.number)
    .map((item) => item.surah);
}

function validateAyahForSurah(
  surah: SurahMeta,
  ayahNumber: number
): { verseJump: VerseJumpTarget | null; validationError: string | null } {
  if (ayahNumber < 1 || ayahNumber > surah.numberOfAyahs) {
    return {
      verseJump: null,
      validationError: `Surah ${surah.nameLatin} hanya memiliki ${surah.numberOfAyahs} ayat (1–${surah.numberOfAyahs}).`,
    };
  }
  return {
    verseJump: { surah, ayahNumber },
    validationError: null,
  };
}

/**
 * Parses a user search query supporting:
 * - Numeric Surah:Verse (e.g. "90:10", "2:255", "67 15")
 * - Named Surah + Verse (e.g. "Al-Balad 10", "Al-Mulk:15", "Al-Baqarah ayat 255")
 * - Pure Surah number or name (Latin or Arabic)
 */
export function searchSurahAndVerse(
  allSurahs: SurahMeta[],
  rawQuery: string
): SurahSearchResult {
  const query = rawQuery.trim();
  if (!query) {
    return {
      query: '',
      verseJump: null,
      validationError: null,
      matchingSurahs: [],
    };
  }

  // Pattern 1: Pure numeric Surah + Verse (e.g. "90:10", "90 : 10", "90 10", "90 ayat 10")
  const numericPairMatch = /^(\d{1,3})\s*(?::|ayat\s+|\s+)\s*(\d{1,3})$/i.exec(
    query
  );
  if (numericPairMatch) {
    const surahNum = Number(numericPairMatch[1]);
    const ayahNum = Number(numericPairMatch[2]);
    if (surahNum < 1 || surahNum > 114) {
      return {
        query,
        verseJump: null,
        validationError: 'Nomor surat harus antara 1 sampai 114.',
        matchingSurahs: [],
      };
    }
    const surah = allSurahs.find((s) => s.number === surahNum);
    if (!surah) {
      return {
        query,
        verseJump: null,
        validationError: 'Surat tidak ditemukan.',
        matchingSurahs: [],
      };
    }
    const checked = validateAyahForSurah(surah, ayahNum);
    return {
      query,
      verseJump: checked.verseJump,
      validationError: checked.validationError,
      matchingSurahs: [surah],
    };
  }

  // Pattern 2: Pure numeric Surah only (e.g. "90", "0", "120")
  if (/^\d{1,3}$/.test(query)) {
    const surahNum = Number(query);
    if (surahNum < 1 || surahNum > 114) {
      return {
        query,
        verseJump: null,
        validationError: 'Nomor surat harus antara 1 sampai 114.',
        matchingSurahs: [],
      };
    }
    const surah = allSurahs.find((s) => s.number === surahNum);
    return {
      query,
      verseJump: null,
      validationError: null,
      matchingSurahs: surah ? [surah] : [],
    };
  }

  // Pattern 3: Surah Name + Verse (e.g. "Al-Balad 10", "Al-Mulk:15", "Al-Baqarah ayat 255")
  const namedPairMatch =
    /^(.+?)(?:\s*:\s*|\s+ayat\s+|\s+)(\d{1,3})$/i.exec(query);
  if (namedPairMatch) {
    const namePart = namedPairMatch[1].trim();
    const ayahNum = Number(namedPairMatch[2]);
    const matches = findMatchingSurahs(allSurahs, namePart);
    if (matches.length > 0) {
      const topSurah = matches[0];
      const checked = validateAyahForSurah(topSurah, ayahNum);
      return {
        query,
        verseJump: checked.verseJump,
        validationError: checked.validationError,
        matchingSurahs: matches,
      };
    }
  }

  // Pattern 4: Surah name search (Latin or Arabic)
  const matches = findMatchingSurahs(allSurahs, query);
  return {
    query,
    verseJump: null,
    validationError: null,
    matchingSurahs: matches,
  };
}
