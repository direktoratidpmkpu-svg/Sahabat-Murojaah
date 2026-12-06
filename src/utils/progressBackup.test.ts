import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PREFERENCES, type DisplayPreferences } from './arabicDisplay';
import {
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  buildProgressBackup,
  getBackupFilename,
  parseProgressBackup,
  serializeProgressBackup,
} from './progressBackup';
import { normalizeProgressStore, type ProgressStore } from './progressStorage';

function createSampleProgress(): ProgressStore {
  return normalizeProgressStore({
    records: {
      '90:tebak-ayat': {
        stars: 3,
        bestScore: 240,
        bestAccuracy: 100,
        completedAt: 1733000000000,
      },
      '112:tebak-arti': {
        stars: 2,
        bestScore: 150,
        bestAccuracy: 90,
        completedAt: 1733050000000,
      },
      '114:tantangan-waktu': {
        stars: 3,
        bestScore: 310,
        bestAccuracy: 96,
        bestTimeSeconds: 28,
        completedAt: 1733100000000,
      },
    },
    totalSessionsCompleted: 6,
    totalVersesCompleted: 112,
    dailyStreak: 5,
    longestDailyStreak: 8,
    lastCompletedDate: '2026-12-02',
    dailyTarget: { metric: 'verses', targetValue: 15 },
    dailyActivity: {
      activityDate: '2026-12-02',
      versesToday: 12,
      secondsToday: 420,
    },
    dailyHistory: {
      '2026-12-01': { verses: 20, seconds: 600 },
      '2026-12-02': { verses: 12, seconds: 420 },
    },
    unlockedAchievements: {
      'first-step': 1733000000000,
      'three-day-streak': 1733050000000,
    },
    mistakes: {
      '90:4': {
        key: '90:4',
        surahNumber: 90,
        surahNameLatin: 'Al-Balad',
        ayahNumber: 4,
        arabicPreview: 'لَقَدْ خَلَقْنَا الْإِنسَانَ فِي كَبَدٍ',
        mistakeCount: 2,
        masteredStreak: 1,
        lastMistakeAt: 1733050000000,
      },
    },
    lastReadBookmark: {
      surahNumber: 90,
      surahNameLatin: 'Al-Balad',
      surahNameArabic: 'سُورَةُ البَلَدِ',
      juz: 30,
      page: 594,
      ayahNumber: 8,
      mode: 'tebak-ayat',
      level: 1,
      savedAt: 1733100000000,
    },
    studyPlanPrefs: {
      pace: 'intensif',
      startOrder: 'juz-1-ke-30',
      customDailyVerses: 18,
    },
  });
}

test('buildProgressBackup and serializeProgressBackup export complete versioned JSON with summary', () => {
  const progress = createSampleProgress();
  const prefs: DisplayPreferences = {
    ...DEFAULT_PREFERENCES,
    theme: 'dark',
    arabicFontSize: 'lg',
    focusMode: true,
  };
  const fixedDate = new Date('2026-12-02T10:15:00.000Z');

  const backup = buildProgressBackup(progress, prefs, fixedDate);
  assert.equal(backup.app, BACKUP_APP_ID);
  assert.equal(backup.schemaVersion, BACKUP_SCHEMA_VERSION);
  assert.equal(backup.exportedAt, '2026-12-02T10:15:00.000Z');
  assert.equal(backup.summary.dailyStreak, 5);
  assert.equal(backup.summary.longestDailyStreak, 8);
  assert.equal(backup.summary.masteredSurahs, 3);
  assert.equal(backup.summary.totalVersesCompleted, 112);
  assert.ok(backup.summary.unlockedBadges >= 4);
  assert.equal(backup.summary.activeMistakes, 1);

  const json = serializeProgressBackup(progress, prefs, fixedDate);
  assert.ok(json.includes('"sahabat-murojaah"'));
  assert.ok(json.includes('"90:tebak-ayat"'));
  assert.equal(getBackupFilename(new Date(2026, 11, 2)), 'sahabat-murojaah-backup-2026-12-02.json');
});

test('parseProgressBackup cleanly round-trips exported JSON including streaks, badges, mastery, bookmark, and preferences', () => {
  const original = createSampleProgress();
  const prefs: DisplayPreferences = {
    ...DEFAULT_PREFERENCES,
    theme: 'dark',
    harakatMode: 'minimal',
    focusMode: true,
  };

  const json = serializeProgressBackup(original, prefs, new Date('2026-12-02T12:00:00.000Z'));
  const parsed = parseProgressBackup(json);

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.equal(parsed.exportedAt, '2026-12-02T12:00:00.000Z');
  assert.equal(parsed.progress.dailyStreak, 5);
  assert.equal(parsed.progress.longestDailyStreak, 8);
  assert.equal(parsed.progress.lastCompletedDate, '2026-12-02');
  assert.equal(parsed.progress.totalSessionsCompleted, 6);
  assert.equal(parsed.progress.totalVersesCompleted, 112);
  assert.equal(parsed.progress.records['90:tebak-ayat']?.stars, 3);
  assert.equal(parsed.progress.records['114:tantangan-waktu']?.bestTimeSeconds, 28);
  assert.equal(parsed.progress.lastReadBookmark?.page, 594);
  assert.equal(parsed.progress.studyPlanPrefs.pace, 'intensif');
  assert.equal(parsed.progress.studyPlanPrefs.customDailyVerses, 18);
  assert.ok(parsed.progress.unlockedAchievements['hundred-verses'] !== undefined);
  assert.equal(parsed.preferences?.theme, 'dark');
  assert.equal(parsed.preferences?.harakatMode, 'minimal');
  assert.equal(parsed.preferences?.focusMode, true);
  assert.equal(parsed.summary.masteredSurahs, 3);
});

test('parseProgressBackup sanitizes invalid record entries and supports raw ProgressStore fallback', () => {
  const rawStoreJson = JSON.stringify({
    records: {
      '1:tebak-ayat': { stars: 99, bestScore: 100, bestAccuracy: 105, completedAt: 1733000000000 },
      '999:tebak-ayat': { stars: 3, bestScore: 50, bestAccuracy: 100, completedAt: 1733000000000 },
      'bad-key': { stars: 3, bestScore: 50, bestAccuracy: 100, completedAt: 1733000000000 },
    },
    dailyStreak: 4,
    longestDailyStreak: 2,
    totalVersesCompleted: 14,
  });

  const parsed = parseProgressBackup(rawStoreJson);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.equal(Object.keys(parsed.progress.records).length, 1);
  assert.equal(parsed.progress.records['1:tebak-ayat']?.stars, 3);
  assert.equal(parsed.progress.records['1:tebak-ayat']?.bestAccuracy, 100);
  assert.equal(parsed.progress.longestDailyStreak, 4);
  assert.ok(parsed.progress.unlockedAchievements['three-day-streak'] !== undefined);
});

test('parseProgressBackup rejects empty, malformed, wrong-app, and future-schema files with clear errors', () => {
  const emptyRes = parseProgressBackup('   ');
  assert.equal(emptyRes.ok, false);

  const badJson = parseProgressBackup('{ not valid json');
  assert.equal(badJson.ok, false);

  const arrayJson = parseProgressBackup('[1, 2, 3]');
  assert.equal(arrayJson.ok, false);

  const wrongApp = parseProgressBackup(
    JSON.stringify({ app: 'other-app', schemaVersion: 1, progress: {} })
  );
  assert.equal(wrongApp.ok, false);

  const futureSchema = parseProgressBackup(
    JSON.stringify({ app: BACKUP_APP_ID, schemaVersion: 99, progress: {} })
  );
  assert.equal(futureSchema.ok, false);

  const unrelatedObject = parseProgressBackup(JSON.stringify({ hello: 'world' }));
  assert.equal(unrelatedObject.ok, false);
});

test('parseProgressBackup remains backward-compatible with legacy alquran-play backups', () => {
  const legacyBackup = JSON.stringify({
    app: 'alquran-play',
    schemaVersion: 1,
    exportedAt: '2026-12-02T12:00:00.000Z',
    progress: createSampleProgress(),
  });
  const parsed = parseProgressBackup(legacyBackup);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.progress.dailyStreak, 5);
  assert.equal(parsed.summary.masteredSurahs, 3);
});
