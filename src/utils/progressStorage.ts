import type { GameMode } from '../game/mushafEngine';
import { syncUnlockedAchievements } from './achievements';
import {
  recordDailyCompletion,
  type DailyStreakState,
} from './dailyStreak';
import {
  DEFAULT_DAILY_ACTIVITY,
  DEFAULT_DAILY_TARGET,
  normalizeDailyActivityState,
  normalizeDailyTargetConfig,
  recordDailyActivity,
  type DailyActivityState,
  type DailyTargetConfig,
} from './dailyTarget';
import {
  normalizeDailyHistoryMap,
  recordDailyHistoryEntry,
  type DailyHistoryMap,
} from './weeklyHistory';
import {
  normalizeMistakeBank,
  recordCleanAyahCompletion,
  recordMistakeEntry,
  removeMistakeEntry,
  type MistakeBankMap,
} from './mistakeBank';
import {
  normalizeReadingBookmark,
  type ReadingBookmark,
} from './readingBookmark';
import {
  DEFAULT_STUDY_PLAN_PREFS,
  normalizeStudyPlanPreferences,
  type StudyPlanPreferences,
} from './weeklyStudyPlan';
import {
  normalizeAyahMasteryMap,
  recordAyahMasteryEntry,
  type AyahMasteryMap,
} from './mushafOverview';
import {
  normalizeSrsMap,
  recordSrsReview,
  type SurahSrsMap,
} from './spacedRepetition';

const STORAGE_KEY = 'alquran_play_progress_v1';

export interface SurahCompletionRecord {
  stars: 1 | 2 | 3;
  bestScore: number;
  bestAccuracy: number;
  bestTimeSeconds?: number;
  completedAt: number;
}

export interface ProgressStore extends DailyStreakState {
  records: Record<string, SurahCompletionRecord>;
  totalSessionsCompleted: number;
  totalVersesCompleted: number;
  dailyTarget: DailyTargetConfig;
  dailyActivity: DailyActivityState;
  dailyHistory: DailyHistoryMap;
  unlockedAchievements: Record<string, number>;
  mistakes: MistakeBankMap;
  ayahMastery: AyahMasteryMap;
  lastReadBookmark: ReadingBookmark | null;
  studyPlanPrefs: StudyPlanPreferences;
  srsSchedule: SurahSrsMap;
}

function makeKey(surahNumber: number, mode: GameMode): string {
  return `${surahNumber}:${mode}`;
}

function createEmptyProgress(): ProgressStore {
  return {
    records: {},
    totalSessionsCompleted: 0,
    totalVersesCompleted: 0,
    dailyStreak: 0,
    longestDailyStreak: 0,
    lastCompletedDate: null,
    dailyTarget: { ...DEFAULT_DAILY_TARGET },
    dailyActivity: { ...DEFAULT_DAILY_ACTIVITY },
    dailyHistory: {},
    unlockedAchievements: {},
    mistakes: {},
    ayahMastery: {},
    lastReadBookmark: null,
    studyPlanPrefs: { ...DEFAULT_STUDY_PLAN_PREFS },
    srsSchedule: {},
  };
}

function persistProgress(store: ProgressStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage write errors
  }
}

function sumHistoryVerses(history: DailyHistoryMap): number {
  let total = 0;
  for (const entry of Object.values(history)) {
    total += Math.max(0, Math.floor(entry.verses || 0));
  }
  return total;
}

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const RECORD_KEY_PATTERN =
  /^(\d+):(tebak-ayat|tebak-arti|tantangan-waktu|tebak-murottal)$/;

function normalizeRecords(
  input: unknown
): Record<string, SurahCompletionRecord> {
  const result: Record<string, SurahCompletionRecord> = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return result;
  }
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    const match = RECORD_KEY_PATTERN.exec(key);
    if (!match) continue;
    const surahNumber = Number(match[1]);
    if (surahNumber < 1 || surahNumber > 114) continue;
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const raw = value as Partial<SurahCompletionRecord>;
    const rawStars =
      typeof raw.stars === 'number' && Number.isFinite(raw.stars)
        ? Math.min(3, Math.max(1, Math.round(raw.stars)))
        : 1;
    const bestScore =
      typeof raw.bestScore === 'number' && Number.isFinite(raw.bestScore)
        ? Math.max(0, Math.round(raw.bestScore))
        : 0;
    const bestAccuracy =
      typeof raw.bestAccuracy === 'number' && Number.isFinite(raw.bestAccuracy)
        ? Math.min(100, Math.max(0, Math.round(raw.bestAccuracy)))
        : 0;
    const completedAt =
      typeof raw.completedAt === 'number' &&
      Number.isFinite(raw.completedAt) &&
      raw.completedAt > 0
        ? Math.floor(raw.completedAt)
        : Date.now();
    const bestTimeSeconds =
      typeof raw.bestTimeSeconds === 'number' &&
      Number.isFinite(raw.bestTimeSeconds) &&
      raw.bestTimeSeconds > 0
        ? Math.round(raw.bestTimeSeconds)
        : undefined;

    result[key] = {
      stars: rawStars as 1 | 2 | 3,
      bestScore,
      bestAccuracy,
      ...(bestTimeSeconds !== undefined ? { bestTimeSeconds } : {}),
      completedAt,
    };
  }
  return result;
}

function normalizeUnlockedAchievements(input: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    for (const [id, ts] of Object.entries(input as Record<string, unknown>)) {
      if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
        result[id] = ts;
      }
    }
  }
  return result;
}

export function normalizeProgressStore(input: unknown): ProgressStore {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return createEmptyProgress();
  }
  const parsed = input as Partial<ProgressStore>;
  const dailyActivity = normalizeDailyActivityState(parsed.dailyActivity);
  const dailyHistory = normalizeDailyHistoryMap(
    parsed.dailyHistory,
    dailyActivity
  );
  const historyVerses = sumHistoryVerses(dailyHistory);
  const totalVersesCompleted =
    typeof parsed.totalVersesCompleted === 'number' &&
    Number.isFinite(parsed.totalVersesCompleted)
      ? Math.max(Math.max(0, Math.floor(parsed.totalVersesCompleted)), historyVerses)
      : historyVerses;

  const dailyStreak =
    typeof parsed.dailyStreak === 'number' && Number.isFinite(parsed.dailyStreak)
      ? Math.max(0, Math.floor(parsed.dailyStreak))
      : 0;
  const longestDailyStreak =
    typeof parsed.longestDailyStreak === 'number' &&
    Number.isFinite(parsed.longestDailyStreak)
      ? Math.max(dailyStreak, Math.floor(parsed.longestDailyStreak))
      : dailyStreak;

  const lastCompletedDate =
    typeof parsed.lastCompletedDate === 'string' &&
    DATE_KEY_PATTERN.test(parsed.lastCompletedDate)
      ? parsed.lastCompletedDate
      : null;

  const records = normalizeRecords(parsed.records);
  const recordCount = Object.keys(records).length;
  const totalSessionsCompleted =
    typeof parsed.totalSessionsCompleted === 'number' &&
    Number.isFinite(parsed.totalSessionsCompleted)
      ? Math.max(recordCount, Math.floor(parsed.totalSessionsCompleted))
      : recordCount;

  const store: ProgressStore = {
    records,
    totalSessionsCompleted,
    totalVersesCompleted,
    dailyStreak,
    longestDailyStreak,
    lastCompletedDate,
    dailyTarget: normalizeDailyTargetConfig(parsed.dailyTarget),
    dailyActivity,
    dailyHistory,
    unlockedAchievements: normalizeUnlockedAchievements(
      parsed.unlockedAchievements
    ),
    mistakes: normalizeMistakeBank(parsed.mistakes),
    ayahMastery: normalizeAyahMasteryMap(parsed.ayahMastery),
    lastReadBookmark: normalizeReadingBookmark(parsed.lastReadBookmark),
    studyPlanPrefs: normalizeStudyPlanPreferences(parsed.studyPlanPrefs),
    srsSchedule: normalizeSrsMap(parsed.srsSchedule),
  };

  store.unlockedAchievements = syncUnlockedAchievements(store);
  return store;
}

export function loadProgress(): ProgressStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createEmptyProgress();
    }
    return normalizeProgressStore(JSON.parse(raw));
  } catch {
    return createEmptyProgress();
  }
}

export function replaceProgressStore(next: ProgressStore): ProgressStore {
  const normalized = normalizeProgressStore(next);
  persistProgress(normalized);
  return normalized;
}

export function saveDailyTargetConfig(
  config: DailyTargetConfig
): ProgressStore {
  const current = loadProgress();
  current.dailyTarget = normalizeDailyTargetConfig(config);
  persistProgress(current);
  return current;
}

export function saveDailyActivity(
  delta: { verses?: number; seconds?: number },
  todayKey?: string
): ProgressStore {
  const current = loadProgress();
  current.dailyActivity = recordDailyActivity(
    current.dailyActivity,
    delta,
    todayKey
  );
  current.dailyHistory = recordDailyHistoryEntry(
    current.dailyHistory,
    delta,
    todayKey
  );
  if (
    typeof delta.verses === 'number' &&
    Number.isFinite(delta.verses) &&
    delta.verses > 0
  ) {
    current.totalVersesCompleted += Math.floor(delta.verses);
  }
  current.unlockedAchievements = syncUnlockedAchievements(current);
  persistProgress(current);
  return current;
}

export function saveMistakeAyah(input: {
  surahNumber: number;
  surahNameLatin: string;
  ayahNumber: number;
  arabicText: string;
}): ProgressStore {
  const current = loadProgress();
  current.mistakes = recordMistakeEntry(current.mistakes, input);
  persistProgress(current);
  return current;
}

export function saveAyahMasteryOutcome(
  surahNumber: number,
  ayahNumber: number,
  hadMistake: boolean
): ProgressStore {
  const current = loadProgress();
  current.ayahMastery = recordAyahMasteryEntry(
    current.ayahMastery,
    surahNumber,
    ayahNumber,
    hadMistake
  );
  persistProgress(current);
  return current;
}

export function saveCleanAyahMastery(
  surahNumber: number,
  ayahNumber: number
): ProgressStore {
  const current = loadProgress();
  const next = recordCleanAyahCompletion(
    current.mistakes,
    surahNumber,
    ayahNumber
  );
  if (next !== current.mistakes) {
    current.mistakes = next;
    persistProgress(current);
  }
  return current;
}

export function dismissMistakeAyah(
  surahNumber: number,
  ayahNumber: number
): ProgressStore {
  const current = loadProgress();
  current.mistakes = removeMistakeEntry(
    current.mistakes,
    surahNumber,
    ayahNumber
  );
  persistProgress(current);
  return current;
}

export function saveReadingBookmark(
  bookmark: ReadingBookmark
): ProgressStore {
  const current = loadProgress();
  current.lastReadBookmark = normalizeReadingBookmark(bookmark);
  persistProgress(current);
  return current;
}

export function clearReadingBookmark(): ProgressStore {
  const current = loadProgress();
  current.lastReadBookmark = null;
  persistProgress(current);
  return current;
}

export function saveStudyPlanPreferences(
  prefs: StudyPlanPreferences
): ProgressStore {
  const current = loadProgress();
  current.studyPlanPrefs = normalizeStudyPlanPreferences(prefs);
  persistProgress(current);
  return current;
}

export function saveSurahCompletion(
  surahNumber: number,
  mode: GameMode,
  stars: 1 | 2 | 3,
  score: number,
  accuracy: number,
  todayKey?: string,
  elapsedSeconds?: number
): ProgressStore {
  const current = loadProgress();
  const key = makeKey(surahNumber, mode);
  const existing = current.records[key];

  const validElapsed =
    typeof elapsedSeconds === 'number' &&
    Number.isFinite(elapsedSeconds) &&
    elapsedSeconds > 0
      ? Math.round(elapsedSeconds)
      : undefined;

  const bestTimeSeconds =
    validElapsed !== undefined
      ? existing?.bestTimeSeconds !== undefined
        ? Math.min(existing.bestTimeSeconds, validElapsed)
        : validElapsed
      : existing?.bestTimeSeconds;

  current.records[key] = {
    stars: existing ? (Math.max(existing.stars, stars) as 1 | 2 | 3) : stars,
    bestScore: existing ? Math.max(existing.bestScore, score) : score,
    bestAccuracy: existing ? Math.max(existing.bestAccuracy, accuracy) : accuracy,
    ...(bestTimeSeconds !== undefined ? { bestTimeSeconds } : {}),
    completedAt: Date.now(),
  };
  current.totalSessionsCompleted += 1;

  const updatedStreak = recordDailyCompletion(current, todayKey);
  current.dailyStreak = updatedStreak.dailyStreak;
  current.longestDailyStreak = updatedStreak.longestDailyStreak;
  current.lastCompletedDate = updatedStreak.lastCompletedDate;

  const srsKey = String(surahNumber);
  current.srsSchedule = {
    ...current.srsSchedule,
    [srsKey]: recordSrsReview(current.srsSchedule[srsKey], {
      surahNumber,
      stars,
      accuracy,
      todayKey,
    }),
  };

  current.unlockedAchievements = syncUnlockedAchievements(current);

  persistProgress(current);

  return current;
}

export function saveReviewMistakesCompletion(todayKey?: string): ProgressStore {
  const current = loadProgress();
  current.totalSessionsCompleted += 1;

  const updatedStreak = recordDailyCompletion(current, todayKey);
  current.dailyStreak = updatedStreak.dailyStreak;
  current.longestDailyStreak = updatedStreak.longestDailyStreak;
  current.lastCompletedDate = updatedStreak.lastCompletedDate;
  current.unlockedAchievements = syncUnlockedAchievements(current);

  persistProgress(current);

  return current;
}

export function getSurahBestStars(
  progress: ProgressStore,
  surahNumber: number,
  mode: GameMode
): number {
  return progress.records[makeKey(surahNumber, mode)]?.stars ?? 0;
}

export function getSurahBestTimeSeconds(
  progress: ProgressStore,
  surahNumber: number,
  mode: GameMode
): number | null {
  const val = progress.records[makeKey(surahNumber, mode)]?.bestTimeSeconds;
  return typeof val === 'number' && val > 0 ? val : null;
}

export function getJuzCompletionCount(
  progress: ProgressStore,
  startSurah: number,
  endSurah: number,
  mode: GameMode
): number {
  let count = 0;
  for (let n = startSurah; n <= endSurah; n++) {
    if (getSurahBestStars(progress, n, mode) > 0) count++;
  }
  return count;
}
