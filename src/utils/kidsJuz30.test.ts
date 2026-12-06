import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_SURAH_META } from '../data/surahRepository';
import {
  buildKidsJuz30Summary,
  filterKidsJuz30Surahs,
  getKidsRankInfo,
  getKidsStageForSurah,
  isJuz30SurahNumber,
  JUZ_30_MAX_STARS,
  JUZ_30_TOTAL_SURAHS,
} from './kidsJuz30';
import { DEFAULT_DAILY_ACTIVITY, DEFAULT_DAILY_TARGET } from './dailyTarget';
import type { ProgressStore } from './progressStorage';
import { DEFAULT_STUDY_PLAN_PREFS } from './weeklyStudyPlan';

function makeEmptyProgress(): ProgressStore {
  return {
    records: {},
    mistakes: {},
    ayahMastery: {},
    srsSchedule: {},
    totalSessionsCompleted: 0,
    totalVersesCompleted: 0,
    dailyStreak: 0,
    longestDailyStreak: 0,
    lastCompletedDate: null,
    dailyTarget: { ...DEFAULT_DAILY_TARGET },
    dailyActivity: { ...DEFAULT_DAILY_ACTIVITY },
    dailyHistory: {},
    lastReadBookmark: null,
    unlockedAchievements: {},
    studyPlanPrefs: { ...DEFAULT_STUDY_PLAN_PREFS },
  };
}

test('Kids Juz 30 stages partition all 37 Surahs uniquely from An-Nas (114) to An-Naba (78)', () => {
  const summary = buildKidsJuz30Summary(ALL_SURAH_META, makeEmptyProgress());

  assert.equal(summary.totalSurahs, JUZ_30_TOTAL_SURAHS);
  assert.equal(summary.maxStars, JUZ_30_MAX_STARS);
  assert.equal(summary.orderedSurahs[0].surah.number, 114);
  assert.equal(
    summary.orderedSurahs[summary.orderedSurahs.length - 1].surah.number,
    78
  );

  // Verify 3 stages cover 10 + 12 + 15 = 37 unique Surahs
  assert.deepEqual(
    summary.stages.map((s) => s.totalCount),
    [10, 12, 15]
  );

  const seen = new Set<number>();
  for (const stage of summary.stages) {
    for (const item of stage.surahs) {
      assert.equal(isJuz30SurahNumber(item.surah.number), true);
      assert.equal(seen.has(item.surah.number), false);
      seen.add(item.surah.number);
    }
  }
  assert.equal(seen.size, 37);

  assert.equal(getKidsStageForSurah(114), 'tahap-1');
  assert.equal(getKidsStageForSurah(105), 'tahap-1');
  assert.equal(getKidsStageForSurah(104), 'tahap-2');
  assert.equal(getKidsStageForSurah(93), 'tahap-2');
  assert.equal(getKidsStageForSurah(92), 'tahap-3');
  assert.equal(getKidsStageForSurah(78), 'tahap-3');
  assert.equal(isJuz30SurahNumber(77), false);
  assert.equal(isJuz30SurahNumber(1), false);
});

test('filterKidsJuz30Surahs restricts search strictly to Juz 30 Surahs', () => {
  const baqarah = filterKidsJuz30Surahs(ALL_SURAH_META, 'Al-Baqarah');
  assert.equal(baqarah.length, 0);

  const fatihah = filterKidsJuz30Surahs(ALL_SURAH_META, 'Al-Fatihah');
  assert.equal(fatihah.length, 0);

  const nas = filterKidsJuz30Surahs(ALL_SURAH_META, 'An-Nas');
  assert.ok(nas.some((s) => s.number === 114));
  assert.ok(nas.every((s) => isJuz30SurahNumber(s.number)));

  const allKids = filterKidsJuz30Surahs(ALL_SURAH_META, '');
  assert.equal(allKids.length, 37);
  assert.equal(allKids[0].number, 114);
});

test('buildKidsJuz30Summary tracks stars, next recommended Surah, and child rank progression', () => {
  const progress = makeEmptyProgress();
  // Complete An-Nas (114) with 3 stars in tebak-ayat and Al-Falaq (113) with 2 stars in tebak-arti
  progress.records['114:tebak-ayat'] = {
    stars: 3,
    bestScore: 950,
    bestAccuracy: 100,
    completedAt: Date.now(),
  };
  progress.records['113:tebak-arti'] = {
    stars: 2,
    bestScore: 700,
    bestAccuracy: 85,
    completedAt: Date.now(),
  };
  // Adult Surah outside Juz 30 should NOT affect Kids Juz 30 counts
  progress.records['1:tebak-ayat'] = {
    stars: 3,
    bestScore: 1000,
    bestAccuracy: 100,
    completedAt: Date.now(),
  };

  const summary = buildKidsJuz30Summary(ALL_SURAH_META, progress, 'tebak-ayat');
  assert.equal(summary.totalStars, 5);
  assert.equal(summary.completedSurahs, 2);
  assert.equal(summary.threeStarSurahs, 1);
  // Next recommended Surah should advance to Al-Ikhlas (112)
  assert.equal(summary.nextRecommendedSurah?.number, 112);
  assert.equal(summary.stages[0].completedCount, 2);
  assert.equal(summary.stages[0].starsEarned, 5);
  assert.equal(summary.stages[0].nextSurah?.number, 112);

  assert.equal(getKidsRankInfo(0).title, 'Sahabat Baru Juz 30');
  assert.equal(getKidsRankInfo(5).title, 'Penghafal Cilik');
  assert.equal(getKidsRankInfo(12).title, "Bintang Juz 'Amma");
  assert.equal(getKidsRankInfo(22).title, 'Pejuang Juz 30');
  assert.equal(getKidsRankInfo(37).title, 'Hafizh Cilik Juz 30');
});

test('Kids Juz 30 stage descriptions match actual Surah counts and min-max ayah ranges', () => {
  const summary = buildKidsJuz30Summary(ALL_SURAH_META, makeEmptyProgress());
  for (const stageSummary of summary.stages) {
    const counts = stageSummary.surahs.map((item) => item.surah.numberOfAyahs);
    const minAyah = Math.min(...counts);
    const maxAyah = Math.max(...counts);
    assert.ok(
      stageSummary.stage.description.includes(`${stageSummary.totalCount} surat`),
      `${stageSummary.stage.id} description should include count ${stageSummary.totalCount}: ${stageSummary.stage.description}`
    );
    assert.ok(
      stageSummary.stage.description.includes(`${minAyah}–${maxAyah} ayat`),
      `${stageSummary.stage.id} description should include exact range ${minAyah}–${maxAyah} ayat: ${stageSummary.stage.description}`
    );
  }
});

