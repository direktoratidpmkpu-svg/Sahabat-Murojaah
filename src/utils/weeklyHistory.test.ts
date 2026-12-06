import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWeeklyConsistencySeries,
  formatStudyDurationId,
  getWeeklyConsistencySummary,
  normalizeDailyHistoryMap,
  recordDailyHistoryEntry,
} from './weeklyHistory';

test('buildWeeklyConsistencySeries returns 7 consecutive days ending on reference date across month boundary', () => {
  const ref = new Date(2026, 11, 2); // Dec 2, 2026
  const history = {
    '2026-11-26': { verses: 5, seconds: 120 },
    '2026-11-30': { verses: 12, seconds: 450 },
    '2026-12-02': { verses: 8, seconds: 150 },
  };

  const series = buildWeeklyConsistencySeries(history, ref);
  assert.equal(series.length, 7);
  assert.equal(series[0].dateKey, '2026-11-26');
  assert.equal(series[6].dateKey, '2026-12-02');
  assert.equal(series[6].isToday, true);
  assert.equal(series[6].dayLabel, 'Hari ini');

  assert.equal(series[0].verses, 5);
  assert.equal(series[0].minutes, 2);
  assert.equal(series[1].verses, 0);
  assert.equal(series[1].minutes, 0);
  assert.equal(series[4].verses, 12);
  assert.equal(series[4].minutes, 7.5);
  assert.equal(series[6].verses, 8);
  assert.equal(series[6].minutes, 2.5);
});

test('recordDailyHistoryEntry accumulates same-day values and prunes entries older than 35 days', () => {
  const initial = {
    '2026-10-01': { verses: 20, seconds: 600 }, // > 35 days old relative to Dec 2
    '2026-12-01': { verses: 6, seconds: 180 },
  };

  let updated = recordDailyHistoryEntry(
    initial,
    { verses: 4, seconds: 90 },
    '2026-12-02'
  );
  updated = recordDailyHistoryEntry(
    updated,
    { verses: 3, seconds: 30 },
    '2026-12-02'
  );

  assert.equal('2026-10-01' in updated, false);
  assert.deepEqual(updated['2026-12-01'], { verses: 6, seconds: 180 });
  assert.deepEqual(updated['2026-12-02'], { verses: 7, seconds: 120 });
});

test('normalizeDailyHistoryMap backfills from dailyActivity when history map is missing', () => {
  const map = normalizeDailyHistoryMap(undefined, {
    activityDate: '2026-12-02',
    versesToday: 9,
    secondsToday: 240,
  });

  assert.deepEqual(map['2026-12-02'], { verses: 9, seconds: 240 });
});

test('getWeeklyConsistencySummary and formatStudyDurationId summarize activity accurately', () => {
  const ref = new Date(2026, 11, 2);
  const series = buildWeeklyConsistencySeries(
    {
      '2026-11-29': { verses: 10, seconds: 300 },
      '2026-12-02': { verses: 4, seconds: 45 },
    },
    ref
  );

  const summary = getWeeklyConsistencySummary(series);
  assert.equal(summary.totalVerses, 14);
  assert.equal(summary.totalSeconds, 345);
  assert.equal(summary.totalMinutes, 5.8);
  assert.equal(summary.activeDays, 2);
  assert.equal(summary.hasActivity, true);

  assert.equal(formatStudyDurationId(0), '0 mnt');
  assert.equal(formatStudyDurationId(45), '45 dtk');
  assert.equal(formatStudyDurationId(120), '2 mnt');
  assert.equal(formatStudyDurationId(150), '2,5 mnt');
});
