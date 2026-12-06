import {
  evaluateAchievements,
  getAchievementSummary,
} from './achievements';
import {
  normalizePreferences,
  type DisplayPreferences,
} from './arabicDisplay';
import { getLocalDateKey } from './dailyStreak';
import {
  normalizeProgressStore,
  type ProgressStore,
} from './progressStorage';

export const BACKUP_APP_ID = 'sahabat-murojaah';
export const LEGACY_BACKUP_APP_IDS = ['alquran-play'] as const;
export const BACKUP_SCHEMA_VERSION = 1;

export interface ProgressBackupSummary {
  dailyStreak: number;
  longestDailyStreak: number;
  totalSessionsCompleted: number;
  totalVersesCompleted: number;
  masteredSurahs: number;
  unlockedBadges: number;
  activeMistakes: number;
}

export interface ProgressBackupFile {
  app: typeof BACKUP_APP_ID;
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  exportedAt: string;
  summary: ProgressBackupSummary;
  progress: ProgressStore;
  preferences?: DisplayPreferences;
}

export type BackupParseResult =
  | {
      ok: true;
      exportedAt: string | null;
      progress: ProgressStore;
      preferences?: DisplayPreferences;
      summary: ProgressBackupSummary;
    }
  | {
      ok: false;
      error: string;
    };

export function summarizeProgressBackup(
  progress: ProgressStore
): ProgressBackupSummary {
  const uniqueSurahs = new Set<number>();
  for (const key of Object.keys(progress.records)) {
    const num = Number(key.split(':')[0]);
    if (Number.isInteger(num) && num >= 1 && num <= 114) {
      uniqueSurahs.add(num);
    }
  }

  const badgeSummary = getAchievementSummary(evaluateAchievements(progress));

  return {
    dailyStreak: progress.dailyStreak,
    longestDailyStreak: progress.longestDailyStreak,
    totalSessionsCompleted: progress.totalSessionsCompleted,
    totalVersesCompleted: progress.totalVersesCompleted,
    masteredSurahs: uniqueSurahs.size,
    unlockedBadges: badgeSummary.unlockedCount,
    activeMistakes: Object.keys(progress.mistakes).length,
  };
}

export function buildProgressBackup(
  progress: ProgressStore,
  preferences?: DisplayPreferences,
  now: Date = new Date()
): ProgressBackupFile {
  const normalizedProgress = normalizeProgressStore(progress);
  const normalizedPrefs = preferences
    ? normalizePreferences(preferences)
    : undefined;

  return {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    summary: summarizeProgressBackup(normalizedProgress),
    progress: normalizedProgress,
    ...(normalizedPrefs ? { preferences: normalizedPrefs } : {}),
  };
}

export function serializeProgressBackup(
  progress: ProgressStore,
  preferences?: DisplayPreferences,
  now: Date = new Date()
): string {
  return JSON.stringify(
    buildProgressBackup(progress, preferences, now),
    null,
    2
  );
}

export function getBackupFilename(now: Date = new Date()): string {
  return `sahabat-murojaah-backup-${getLocalDateKey(now)}.json`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function looksLikeRawProgressStore(obj: Record<string, unknown>): boolean {
  return (
    isPlainObject(obj.records) &&
    (typeof obj.dailyStreak === 'number' ||
      typeof obj.totalSessionsCompleted === 'number' ||
      typeof obj.totalVersesCompleted === 'number' ||
      isPlainObject(obj.unlockedAchievements))
  );
}

export function parseProgressBackup(rawText: string): BackupParseResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'File cadangan kosong. Pilih file JSON hasil ekspor Sahabat Murojaah.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      error: 'Format file tidak valid. Pastikan file yang dipilih adalah JSON yang utuh.',
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: 'Struktur JSON tidak dikenali sebagai cadangan Sahabat Murojaah.',
    };
  }

  // Standard versioned envelope (also accepts legacy alquran-play backups)
  if ('app' in parsed || 'progress' in parsed) {
    const isRecognizedAppId =
      parsed.app === BACKUP_APP_ID ||
      (typeof parsed.app === 'string' &&
        (LEGACY_BACKUP_APP_IDS as readonly string[]).includes(parsed.app));
    if (!isRecognizedAppId) {
      return {
        ok: false,
        error: 'File JSON ini bukan cadangan resmi dari Sahabat Murojaah.',
      };
    }

    if (
      typeof parsed.schemaVersion === 'number' &&
      parsed.schemaVersion > BACKUP_SCHEMA_VERSION
    ) {
      return {
        ok: false,
        error: `Versi cadangan (v${parsed.schemaVersion}) lebih baru dari versi aplikasi saat ini.`,
      };
    }

    if (!isPlainObject(parsed.progress)) {
      return {
        ok: false,
        error: 'Data progres di dalam file cadangan hilang atau rusak.',
      };
    }

    const progress = normalizeProgressStore(parsed.progress);
    const preferences = isPlainObject(parsed.preferences)
      ? normalizePreferences(parsed.preferences)
      : undefined;
    const exportedAt =
      typeof parsed.exportedAt === 'string' &&
      !Number.isNaN(Date.parse(parsed.exportedAt))
        ? parsed.exportedAt
        : null;

    return {
      ok: true,
      exportedAt,
      progress,
      ...(preferences ? { preferences } : {}),
      summary: summarizeProgressBackup(progress),
    };
  }

  // Fallback compatibility for direct ProgressStore JSON object
  if (looksLikeRawProgressStore(parsed)) {
    const progress = normalizeProgressStore(parsed);
    return {
      ok: true,
      exportedAt: null,
      progress,
      summary: summarizeProgressBackup(progress),
    };
  }

  return {
    ok: false,
    error: 'File JSON tidak memuat data progres Sahabat Murojaah yang valid.',
  };
}

export function formatBackupDate(isoString: string | null): string | null {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function triggerJsonDownload(filename: string, jsonContent: string): void {
  const blob = new Blob([jsonContent], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
