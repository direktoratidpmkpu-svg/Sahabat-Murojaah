import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateAchievements,
  getAchievementSummary,
  syncUnlockedAchievements,
  type AchievementProgressInput,
} from './achievements';

function makeBaseInput(
  overrides: Partial<AchievementProgressInput> = {}
): AchievementProgressInput {
  return {
    records: {},
    totalSessionsCompleted: 0,
    longestDailyStreak: 0,
    totalVersesCompleted: 0,
    unlockedAchievements: {},
    ...overrides,
  };
}

test('empty progress unlocks 0 badges and calculates initial progress cleanly', () => {
  const items = evaluateAchievements(makeBaseInput());
  const summary = getAchievementSummary(items);
  assert.equal(summary.totalCount, 8);
  assert.equal(summary.unlockedCount, 0);

  const tenDay = items.find((i) => i.id === 'ten-day-streak')!;
  assert.equal(tenDay.unlocked, false);
  assert.equal(tenDay.progressLabel, '0/10 hari');

  const juz30 = items.find((i) => i.id === 'juz-30-completed')!;
  assert.equal(juz30.unlocked, false);
  assert.equal(juz30.progressLabel, '0/37 surat');
});

test('completing first surah with 3 stars unlocks Langkah Pertama and Hafalan Presisi', () => {
  const input = makeBaseInput({
    totalSessionsCompleted: 1,
    longestDailyStreak: 1,
    totalVersesCompleted: 4,
    records: {
      '112:tebak-ayat': {
        stars: 3,
        bestScore: 500,
        bestAccuracy: 100,
        completedAt: 1700000000000,
      },
    },
  });

  const items = evaluateAchievements(input);
  assert.equal(items.find((i) => i.id === 'first-step')?.unlocked, true);
  assert.equal(items.find((i) => i.id === 'perfect-reciter')?.unlocked, true);
  assert.equal(items.find((i) => i.id === 'bilingual-master')?.unlocked, false);
});

test('10-day streak unlocks both 3-day and 10-day streak badges', () => {
  const input = makeBaseInput({
    longestDailyStreak: 10,
    totalSessionsCompleted: 10,
  });

  const items = evaluateAchievements(input);
  assert.equal(items.find((i) => i.id === 'three-day-streak')?.unlocked, true);
  assert.equal(items.find((i) => i.id === 'ten-day-streak')?.unlocked, true);
});

test('completing all 37 Juz 30 surahs unlocks Juz 30 Completed and Penjelajah 5 Surat', () => {
  const records: AchievementProgressInput['records'] = {};
  for (let s = 78; s <= 114; s++) {
    records[`${s}:tebak-ayat`] = {
      stars: 2,
      bestScore: 300,
      bestAccuracy: 90,
      completedAt: 1700000000000,
    };
  }

  const items = evaluateAchievements(
    makeBaseInput({
      records,
      totalSessionsCompleted: 37,
    })
  );

  assert.equal(items.find((i) => i.id === 'five-surahs')?.unlocked, true);
  assert.equal(items.find((i) => i.id === 'juz-30-completed')?.unlocked, true);
  assert.equal(
    items.find((i) => i.id === 'juz-30-completed')?.progressPercent,
    100
  );
});

test('bilingual mastery and 100 verses unlock accurately and syncUnlockedAchievements preserves timestamps', () => {
  const input = makeBaseInput({
    totalSessionsCompleted: 2,
    totalVersesCompleted: 105,
    records: {
      '90:tebak-ayat': {
        stars: 2,
        bestScore: 400,
        bestAccuracy: 92,
        completedAt: 1700000000000,
      },
      '112:tebak-arti': {
        stars: 3,
        bestScore: 250,
        bestAccuracy: 100,
        completedAt: 1700000001000,
      },
    },
    unlockedAchievements: {
      'first-step': 1699999999000,
    },
  });

  const synced = syncUnlockedAchievements(input, 1700000005000);
  // Existing timestamp preserved
  assert.equal(synced['first-step'], 1699999999000);
  // Newly earned badges stamped with nowMs
  assert.equal(synced['bilingual-master'], 1700000005000);
  assert.equal(synced['hundred-verses'], 1700000005000);
  assert.equal(synced['perfect-reciter'], 1700000005000);
});
