import type { GameMode, SurahMeta } from '../game/mushafEngine';
import { getSurahBestStars, type ProgressStore } from './progressStorage';
import { searchSurahAndVerse } from './surahSearch';

export type KidsJuz30StageId = 'tahap-1' | 'tahap-2' | 'tahap-3';

export interface KidsJuz30StageDefinition {
  id: KidsJuz30StageId;
  title: string;
  shortLabel: string;
  description: string;
  /** Inclusive Surah number range (higher number = shorter/easier Juz 30 Surah) */
  startSurahNumber: number;
  endSurahNumber: number;
}

export const JUZ_30_MIN_SURAH = 78;
export const JUZ_30_MAX_SURAH = 114;
export const JUZ_30_TOTAL_SURAHS = 37;
export const JUZ_30_MAX_STARS = JUZ_30_TOTAL_SURAHS * 3;

export const KIDS_JUZ30_STAGES: readonly KidsJuz30StageDefinition[] = [
  {
    id: 'tahap-1',
    title: 'Tahap 1 · Surat Sangat Pendek',
    shortLabel: 'Tahap 1',
    description: 'An-Nas sampai Al-Fil · 10 surat sangat pendek (3–7 ayat)',
    startSurahNumber: 114,
    endSurahNumber: 105,
  },
  {
    id: 'tahap-2',
    title: 'Tahap 2 · Surat Pendek Pilihan',
    shortLabel: 'Tahap 2',
    description: 'Al-Humazah sampai Ad-Duha · 12 surat pendek (3–19 ayat)',
    startSurahNumber: 104,
    endSurahNumber: 93,
  },
  {
    id: 'tahap-3',
    title: 'Tahap 3 · Surat Juz 30 Lanjutan',
    shortLabel: 'Tahap 3',
    description: 'Al-Lail sampai An-Naba\' · 15 surat lanjutan (15–46 ayat)',
    startSurahNumber: 92,
    endSurahNumber: 78,
  },
] as const;

export interface KidsSurahProgressItem {
  surah: SurahMeta;
  stageId: KidsJuz30StageId;
  bestStars: number;
  modeStars: number;
}

export interface KidsStageSummary {
  stage: KidsJuz30StageDefinition;
  surahs: KidsSurahProgressItem[];
  completedCount: number;
  totalCount: number;
  starsEarned: number;
  maxStars: number;
  percent: number;
  nextSurah: SurahMeta | null;
}

export interface KidsJuz30Summary {
  rankTitle: string;
  rankMessage: string;
  totalStars: number;
  maxStars: number;
  completedSurahs: number;
  threeStarSurahs: number;
  totalSurahs: number;
  percent: number;
  stages: KidsStageSummary[];
  orderedSurahs: KidsSurahProgressItem[];
  nextRecommendedSurah: SurahMeta | null;
}

const KIDS_MODES_FOR_BEST_STARS: readonly GameMode[] = [
  'tebak-ayat',
  'tebak-arti',
  'tebak-murottal',
];

export function isJuz30SurahNumber(surahNumber: number): boolean {
  return (
    Number.isInteger(surahNumber) &&
    surahNumber >= JUZ_30_MIN_SURAH &&
    surahNumber <= JUZ_30_MAX_SURAH
  );
}

export function getKidsStageForSurah(surahNumber: number): KidsJuz30StageId {
  for (const stage of KIDS_JUZ30_STAGES) {
    if (
      surahNumber <= stage.startSurahNumber &&
      surahNumber >= stage.endSurahNumber
    ) {
      return stage.id;
    }
  }
  return 'tahap-3';
}

export function getKidsRankInfo(completedSurahs: number): {
  title: string;
  message: string;
} {
  if (completedSurahs >= JUZ_30_TOTAL_SURAHS) {
    return {
      title: 'Hafizh Cilik Juz 30',
      message:
        'Masya Allah! Seluruh 37 surat Juz \'Amma sudah pernah dituntaskan. Terus murojaah agar makin lancar.',
    };
  }
  if (completedSurahs >= 22) {
    return {
      title: 'Pejuang Juz 30',
      message:
        'Luar biasa! Sebagian besar surat Juz \'Amma sudah dikuasai. Tinggal sedikit lagi menuju khatam Juz 30.',
    };
  }
  if (completedSurahs >= 12) {
    return {
      title: 'Bintang Juz \'Amma',
      message:
        'Hebat! Hafalan surat pendek semakin kuat. Ayo lanjutkan ke tahap berikutnya dengan tenang.',
    };
  }
  if (completedSurahs >= 5) {
    return {
      title: 'Penghafal Cilik',
      message:
        'Bagus sekali! Lima surat atau lebih telah dituntaskan. Terus berlatih sedikit demi sedikit setiap hari.',
    };
  }
  return {
    title: 'Sahabat Baru Juz 30',
    message:
      'Mulai dari surat yang paling pendek seperti An-Nas, Al-Falaq, dan Al-Ikhlas sambil mengumpulkan bintang.',
  };
}

export function getSurahBestKidsStars(
  progress: ProgressStore,
  surahNumber: number
): number {
  let best = 0;
  for (const mode of KIDS_MODES_FOR_BEST_STARS) {
    const stars = getSurahBestStars(progress, surahNumber, mode);
    if (stars > best) best = stars;
  }
  return best;
}

export function filterKidsJuz30Surahs(
  allSurahs: readonly SurahMeta[],
  query: string
): SurahMeta[] {
  const juz30Ordered = allSurahs
    .filter((s) => isJuz30SurahNumber(s.number))
    .sort((a, b) => b.number - a.number);

  const normalized = query.trim();
  if (!normalized) return juz30Ordered;

  const { matchingSurahs } = searchSurahAndVerse(juz30Ordered, normalized);
  return [...matchingSurahs].sort((a, b) => b.number - a.number);
}

export function buildKidsJuz30Summary(
  allSurahs: readonly SurahMeta[],
  progress: ProgressStore,
  activeMode: GameMode = 'tebak-ayat'
): KidsJuz30Summary {
  const juz30Ordered = allSurahs
    .filter((s) => isJuz30SurahNumber(s.number))
    .sort((a, b) => b.number - a.number);

  const orderedSurahs: KidsSurahProgressItem[] = juz30Ordered.map((surah) => ({
    surah,
    stageId: getKidsStageForSurah(surah.number),
    bestStars: getSurahBestKidsStars(progress, surah.number),
    modeStars: getSurahBestStars(progress, surah.number, activeMode),
  }));

  const stages: KidsStageSummary[] = KIDS_JUZ30_STAGES.map((stage) => {
    const stageSurahs = orderedSurahs.filter(
      (item) => item.stageId === stage.id
    );
    const completedCount = stageSurahs.filter((s) => s.bestStars > 0).length;
    const starsEarned = stageSurahs.reduce((sum, s) => sum + s.bestStars, 0);
    const totalCount = stageSurahs.length;
    const maxStars = totalCount * 3;
    const percent =
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    const firstUncompleted = stageSurahs.find((s) => s.bestStars === 0);
    const firstImperfect = stageSurahs.find((s) => s.bestStars < 3);
    const nextSurah =
      firstUncompleted?.surah ??
      firstImperfect?.surah ??
      stageSurahs[0]?.surah ??
      null;

    return {
      stage,
      surahs: stageSurahs,
      completedCount,
      totalCount,
      starsEarned,
      maxStars,
      percent,
      nextSurah,
    };
  });

  const totalStars = orderedSurahs.reduce((sum, s) => sum + s.bestStars, 0);
  const completedSurahs = orderedSurahs.filter((s) => s.bestStars > 0).length;
  const threeStarSurahs = orderedSurahs.filter((s) => s.bestStars >= 3).length;
  const totalSurahs = orderedSurahs.length;
  const maxStars = totalSurahs * 3;
  const percent =
    totalSurahs > 0 ? Math.round((completedSurahs / totalSurahs) * 100) : 0;

  const firstUncompleted = orderedSurahs.find((s) => s.bestStars === 0);
  const firstImperfect = orderedSurahs.find((s) => s.bestStars < 3);
  const nextRecommendedSurah =
    firstUncompleted?.surah ??
    firstImperfect?.surah ??
    orderedSurahs[0]?.surah ??
    null;

  const rank = getKidsRankInfo(completedSurahs);

  return {
    rankTitle: rank.title,
    rankMessage: rank.message,
    totalStars,
    maxStars,
    completedSurahs,
    threeStarSurahs,
    totalSurahs,
    percent,
    stages,
    orderedSurahs,
    nextRecommendedSurah,
  };
}
