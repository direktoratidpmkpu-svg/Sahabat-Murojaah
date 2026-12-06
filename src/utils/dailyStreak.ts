export interface DailyStreakState {
  dailyStreak: number;
  longestDailyStreak: number;
  lastCompletedDate: string | null;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateKeyToUtcMs(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return Date.UTC(year, month - 1, day);
}

/**
 * Returns exact calendar day difference (newerKey - olderKey) immune to DST shifts.
 */
export function daysBetweenDateKeys(olderKey: string, newerKey: string): number {
  const olderMs = parseDateKeyToUtcMs(olderKey);
  const newerMs = parseDateKeyToUtcMs(newerKey);
  if (olderMs === null || newerMs === null) return Number.NaN;
  return Math.round((newerMs - olderMs) / 86_400_000);
}

/**
 * Returns the active streak visible to the user on `todayKey`.
 * A streak remains active if the last completion was today (0 days ago) or yesterday (1 day ago).
 * If 2 or more days have elapsed without a completion, the active streak resets to 0.
 */
export function getEffectiveDailyStreak(
  state: DailyStreakState,
  todayKey: string = getLocalDateKey()
): number {
  if (!state.lastCompletedDate || state.dailyStreak <= 0) return 0;
  const diff = daysBetweenDateKeys(state.lastCompletedDate, todayKey);
  if (Number.isNaN(diff) || diff >= 2) return 0;
  return state.dailyStreak;
}

export function hasCompletedToday(
  state: DailyStreakState,
  todayKey: string = getLocalDateKey()
): boolean {
  return state.lastCompletedDate === todayKey;
}

/**
 * Records a completed Surah session on `todayKey` and returns the updated DailyStreakState.
 */
export function recordDailyCompletion(
  state: DailyStreakState,
  todayKey: string = getLocalDateKey()
): DailyStreakState {
  const prevLongest = Math.max(0, state.longestDailyStreak || 0);

  if (!state.lastCompletedDate) {
    return {
      dailyStreak: 1,
      longestDailyStreak: Math.max(prevLongest, 1),
      lastCompletedDate: todayKey,
    };
  }

  const diff = daysBetweenDateKeys(state.lastCompletedDate, todayKey);
  if (Number.isNaN(diff)) {
    return {
      dailyStreak: 1,
      longestDailyStreak: Math.max(prevLongest, 1),
      lastCompletedDate: todayKey,
    };
  }

  if (diff === 0) {
    const nextStreak = Math.max(1, state.dailyStreak);
    return {
      dailyStreak: nextStreak,
      longestDailyStreak: Math.max(prevLongest, nextStreak),
      lastCompletedDate: todayKey,
    };
  }

  if (diff === 1) {
    const nextStreak = Math.max(0, state.dailyStreak) + 1;
    return {
      dailyStreak: nextStreak,
      longestDailyStreak: Math.max(prevLongest, nextStreak),
      lastCompletedDate: todayKey,
    };
  }

  if (diff < 0) {
    // Device clock moved backward: preserve existing streak safely
    const safeStreak = Math.max(1, state.dailyStreak);
    return {
      dailyStreak: safeStreak,
      longestDailyStreak: Math.max(prevLongest, safeStreak),
      lastCompletedDate: state.lastCompletedDate,
    };
  }

  // Missed one or more full days (diff >= 2): start a fresh streak of 1
  return {
    dailyStreak: 1,
    longestDailyStreak: Math.max(prevLongest, 1),
    lastCompletedDate: todayKey,
  };
}
