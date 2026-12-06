import { ALL_SURAH_META } from '../data/surahRepository';
import type { SurahMeta } from '../game/mushafEngine';
import { getLocalDateKey } from './dailyStreak';
import type { MistakeBankMap } from './mistakeBank';
import type { SurahCompletionRecord } from './progressStorage';

export interface SurahSrsRecord {
  surahNumber: number;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lastReviewedDate: string;
  nextReviewDate: string;
  lastAccuracy: number;
  lastStars: 1 | 2 | 3;
}

export type SurahSrsMap = Record<string, SurahSrsRecord>;

export type SrsDueStatus = 'overdue' | 'due-today' | 'upcoming';

export interface SrsQueueItem {
  surah: SurahMeta;
  record: SurahSrsRecord;
  status: SrsDueStatus;
  daysUntilDue: number;
  mistakeCount: number;
  reasonLabel: string;
  dueLabel: string;
  retentionPercent: number;
}

export interface SpacedRepetitionSummary {
  dueItems: SrsQueueItem[];
  upcomingItems: SrsQueueItem[];
  overdueCount: number;
  dueTodayCount: number;
  totalTrackedCount: number;
  topRecommendation: SrsQueueItem | null;
  suggestedNewSurah: SurahMeta | null;
}

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MIN_EASE_FACTOR = 1.3;
const MAX_EASE_FACTOR = 3.0;
const DEFAULT_EASE_FACTOR = 2.5;
const MAX_INTERVAL_DAYS = 60;

// Starter offline-ready Surahs recommended when a learner has no overdue reviews
const STARTER_SURAH_ORDER = [90, 1, 112, 113, 114, 108, 103, 97, 93, 94, 67];

function parseDateKeyUtc(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const baseMs = parseDateKeyUtc(dateKey);
  const next = new Date(baseMs + Math.round(days) * 86_400_000);
  const y = next.getUTCFullYear();
  const m = String(next.getUTCMonth() + 1).padStart(2, '0');
  const d = String(next.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDateKeysDays(fromKey: string, toKey: string): number {
  const diffMs = parseDateKeyUtc(toKey) - parseDateKeyUtc(fromKey);
  return Math.round(diffMs / 86_400_000);
}

/**
 * Maps session stars (1..3) and accuracy (0..100) to SM-2 quality score (1..5).
 */
export function computeSrsQuality(stars: 1 | 2 | 3, accuracy: number): number {
  const acc = Math.max(0, Math.min(100, Math.round(accuracy)));
  if (stars === 3 && acc >= 95) return 5;
  if (stars === 3 || acc >= 85) return 4;
  if (stars === 2 || acc >= 70) return 3;
  if (acc >= 50) return 2;
  return 1;
}

/**
 * Computes the next SM-2 spaced repetition state for a Surah after a completed session.
 */
export function recordSrsReview(
  existing: SurahSrsRecord | undefined,
  input: {
    surahNumber: number;
    stars: 1 | 2 | 3;
    accuracy: number;
    todayKey?: string;
  }
): SurahSrsRecord {
  const today =
    input.todayKey && DATE_KEY_PATTERN.test(input.todayKey)
      ? input.todayKey
      : getLocalDateKey();
  const quality = computeSrsQuality(input.stars, input.accuracy);
  const prevEase = existing ? existing.easeFactor : DEFAULT_EASE_FACTOR;
  const prevInterval = existing ? existing.intervalDays : 0;
  const prevReps = existing ? existing.repetitions : 0;

  let nextReps: number;
  let nextInterval: number;

  if (quality < 3) {
    // Struggled on this Surah: reset repetition streak and schedule tomorrow
    nextReps = 0;
    nextInterval = 1;
  } else {
    nextReps = prevReps + 1;
    if (nextReps === 1) {
      nextInterval = quality === 5 ? 2 : 1;
    } else if (nextReps === 2) {
      nextInterval = quality === 5 ? 5 : 3;
    } else {
      const base = Math.max(3, prevInterval);
      const scale = quality === 5 ? prevEase * 1.15 : prevEase;
      nextInterval = Math.min(
        MAX_INTERVAL_DAYS,
        Math.max(base + 1, Math.round(base * scale))
      );
    }
  }

  // Standard SM-2 ease adjustment
  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  const nextEase = Number(
    Math.min(
      MAX_EASE_FACTOR,
      Math.max(MIN_EASE_FACTOR, prevEase + delta)
    ).toFixed(2)
  );

  return {
    surahNumber: input.surahNumber,
    easeFactor: nextEase,
    intervalDays: nextInterval,
    repetitions: nextReps,
    lastReviewedDate: today,
    nextReviewDate: addDaysToDateKey(today, nextInterval),
    lastAccuracy: Math.max(0, Math.min(100, Math.round(input.accuracy))),
    lastStars: input.stars,
  };
}

export function normalizeSrsMap(input: unknown): SurahSrsMap {
  const result: SurahSrsMap = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return result;
  }

  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    const surahNumber = Number(key);
    if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
      continue;
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const raw = value as Partial<SurahSrsRecord>;
    if (
      typeof raw.lastReviewedDate !== 'string' ||
      !DATE_KEY_PATTERN.test(raw.lastReviewedDate) ||
      typeof raw.nextReviewDate !== 'string' ||
      !DATE_KEY_PATTERN.test(raw.nextReviewDate)
    ) {
      continue;
    }

    const easeFactor =
      typeof raw.easeFactor === 'number' && Number.isFinite(raw.easeFactor)
        ? Number(
            Math.min(
              MAX_EASE_FACTOR,
              Math.max(MIN_EASE_FACTOR, raw.easeFactor)
            ).toFixed(2)
          )
        : DEFAULT_EASE_FACTOR;

    const intervalDays =
      typeof raw.intervalDays === 'number' && Number.isFinite(raw.intervalDays)
        ? Math.min(MAX_INTERVAL_DAYS, Math.max(1, Math.round(raw.intervalDays)))
        : 1;

    const repetitions =
      typeof raw.repetitions === 'number' && Number.isFinite(raw.repetitions)
        ? Math.max(0, Math.floor(raw.repetitions))
        : 0;

    const lastAccuracy =
      typeof raw.lastAccuracy === 'number' && Number.isFinite(raw.lastAccuracy)
        ? Math.min(100, Math.max(0, Math.round(raw.lastAccuracy)))
        : 80;

    const lastStars =
      typeof raw.lastStars === 'number' && Number.isFinite(raw.lastStars)
        ? (Math.min(3, Math.max(1, Math.round(raw.lastStars))) as 1 | 2 | 3)
        : 2;

    result[String(surahNumber)] = {
      surahNumber,
      easeFactor,
      intervalDays,
      repetitions,
      lastReviewedDate: raw.lastReviewedDate,
      nextReviewDate: raw.nextReviewDate,
      lastAccuracy,
      lastStars,
    };
  }

  return result;
}

/**
 * Merges persisted SRS records with deterministic backfill derived from
 * existing SurahCompletionRecords so existing learners immediately have a schedule.
 */
export function buildEffectiveSrsMap(
  persistedSrs: SurahSrsMap | undefined,
  records: Record<string, SurahCompletionRecord>
): SurahSrsMap {
  const effective: SurahSrsMap = { ...(persistedSrs ?? {}) };

  // Group best/most-recent completion record per Surah for backfill
  const latestBySurah = new Map<number, SurahCompletionRecord>();
  for (const [key, rec] of Object.entries(records)) {
    const surahNumber = Number(key.split(':')[0]);
    if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
      continue;
    }
    const prev = latestBySurah.get(surahNumber);
    if (!prev || rec.completedAt > prev.completedAt) {
      latestBySurah.set(surahNumber, rec);
    }
  }

  for (const [surahNumber, rec] of latestBySurah.entries()) {
    const key = String(surahNumber);
    if (effective[key]) continue;
    const reviewedDate = getLocalDateKey(new Date(rec.completedAt));
    effective[key] = recordSrsReview(undefined, {
      surahNumber,
      stars: rec.stars,
      accuracy: rec.bestAccuracy,
      todayKey: reviewedDate,
    });
  }

  return effective;
}

function countMistakesBySurah(mistakes: MistakeBankMap): Map<number, number> {
  const counts = new Map<number, number>();
  for (const entry of Object.values(mistakes)) {
    counts.set(
      entry.surahNumber,
      (counts.get(entry.surahNumber) ?? 0) + Math.max(1, entry.mistakeCount)
    );
  }
  return counts;
}

function estimateRetentionPercent(
  record: SurahSrsRecord,
  daysUntilDue: number,
  mistakeCount: number
): number {
  const elapsed = Math.max(0, record.intervalDays - daysUntilDue);
  const ratio = elapsed / Math.max(1, record.intervalDays);
  // Smooth exponential memory decay curve calibrated around ~80% at due date
  const baseDecay = Math.exp(-0.22 * ratio);
  const mistakePenalty = Math.min(0.18, mistakeCount * 0.04);
  const accuracyBonus = ((record.lastAccuracy - 75) / 100) * 0.1;
  return Math.max(
    25,
    Math.min(99, Math.round((baseDecay - mistakePenalty + accuracyBonus) * 100))
  );
}

function formatDueLabel(daysUntilDue: number): string {
  if (daysUntilDue < 0) {
    const overdueDays = Math.abs(daysUntilDue);
    return overdueDays === 1
      ? 'Terlambat 1 hari'
      : `Terlambat ${overdueDays} hari`;
  }
  if (daysUntilDue === 0) return 'Jadwal hari ini';
  if (daysUntilDue === 1) return 'Besok';
  return `${daysUntilDue} hari lagi`;
}

function formatReasonLabel(
  status: SrsDueStatus,
  daysUntilDue: number,
  record: SurahSrsRecord,
  mistakeCount: number
): string {
  if (mistakeCount > 0 && status !== 'upcoming') {
    return `Ada ${mistakeCount} catatan rawan · akurasi ${record.lastAccuracy}%`;
  }
  if (status === 'overdue') {
    return `Interval ${record.intervalDays} hari · akurasi ${record.lastAccuracy}%`;
  }
  if (status === 'due-today') {
    return `Interval ${record.intervalDays} hari · akurasi ${record.lastAccuracy}%`;
  }
  return `Terjaga · ulang lagi dalam ${daysUntilDue} hari`;
}

export function getSpacedRepetitionSummary(
  input: {
    srsSchedule?: SurahSrsMap;
    records: Record<string, SurahCompletionRecord>;
    mistakes: MistakeBankMap;
  },
  todayKey: string = getLocalDateKey(),
  catalog: SurahMeta[] = ALL_SURAH_META
): SpacedRepetitionSummary {
  const effectiveMap = buildEffectiveSrsMap(input.srsSchedule, input.records);
  const mistakeCounts = countMistakesBySurah(input.mistakes);
  const surahByNum = new Map<number, SurahMeta>(
    catalog.map((s) => [s.number, s])
  );

  const dueItems: SrsQueueItem[] = [];
  const upcomingItems: SrsQueueItem[] = [];

  for (const record of Object.values(effectiveMap)) {
    const surah = surahByNum.get(record.surahNumber);
    if (!surah) continue;

    const daysUntilDue = diffDateKeysDays(todayKey, record.nextReviewDate);
    const status: SrsDueStatus =
      daysUntilDue < 0
        ? 'overdue'
        : daysUntilDue === 0
          ? 'due-today'
          : 'upcoming';
    const mistakeCount = mistakeCounts.get(record.surahNumber) ?? 0;

    const item: SrsQueueItem = {
      surah,
      record,
      status,
      daysUntilDue,
      mistakeCount,
      dueLabel: formatDueLabel(daysUntilDue),
      reasonLabel: formatReasonLabel(status, daysUntilDue, record, mistakeCount),
      retentionPercent: estimateRetentionPercent(
        record,
        daysUntilDue,
        mistakeCount
      ),
    };

    if (status === 'upcoming') {
      upcomingItems.push(item);
    } else {
      dueItems.push(item);
    }
  }

  // Sort due items: most overdue first, then most mistakes, then lowest accuracy
  dueItems.sort((a, b) => {
    if (a.daysUntilDue !== b.daysUntilDue) {
      return a.daysUntilDue - b.daysUntilDue;
    }
    if (a.mistakeCount !== b.mistakeCount) {
      return b.mistakeCount - a.mistakeCount;
    }
    if (a.record.lastAccuracy !== b.record.lastAccuracy) {
      return a.record.lastAccuracy - b.record.lastAccuracy;
    }
    return a.surah.number - b.surah.number;
  });

  // Sort upcoming items: soonest review date first
  upcomingItems.sort((a, b) => {
    if (a.daysUntilDue !== b.daysUntilDue) {
      return a.daysUntilDue - b.daysUntilDue;
    }
    return a.surah.number - b.surah.number;
  });

  // Pick a fresh starter Surah if user has no tracked Surahs or all are up to date
  let suggestedNewSurah: SurahMeta | null = null;
  for (const num of STARTER_SURAH_ORDER) {
    if (!effectiveMap[String(num)]) {
      const candidate = surahByNum.get(num);
      if (candidate) {
        suggestedNewSurah = candidate;
        break;
      }
    }
  }
  if (!suggestedNewSurah) {
    suggestedNewSurah =
      catalog.find((s) => !effectiveMap[String(s.number)]) ??
      surahByNum.get(90) ??
      catalog[0] ??
      null;
  }

  const overdueCount = dueItems.filter((i) => i.status === 'overdue').length;
  const dueTodayCount = dueItems.filter((i) => i.status === 'due-today').length;

  return {
    dueItems,
    upcomingItems,
    overdueCount,
    dueTodayCount,
    totalTrackedCount: dueItems.length + upcomingItems.length,
    topRecommendation: dueItems[0] ?? null,
    suggestedNewSurah,
  };
}
