import bundledSurahsJson from './bundledSurahs.json';
import surahMetaJson from './surahMeta.json';
import { JUZ_CATALOG, type JuzInfo } from './juzCatalog';
import type { SurahData, SurahMeta } from '../game/mushafEngine';

const CACHE_PREFIX = 'alquran_play_surah_v1_';

export const BUNDLED_SURAHS: SurahData[] = bundledSurahsJson as SurahData[];
export const ALL_SURAH_META: SurahMeta[] = surahMetaJson as SurahMeta[];

const bundledMap = new Map<number, SurahData>(
  BUNDLED_SURAHS.map((s) => [s.number, s])
);

export function isSurahBundledOffline(surahNumber: number): boolean {
  if (bundledMap.has(surahNumber)) return true;
  try {
    return Boolean(localStorage.getItem(`${CACHE_PREFIX}${surahNumber}`));
  } catch {
    return false;
  }
}

export function getSurahListForJuz(juzInfo: JuzInfo): SurahMeta[] {
  return ALL_SURAH_META.filter(
    (s) => s.number >= juzInfo.startSurah && s.number <= juzInfo.endSurah
  );
}

export function getJuzByNumber(juzNumber: number): JuzInfo {
  return JUZ_CATALOG.find((j) => j.juz === juzNumber) ?? JUZ_CATALOG[29];
}

export function getDefaultFeaturedSurah(): SurahData {
  // Surah Al-Balad (90, hal. 594) — featured in the reference!
  return bundledMap.get(90) ?? BUNDLED_SURAHS[0];
}

export function getBundledSurahSync(surahNumber: number): SurahData | null {
  const bundled = bundledMap.get(surahNumber);
  if (bundled) return bundled;
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${surahNumber}`);
    if (raw) return JSON.parse(raw) as SurahData;
  } catch {
    // Ignore storage read failure
  }
  return null;
}

export async function loadSurahData(surahNumber: number): Promise<SurahData> {
  const local = getBundledSurahSync(surahNumber);
  if (local) return local;

  const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-simple,id.indonesian`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      'Tidak dapat memuat surat ini saat offline. Pilih surat Juz 30, Al-Fatihah, atau Al-Mulk yang sudah tersedia offline.'
    );
  }
  const json = await res.json();
  if (!json?.data || json.data.length < 2) {
    throw new Error('Data surat tidak valid dari server.');
  }

  const [ar, id] = json.data;
  const surah: SurahData = {
    number: ar.number,
    nameArabic: ar.name,
    nameLatin: ar.englishName,
    meaningId: ar.englishNameTranslation,
    revelationType: ar.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyah',
    juz: ar.ayahs[0]?.juz ?? 1,
    startPage: ar.ayahs[0]?.page ?? 1,
    endPage: ar.ayahs[ar.ayahs.length - 1]?.page ?? 1,
    ayahs: ar.ayahs.map(
      (
        a: { numberInSurah: number; text: string; page: number; juz: number },
        idx: number
      ) => ({
        numberInSurah: a.numberInSurah,
        text: a.text,
        translationId: id.ayahs[idx]?.text ?? '',
        page: a.page,
        juz: a.juz,
      })
    ),
  };

  try {
    localStorage.setItem(`${CACHE_PREFIX}${surahNumber}`, JSON.stringify(surah));
  } catch {
    // Ignore quota errors
  }

  return surah;
}
