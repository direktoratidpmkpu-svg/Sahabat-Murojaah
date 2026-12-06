import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DAILY_ACTIVITY,
  getDailyTargetProgress,
  getEffectiveDailyActivity,
  normalizeDailyTargetConfig,
  recordDailyActivity,
  validateDailyTargetValue,
} from './dailyTarget';

test('normalizeDailyTargetConfig clamps bounds and defaults cleanly', () => {
  assert.deepEqual(normalizeDailyTargetConfig(undefined), {
    metric: 'verses',
    targetValue: 10,
  });
  assert.deepEqual(
    normalizeDailyTargetConfig({ metric: 'verses', targetValue: 999 }),
    { metric: 'verses', targetValue: 500 }
  );
  assert.deepEqual(
    normalizeDailyTargetConfig({ metric: 'minutes', targetValue: 0 }),
    { metric: 'minutes', targetValue: 1 }
  );
  assert.deepEqual(
    normalizeDailyTargetConfig({ metric: 'minutes', targetValue: 300 }),
    { metric: 'minutes', targetValue: 240 }
  );
});

test('validateDailyTargetValue rejects empty, non-integer, and out-of-range inputs', () => {
  assert.equal(validateDailyTargetValue('verses', '').valid, false);
  assert.equal(validateDailyTargetValue('verses', '0').valid, false);
  assert.equal(validateDailyTargetValue('verses', '12.5').valid, false);
  assert.equal(validateDailyTargetValue('verses', '501').valid, false);
  assert.equal(validateDailyTargetValue('minutes', '241').valid, false);

  const okVerses = validateDailyTargetValue('verses', '20');
  assert.equal(okVerses.valid, true);
  if (okVerses.valid) assert.equal(okVerses.value, 20);

  const okMinutes = validateDailyTargetValue('minutes', '15');
  assert.equal(okMinutes.valid, true);
  if (okMinutes.valid) assert.equal(okMinutes.value, 15);
});

test('recordDailyActivity accumulates same-day verses and seconds and resets on new day', () => {
  const day1 = '2026-12-02';
  const day2 = '2026-12-03';

  let state = recordDailyActivity(
    DEFAULT_DAILY_ACTIVITY,
    { verses: 4, seconds: 45 },
    day1
  );
  state = recordDailyActivity(state, { verses: 3, seconds: 75 }, day1);

  assert.deepEqual(state, {
    activityDate: day1,
    versesToday: 7,
    secondsToday: 120,
  });

  // Next calendar day resets effective progress to zero
  const nextDayEffective = getEffectiveDailyActivity(state, day2);
  assert.deepEqual(nextDayEffective, {
    activityDate: day2,
    versesToday: 0,
    secondsToday: 0,
  });

  const nextDayRecorded = recordDailyActivity(
    state,
    { verses: 2, seconds: 30 },
    day2
  );
  assert.deepEqual(nextDayRecorded, {
    activityDate: day2,
    versesToday: 2,
    secondsToday: 30,
  });
});

test('getDailyTargetProgress computes verse progress accurately and caps percent at 100', () => {
  const today = '2026-12-02';
  const activity = {
    activityDate: today,
    versesToday: 4,
    secondsToday: 90,
  };

  const partial = getDailyTargetProgress(
    { metric: 'verses', targetValue: 10 },
    activity,
    today
  );
  assert.equal(partial.currentValue, 4);
  assert.equal(partial.percent, 40);
  assert.equal(partial.isAchieved, false);
  assert.equal(partial.remainingValue, 6);

  const exceeded = getDailyTargetProgress(
    { metric: 'verses', targetValue: 3 },
    activity,
    today
  );
  assert.equal(exceeded.currentValue, 4);
  assert.equal(exceeded.percent, 100);
  assert.equal(exceeded.isAchieved, true);
  assert.equal(exceeded.remainingValue, 0);
});

test('getDailyTargetProgress computes minute progress from seconds smoothly', () => {
  const today = '2026-12-02';
  const activity = {
    activityDate: today,
    versesToday: 5,
    secondsToday: 150, // 2m 30s
  };

  const half = getDailyTargetProgress(
    { metric: 'minutes', targetValue: 5 },
    activity,
    today
  );
  assert.equal(half.currentValue, 2);
  assert.equal(half.percent, 50);
  assert.equal(half.isAchieved, false);
  assert.equal(half.remainingValue, 3);

  const done = getDailyTargetProgress(
    { metric: 'minutes', targetValue: 2 },
    activity,
    today
  );
  assert.equal(done.currentValue, 2);
  assert.equal(done.percent, 100);
  assert.equal(done.isAchieved, true);
  assert.equal(done.remainingValue, 0);
});
