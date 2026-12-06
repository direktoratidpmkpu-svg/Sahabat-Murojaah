import {
  isWordBasedMode,
  stripBasmalah,
  tokenizeAyah,
  type AyahData,
  type MushafGameState,
} from '../game/mushafEngine';
import { makeMistakeKey, type MistakeBankMap } from './mistakeBank';
import type { ProgressStore } from './progressStorage';

export type AyahHeatmapTier =
  | 'mastered'
  | 'completed'
  | 'in-progress'
  | 'needs-review'
  | 'unpracticed';

export type OverviewFilter = 'all' | 'completed' | 'needs-review' | 'unpracticed';

export interface AyahMasteryEntry {
  cleanCount: number;
  mistakeCount: number;
  lastPracticedAt: number;
}

export type AyahMasteryMap = Record<string, AyahMasteryEntry>;

export interface AyahHeatmapItem {
  key: string;
  surahNumber: number;
  surahNameLatin: string;
  ayahNumber: number;
  page: number;
  juz: number;
  arabicText: string;
  translationId: string;
  tier: AyahHeatmapTier;
  /** 0..100 mastery intensity for visual heat encoding */
  heatScore: number;
  isCurrentInSession: boolean;
  isOnActivePage: boolean;
  isCompletedInSession: boolean;
  cleanCount: number;
  activeMistakeCount: number;
  sessionWordProgress?: {
    completed: number;
    total: number;
  };
  statusLabel: string;
  detailText: string;
}

export interface SurahOverviewSummary {
  totalAyahs: number;
  masteredCount: number;
  completedCount: number;
  inProgressCount: number;
  needsReviewCount: number;
  unpracticedCount: number;
  /** Percentage of ayahs that are mastered or completed cleanly */
  coveredCount: number;
  coveragePercent: number;
  /** Mastery intensity score 0..100 across the whole Surah */
  masteryScorePercent: number;
}

export interface SurahOverviewHeatmap {
  items: AyahHeatmapItem[];
  summary: SurahOverviewSummary;
}

export function makeAyahMasteryKey(
  surahNumber: number,
  ayahNumber: number
): string {
  return `${surahNumber}:${ayahNumber}`;
}

export function normalizeAyahMasteryMap(input: unknown): AyahMasteryMap {
  const result: AyahMasteryMap = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return result;
  }

  const keyPattern = /^(\d+):(\d+)$/;
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    const match = keyPattern.exec(key);
    if (!match) continue;
    const surahNum = Number(match[1]);
    const ayahNum = Number(match[2]);
    if (surahNum < 1 || surahNum > 114 || ayahNum < 1) continue;
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;

    const raw = value as Partial<AyahMasteryEntry>;
    const cleanCount =
      typeof raw.cleanCount === 'number' && Number.isFinite(raw.cleanCount)
        ? Math.max(0, Math.floor(raw.cleanCount))
        : 0;
    const mistakeCount =
      typeof raw.mistakeCount === 'number' && Number.isFinite(raw.mistakeCount)
        ? Math.max(0, Math.floor(raw.mistakeCount))
        : 0;
    if (cleanCount === 0 && mistakeCount === 0) continue;

    const lastPracticedAt =
      typeof raw.lastPracticedAt === 'number' &&
      Number.isFinite(raw.lastPracticedAt) &&
      raw.lastPracticedAt > 0
        ? Math.floor(raw.lastPracticedAt)
        : Date.now();

    result[key] = {
      cleanCount,
      mistakeCount,
      lastPracticedAt,
    };
  }

  return result;
}

export function recordAyahMasteryEntry(
  map: AyahMasteryMap,
  surahNumber: number,
  ayahNumber: number,
  hadMistake: boolean,
  now: number = Date.now()
): AyahMasteryMap {
  const key = makeAyahMasteryKey(surahNumber, ayahNumber);
  const existing = map[key];
  return {
    ...map,
    [key]: {
      cleanCount: (existing?.cleanCount ?? 0) + (hadMistake ? 0 : 1),
      mistakeCount: (existing?.mistakeCount ?? 0) + (hadMistake ? 1 : 0),
      lastPracticedAt: now,
    },
  };
}

function getSurahHistoricalBestStars(
  progress: ProgressStore,
  surahNumber: number
): number {
  let best = 0;
  for (const mode of [
    'tebak-ayat',
    'tebak-arti',
    'tantangan-waktu',
    'tebak-murottal',
  ] as const) {
    const rec = progress.records[`${surahNumber}:${mode}`];
    if (rec && rec.stars > best) {
      best = rec.stars;
    }
  }
  return best;
}

export function getHeatmapTierLabel(tier: AyahHeatmapTier): string {
  switch (tier) {
    case 'mastered':
      return 'Hafalan Kuat';
    case 'completed':
      return 'Selesai';
    case 'in-progress':
      return 'Sedang Dilatih';
    case 'needs-review':
      return 'Perlu Penguatan';
    case 'unpracticed':
    default:
      return 'Belum Dilatih';
  }
}

export function matchesOverviewFilter(
  tier: AyahHeatmapTier,
  filter: OverviewFilter
): boolean {
  if (filter === 'all') return true;
  if (filter === 'completed') {
    return tier === 'mastered' || tier === 'completed';
  }
  if (filter === 'needs-review') {
    return tier === 'needs-review';
  }
  return tier === 'unpracticed' || tier === 'in-progress';
}

export function buildSurahOverviewHeatmap(
  game: MushafGameState,
  progress: ProgressStore,
  sessionMistakeKeys: ReadonlySet<string> = new Set()
): SurahOverviewHeatmap {
  const isReviewMistakes = game.sessionKind === 'review-mistakes';
  const wordBased = isWordBasedMode(game.mode);
  const sourceAyahs: AyahData[] = isReviewMistakes
    ? game.ayahs
    : game.surah.ayahs;

  // Map active-page ayahs from game.ayahs to their live session status
  const tokensByAyahIndex = new Map<number, typeof game.tokens>();
  for (const token of game.tokens) {
    const list = tokensByAyahIndex.get(token.ayahIndex) ?? [];
    list.push(token);
    tokensByAyahIndex.set(token.ayahIndex, list);
  }

  const sessionStateByKey = new Map<
    string,
    {
      isCurrent: boolean;
      isCompleted: boolean;
      wordProgress?: { completed: number; total: number };
    }
  >();

  game.ayahs.forEach((ayah, ayahIdx) => {
    const surahNum = ayah.sourceSurahNumber ?? game.surah.number;
    const key = isReviewMistakes
      ? `${surahNum}:${ayah.numberInSurah}:${ayahIdx}`
      : `${surahNum}:${ayah.numberInSurah}`;

    if (wordBased) {
      const ayahTokens = tokensByAyahIndex.get(ayahIdx) ?? [];
      const total = ayahTokens.length;
      const completed = ayahTokens.filter(
        (t) => t.globalIndex < game.currentTokenIndex
      ).length;
      const isCompleted =
        game.status === 'victory' || (total > 0 && completed >= total);
      const isCurrent =
        game.status === 'playing' &&
        ayahTokens.some((t) => t.globalIndex === game.currentTokenIndex);

      sessionStateByKey.set(key, {
        isCurrent,
        isCompleted,
        wordProgress: total > 0 ? { completed, total } : undefined,
      });
    } else {
      const isCompleted =
        game.status === 'victory' || ayahIdx < game.currentAyahIndex;
      const isCurrent =
        game.status === 'playing' && ayahIdx === game.currentAyahIndex;
      sessionStateByKey.set(key, {
        isCurrent,
        isCompleted,
      });
    }
  });

  const historicalSurahStars = isReviewMistakes
    ? 0
    : getSurahHistoricalBestStars(progress, game.surah.number);
  const mistakes: MistakeBankMap = progress.mistakes;
  const ayahMastery: AyahMasteryMap = progress.ayahMastery ?? {};

  let masteredCount = 0;
  let completedCount = 0;
  let inProgressCount = 0;
  let needsReviewCount = 0;
  let unpracticedCount = 0;
  let heatSum = 0;

  const items: AyahHeatmapItem[] = sourceAyahs.map((ayah, idx) => {
    const surahNum = ayah.sourceSurahNumber ?? game.surah.number;
    const surahLatin = ayah.sourceSurahNameLatin ?? game.surah.nameLatin;
    const lookupKey = isReviewMistakes
      ? `${surahNum}:${ayah.numberInSurah}:${idx}`
      : `${surahNum}:${ayah.numberInSurah}`;
    const masteryKey = makeAyahMasteryKey(surahNum, ayah.numberInSurah);
    const mistakeKey = makeMistakeKey(surahNum, ayah.numberInSurah);

    const sessionInfo = sessionStateByKey.get(lookupKey);
    const isOnActivePage = sessionInfo !== undefined;
    const isCurrentInSession = sessionInfo?.isCurrent ?? false;
    const isCompletedInSession = sessionInfo?.isCompleted ?? false;
    const sessionWordProgress = sessionInfo?.wordProgress;

    const mistakeRecord = mistakes[mistakeKey];
    const masteryRecord = ayahMastery[masteryKey];
    const hadSessionMistake = sessionMistakeKeys.has(masteryKey);

    const activeMistakeCount = mistakeRecord?.mistakeCount ?? 0;
    const cleanCount = masteryRecord?.cleanCount ?? 0;

    let tier: AyahHeatmapTier;
    let heatScore: number;
    let detailText: string;

    if (isCurrentInSession) {
      tier = 'in-progress';
      const partialRatio = sessionWordProgress
        ? sessionWordProgress.completed / Math.max(1, sessionWordProgress.total)
        : 0;
      heatScore = Math.round(45 + partialRatio * 35);
      detailText = sessionWordProgress
        ? `Progres ${sessionWordProgress.completed}/${sessionWordProgress.total} kata`
        : 'Fokus latihan saat ini';
    } else if (activeMistakeCount > 0 || hadSessionMistake) {
      tier = 'needs-review';
      heatScore = isCompletedInSession ? 35 : 20;
      detailText =
        activeMistakeCount > 0
          ? `${activeMistakeCount}x keliru · ulangi agar hafalan semakin kuat`
          : 'Terdapat kekeliruan pada sesi ini · disarankan untuk diulang';
    } else if (
      (isCompletedInSession && cleanCount >= 1) ||
      cleanCount >= 2 ||
      historicalSurahStars === 3
    ) {
      tier = 'mastered';
      heatScore = 100;
      detailText =
        cleanCount >= 2
          ? `Lancar ${cleanCount}x tanpa kesalahan`
          : isCompletedInSession
            ? 'Tuntas lancar pada sesi ini'
            : 'Riwayat surat 3 bintang · hafalan kuat';
    } else if (
      isCompletedInSession ||
      cleanCount >= 1 ||
      historicalSurahStars >= 1
    ) {
      tier = 'completed';
      heatScore = 75;
      detailText = isCompletedInSession
        ? 'Selesai pada sesi ini'
        : cleanCount >= 1
          ? 'Pernah diselesaikan 1x dengan lancar'
          : `Pernah dituntaskan (${historicalSurahStars} bintang)`;
    } else {
      tier = 'unpracticed';
      heatScore = 0;
      const wordCount = tokenizeAyah(
        stripBasmalah(ayah.text, surahNum, ayah.numberInSurah)
      ).length;
      detailText = `Belum dilatih · ${wordCount} kata`;
    }

    if (tier === 'mastered') masteredCount += 1;
    else if (tier === 'completed') completedCount += 1;
    else if (tier === 'in-progress') inProgressCount += 1;
    else if (tier === 'needs-review') needsReviewCount += 1;
    else unpracticedCount += 1;

    heatSum += heatScore;

    return {
      key: lookupKey,
      surahNumber: surahNum,
      surahNameLatin: surahLatin,
      ayahNumber: ayah.numberInSurah,
      page: ayah.page,
      juz: ayah.juz,
      arabicText: stripBasmalah(ayah.text, surahNum, ayah.numberInSurah),
      translationId: ayah.translationId,
      tier,
      heatScore,
      isCurrentInSession,
      isOnActivePage,
      isCompletedInSession,
      cleanCount,
      activeMistakeCount,
      sessionWordProgress,
      statusLabel: getHeatmapTierLabel(tier),
      detailText,
    };
  });

  const totalAyahs = items.length;
  const coveredCount = masteredCount + completedCount;
  const coveragePercent =
    totalAyahs > 0 ? Math.round((coveredCount / totalAyahs) * 100) : 0;
  const masteryScorePercent =
    totalAyahs > 0 ? Math.round(heatSum / totalAyahs) : 0;

  return {
    items,
    summary: {
      totalAyahs,
      masteredCount,
      completedCount,
      inProgressCount,
      needsReviewCount,
      unpracticedCount,
      coveredCount,
      coveragePercent,
      masteryScorePercent,
    },
  };
}
