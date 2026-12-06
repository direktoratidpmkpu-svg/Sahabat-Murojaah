import test from 'node:test';
import assert from 'node:assert/strict';
import {
  daysBetweenDateKeys,
  getEffectiveDailyStreak,
  getLocalDateKey,
  hasCompletedToday,
  recordDailyCompletion,
  type DailyStreakState,
} from './dailyStreak';

test('getLocalDateKey formats local date as YYYY-MM-DD', () => {
  const sample = new Date(2026, 11, 2, 14, 30, 0); // Dec 2, 2026 local
  assert.equal(getLocalDateKey(sample), '2026-12-02');
});

test('daysBetweenDateKeys computes exact day deltas across month and year boundaries', () => {
  assert.equal(daysBetweenDateKeys('2026-12-01', '2026-12-02'), 1);
  assert.equal(daysBetweenDateKeys('2026-12-31', '2027-01-01'), 1);
  assert.equal(daysBetweenDateKeys('2026-11-30', '2026-12-02'), 2);
  assert.equal(daysBetweenDateKeys('2026-12-02', '2026-12-02'), 0);
});

test('first completion starts streak at 1 and same-day repeat keeps streak at 1', () => {
  const empty: DailyStreakState = {
    dailyStreak: 0,
    longestDailyStreak: 0,
    lastCompletedDate: null,
  };

  const day1 = recordDailyCompletion(empty, '2026-12-02');
  assert.equal(day1.dailyStreak, 1);
  assert.equal(day1.longestDailyStreak, 1);
  assert.equal(day1.lastCompletedDate, '2026-12-02');
  assert.equal(hasCompletedToday(day1, '2026-12-02'), true);

  // Completing a second surah on the same day does not double-count
  const day1Second = recordDailyCompletion(day1, '2026-12-02');
  assert.equal(day1Second.dailyStreak, 1);
  assert.equal(day1Second.longestDailyStreak, 1);
});

test('consecutive daily completions increment streak and update longest streak', () => {
  let state: DailyStreakState = {
    dailyStreak: 0,
    longestDailyStreak: 0,
    lastCompletedDate: null,
  };
  state = recordDailyCompletion(state, '2026-12-01');
  state = recordDailyCompletion(state, '2026-12-02');
  state = recordDailyCompletion(state, '2026-12-03');

  assert.equal(state.dailyStreak, 3);
  assert.equal(state.longestDailyStreak, 3);
  assert.equal(getEffectiveDailyStreak(state, '2026-12-03'), 3);
  // Still active on the following day before completing today's session
  assert.equal(getEffectiveDailyStreak(state, '2026-12-04'), 3);
  assert.equal(hasCompletedToday(state, '2026-12-04'), false);
});

test('missing a full day resets effective streak to 0 and restarts at 1 on next completion', () => {
  const prev: DailyStreakState = {
    dailyStreak: 5,
    longestDailyStreak: 5,
    lastCompletedDate: '2026-12-01',
  };

  // Two days later (Dec 3), Dec 2 was missed -> effective streak is 0
  assert.equal(getEffectiveDailyStreak(prev, '2026-12-03'), 0);

  // Completing on Dec 3 resets dailyStreak to 1 while preserving longestDailyStreak = 5
  const restarted = recordDailyCompletion(prev, '2026-12-03');
  assert.equal(restarted.dailyStreak, 1);
  assert.equal(restarted.longestDailyStreak, 5);
  assert.equal(restarted.lastCompletedDate, '2026-12-03');
});
