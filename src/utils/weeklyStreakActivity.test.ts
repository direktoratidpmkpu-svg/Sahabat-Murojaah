import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWeeklyStreakActivity } from './weeklyStreakActivity';

test('returns 7 inactive bars and starter encouragement when user has no history or streak', () => {
  const refDate = new Date(2026, 11, 5); // 2026-12-05
  const model = buildWeeklyStreakActivity(
    {},
    { dailyStreak: 0, longestDailyStreak: 0, lastCompletedDate: null },
    { metric: 'verses', targetValue: 10 },
    refDate
  );

  assert.equal(model.days.length, 7);
  assert.equal(model.days[6]?.dateKey, '2026-12-05');
  assert.equal(model.days[6]?.isToday, true);
  assert.equal(model.activeDaysCount, 0);
  assert.equal(model.streakDaysInWeek, 0);
  assert.equal(model.totalWeekVerses, 0);
  assert.ok(model.days.every((d) => !d.isActive && d.barHeightPercent === 0));
  assert.equal(model.targetLinePercent, 95);
  assert.ok(model.encouragementText.includes('Mulai 1 sesi'));
});

test('computes proportional bars, active streak flags, and daily target status accurately', () => {
  const refDate = new Date(2026, 11, 5); // 2026-12-05
  const history = {
    '2026-11-30': { verses: 5, seconds: 120 },
    '2026-12-03': { verses: 10, seconds: 240 },
    '2026-12-04': { verses: 20, seconds: 480 },
    '2026-12-05': { verses: 12, seconds: 300 },
  };
  const model = buildWeeklyStreakActivity(
    history,
    { dailyStreak: 3, longestDailyStreak: 5, lastCompletedDate: '2026-12-05' },
    { metric: 'verses', targetValue: 10 },
    refDate
  );

  assert.equal(model.effectiveStreak, 3);
  assert.equal(model.doneToday, true);
  assert.equal(model.activeDaysCount, 4);
  assert.equal(model.streakDaysInWeek, 3);
  assert.equal(model.totalWeekVerses, 47);
  assert.equal(model.maxScaleVerses, 20);
  assert.equal(model.targetLinePercent, 50);

  // Nov 30 is active but NOT in current 3-day streak (Dec 3-5)
  const nov30 = model.days.find((d) => d.dateKey === '2026-11-30')!;
  assert.equal(nov30.isActive, true);
  assert.equal(nov30.isInCurrentStreak, false);
  assert.equal(nov30.metDailyTarget, false);

  // Dec 4 is peak day (20/20 => 100%) and in streak
  const dec4 = model.days.find((d) => d.dateKey === '2026-12-04')!;
  assert.equal(dec4.barHeightPercent, 100);
  assert.equal(dec4.isInCurrentStreak, true);
  assert.equal(dec4.metDailyTarget, true);

  // Dec 5 (today) is in streak and met target
  const dec5 = model.days[6]!;
  assert.equal(dec5.isToday, true);
  assert.equal(dec5.isInCurrentStreak, true);
  assert.equal(dec5.barHeightPercent, 60);
  assert.ok(model.encouragementText.includes('4/7 hari aktif'));
});

test('encourages maintaining an active streak when yesterday was completed but today is pending', () => {
  const refDate = new Date(2026, 11, 5);
  const model = buildWeeklyStreakActivity(
    {
      '2026-12-03': { verses: 8, seconds: 180 },
      '2026-12-04': { verses: 14, seconds: 320 },
    },
    { dailyStreak: 2, longestDailyStreak: 2, lastCompletedDate: '2026-12-04' },
    { metric: 'minutes', targetValue: 5 },
    refDate
  );

  assert.equal(model.effectiveStreak, 2);
  assert.equal(model.doneToday, false);
  assert.equal(model.targetLinePercent, null);
  assert.ok(model.encouragementText.includes('Pertahankan streak 2 hari Anda'));
});

test('celebrates a complete 7/7 active week', () => {
  const refDate = new Date(2026, 11, 5);
  const history = {
    '2026-11-29': { verses: 10, seconds: 200 },
    '2026-11-30': { verses: 12, seconds: 220 },
    '2026-12-01': { verses: 10, seconds: 200 },
    '2026-12-02': { verses: 15, seconds: 300 },
    '2026-12-03': { verses: 11, seconds: 240 },
    '2026-12-04': { verses: 14, seconds: 280 },
    '2026-12-05': { verses: 16, seconds: 310 },
  };
  const model = buildWeeklyStreakActivity(
    history,
    { dailyStreak: 7, longestDailyStreak: 7, lastCompletedDate: '2026-12-05' },
    { metric: 'verses', targetValue: 10 },
    refDate
  );

  assert.equal(model.activeDaysCount, 7);
  assert.equal(model.streakDaysInWeek, 7);
  assert.ok(model.encouragementText.includes('Penuh 7/7 hari'));
});
