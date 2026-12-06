import { JUZ_CATALOG, type JuzInfo } from '../data/juzCatalog';
import type { GameMode } from '../game/mushafEngine';
import type { ProgressStore } from './progressStorage';

export type JuzAttentionStatus =
  | 'mastered'
  | 'in-progress'
  | 'needs-attention'
  | 'unstarted';

export type GlobalProgressFilter = 'all' | 'attention' | 'started';

export interface JuzProgressPoint {
  juz: number;
  shortLabel: string;
  label: string;
  summary: string;
  startSurah: number;
  endSurah: number;
  totalSurahs: number;
  completedSurahs: number;
  completionPercent: number;
  /** Visual height percentage used on the bar chart so active mistakes in 0% Juz remain clearly visible. */
  chartValue: number;
  averageStars: number;
  mistakeCount: number;
  totalMistakeHits: number;
  status: JuzAttentionStatus;
  attentionScore: number;
  attentionReason: string;
}

export interface GlobalProgressSummary {
  overallPercent: number;
  completedSurahsTotal: number;
  totalSurahsQuran: number;
  masteredJuzCount: number;
  inProgressJuzCount: number;
  needsAttentionJuzCount: number;
  unstartedJuzCount: number;
  totalActiveMistakes: number;
  hasAnyProgress: boolean;
  priorityJuzList: JuzProgressPoint[];
}

export interface GlobalJuzProgressReport {
  points: JuzProgressPoint[];
  summary: GlobalProgressSummary;
}

const ALL_MODES: GameMode[] = [
  'tebak-ayat',
  'tebak-arti',
  'tantangan-waktu',
  'tebak-murottal',
];

function getSurahBestMastery(
  progress: ProgressStore,
  surahNumber: number
): { stars: number; accuracy: number } {
  let bestStars = 0;
  let bestAccuracy = 0;

  for (const mode of ALL_MODES) {
    const rec = progress.records[`${surahNumber}:${mode}`];
    if (!rec) continue;
    if (rec.stars > bestStars) bestStars = rec.stars;
    if (rec.bestAccuracy > bestAccuracy) bestAccuracy = rec.bestAccuracy;
  }

  return { stars: bestStars, accuracy: bestAccuracy };
}

function classifyJuz(
  info: JuzInfo,
  progress: ProgressStore
): JuzProgressPoint {
  const totalSurahs = Math.max(1, info.endSurah - info.startSurah + 1);
  let completedSurahs = 0;
  let totalStars = 0;

  for (let s = info.startSurah; s <= info.endSurah; s++) {
    const { stars } = getSurahBestMastery(progress, s);
    if (stars > 0) {
      completedSurahs += 1;
      totalStars += stars;
    }
  }

  let mistakeCount = 0;
  let totalMistakeHits = 0;
  for (const entry of Object.values(progress.mistakes)) {
    if (
      entry.surahNumber >= info.startSurah &&
      entry.surahNumber <= info.endSurah
    ) {
      mistakeCount += 1;
      totalMistakeHits += Math.max(1, entry.mistakeCount);
    }
  }

  const completionPercent = Math.round((completedSurahs / totalSurahs) * 100);
  const averageStars =
    completedSurahs > 0
      ? Math.round((totalStars / completedSurahs) * 10) / 10
      : 0;

  let status: JuzAttentionStatus;
  if (mistakeCount > 0 || (completedSurahs > 0 && averageStars < 2)) {
    status = 'needs-attention';
  } else if (
    completedSurahs === totalSurahs &&
    mistakeCount === 0 &&
    averageStars >= 2.5
  ) {
    status = 'mastered';
  } else if (completedSurahs > 0) {
    status = 'in-progress';
  } else {
    status = 'unstarted';
  }

  let attentionScore = 0;
  let attentionReason = '';

  if (mistakeCount > 0) {
    attentionScore =
      100 +
      mistakeCount * 15 +
      totalMistakeHits * 3 +
      (100 - completionPercent) * 0.2;
    attentionReason = `${mistakeCount} ayat keliru perlu diulang`;
  } else if (completedSurahs > 0 && averageStars < 2) {
    attentionScore =
      75 + (2 - averageStars) * 20 + (100 - completionPercent) * 0.2;
    attentionReason = `Rata-rata ${averageStars.toFixed(1)} bintang · perlu penguatan`;
  } else if (status === 'in-progress') {
    attentionScore = 40 + (100 - completionPercent) * 0.3;
    const remaining = Math.max(0, totalSurahs - completedSurahs);
    attentionReason =
      remaining === 0
        ? `Semua surat selesai · tingkatkan ke 3 bintang`
        : `${remaining} surat tersisa untuk tuntas`;
  } else if (status === 'unstarted') {
    // Prioritize familiar starting points (Juz 30, Juz 1, Juz 29) when unstarted
    attentionScore =
      info.juz === 30 ? 25 : info.juz === 1 ? 22 : info.juz === 29 ? 20 : 10;
    attentionReason = `Belum dimulai · ${totalSurahs} surat`;
  } else {
    attentionScore = 0;
    attentionReason = `Tuntas optimal · rata-rata ${averageStars.toFixed(1)} bintang`;
  }

  // Keep every Juz bar visible & clickable in Recharts (unstarted = 4% subtle floor,
  // 0%-completed Juz with active mistakes = 10% alert bar).
  const chartValue =
    completionPercent > 0
      ? completionPercent
      : mistakeCount > 0
        ? 10
        : 4;

  return {
    juz: info.juz,
    shortLabel: `${info.juz}`,
    label: info.label,
    summary: info.summary,
    startSurah: info.startSurah,
    endSurah: info.endSurah,
    totalSurahs,
    completedSurahs,
    completionPercent,
    chartValue,
    averageStars,
    mistakeCount,
    totalMistakeHits,
    status,
    attentionScore: Math.round(attentionScore * 10) / 10,
    attentionReason,
  };
}

export function buildGlobalJuzProgress(
  progress: ProgressStore
): GlobalJuzProgressReport {
  const points = JUZ_CATALOG.map((info) => classifyJuz(info, progress));

  let completedSurahsTotal = 0;
  for (let s = 1; s <= 114; s++) {
    if (getSurahBestMastery(progress, s).stars > 0) {
      completedSurahsTotal += 1;
    }
  }

  let percentSum = 0;
  let masteredJuzCount = 0;
  let inProgressJuzCount = 0;
  let needsAttentionJuzCount = 0;
  let unstartedJuzCount = 0;

  for (const pt of points) {
    percentSum += pt.completionPercent;
    if (pt.status === 'mastered') masteredJuzCount += 1;
    else if (pt.status === 'in-progress') inProgressJuzCount += 1;
    else if (pt.status === 'needs-attention') needsAttentionJuzCount += 1;
    else unstartedJuzCount += 1;
  }

  const overallPercent = Math.round(percentSum / points.length);
  const totalActiveMistakes = Object.keys(progress.mistakes).length;
  const hasAnyProgress = completedSurahsTotal > 0 || totalActiveMistakes > 0;

  const priorityJuzList = points
    .filter((pt) => pt.status !== 'mastered')
    .sort((a, b) => {
      if (b.attentionScore !== a.attentionScore) {
        return b.attentionScore - a.attentionScore;
      }
      return a.juz - b.juz;
    })
    .slice(0, 3);

  return {
    points,
    summary: {
      overallPercent,
      completedSurahsTotal,
      totalSurahsQuran: 114,
      masteredJuzCount,
      inProgressJuzCount,
      needsAttentionJuzCount,
      unstartedJuzCount,
      totalActiveMistakes,
      hasAnyProgress,
      priorityJuzList,
    },
  };
}

export function filterJuzProgressPoints(
  points: JuzProgressPoint[],
  filter: GlobalProgressFilter
): JuzProgressPoint[] {
  if (filter === 'attention') {
    return points.filter((p) => p.status === 'needs-attention');
  }
  if (filter === 'started') {
    return points.filter(
      (p) => p.completedSurahs > 0 || p.mistakeCount > 0
    );
  }
  return points;
}

export function getStatusLabelId(status: JuzAttentionStatus): string {
  switch (status) {
    case 'mastered':
      return 'Tuntas';
    case 'in-progress':
      return 'Berjalan';
    case 'needs-attention':
      return 'Perlu Perhatian';
    case 'unstarted':
    default:
      return 'Belum Mulai';
  }
}
