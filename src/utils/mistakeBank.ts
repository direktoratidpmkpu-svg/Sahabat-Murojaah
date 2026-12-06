export interface MistakeRecord {
  key: string;
  surahNumber: number;
  surahNameLatin: string;
  ayahNumber: number;
  arabicPreview: string;
  mistakeCount: number;
  masteredStreak: number;
  lastMistakeAt: number;
}

export type MistakeBankMap = Record<string, MistakeRecord>;

export const MAX_MISTAKE_RECORDS = 50;
export const CLEAN_STREAK_TO_MASTER = 2;

export function makeMistakeKey(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`;
}

function buildArabicPreview(arabicText: string): string {
  const words = arabicText.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 6) return words.join(' ');
  return `${words.slice(0, 6).join(' ')} …`;
}

export function normalizeMistakeBank(input: unknown): MistakeBankMap {
  const result: MistakeBankMap = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return result;
  }

  for (const [rawKey, value] of Object.entries(
    input as Record<string, unknown>
  )) {
    if (!value || typeof value !== 'object') continue;
    const item = value as Partial<MistakeRecord>;
    if (
      typeof item.surahNumber !== 'number' ||
      !Number.isInteger(item.surahNumber) ||
      item.surahNumber < 1 ||
      item.surahNumber > 114
    ) {
      continue;
    }
    if (
      typeof item.ayahNumber !== 'number' ||
      !Number.isInteger(item.ayahNumber) ||
      item.ayahNumber < 1
    ) {
      continue;
    }
    const key = makeMistakeKey(item.surahNumber, item.ayahNumber);
    result[key] = {
      key: rawKey === key ? rawKey : key,
      surahNumber: item.surahNumber,
      surahNameLatin:
        typeof item.surahNameLatin === 'string' && item.surahNameLatin.trim()
          ? item.surahNameLatin.trim()
          : `Surah ${item.surahNumber}`,
      ayahNumber: item.ayahNumber,
      arabicPreview:
        typeof item.arabicPreview === 'string' ? item.arabicPreview : '',
      mistakeCount:
        typeof item.mistakeCount === 'number' && item.mistakeCount > 0
          ? Math.floor(item.mistakeCount)
          : 1,
      masteredStreak:
        typeof item.masteredStreak === 'number' && item.masteredStreak >= 0
          ? Math.floor(item.masteredStreak)
          : 0,
      lastMistakeAt:
        typeof item.lastMistakeAt === 'number' && Number.isFinite(item.lastMistakeAt)
          ? item.lastMistakeAt
          : Date.now(),
    };
  }

  return pruneMistakeBank(result);
}

function pruneMistakeBank(bank: MistakeBankMap): MistakeBankMap {
  const entries = getSortedMistakes(bank);
  if (entries.length <= MAX_MISTAKE_RECORDS) return bank;
  const trimmed: MistakeBankMap = {};
  for (const entry of entries.slice(0, MAX_MISTAKE_RECORDS)) {
    trimmed[entry.key] = entry;
  }
  return trimmed;
}

export function recordMistakeEntry(
  bank: MistakeBankMap,
  input: {
    surahNumber: number;
    surahNameLatin: string;
    ayahNumber: number;
    arabicText: string;
  },
  now: number = Date.now()
): MistakeBankMap {
  const key = makeMistakeKey(input.surahNumber, input.ayahNumber);
  const existing = bank[key];

  const next: MistakeBankMap = {
    ...bank,
    [key]: {
      key,
      surahNumber: input.surahNumber,
      surahNameLatin: input.surahNameLatin,
      ayahNumber: input.ayahNumber,
      arabicPreview: buildArabicPreview(input.arabicText),
      mistakeCount: (existing?.mistakeCount ?? 0) + 1,
      masteredStreak: 0,
      lastMistakeAt: now,
    },
  };

  return pruneMistakeBank(next);
}

/**
 * Rewards clean completion of an ayah previously marked as a mistake.
 * After CLEAN_STREAK_TO_MASTER consecutive clean completions, removes it automatically.
 */
export function recordCleanAyahCompletion(
  bank: MistakeBankMap,
  surahNumber: number,
  ayahNumber: number
): MistakeBankMap {
  const key = makeMistakeKey(surahNumber, ayahNumber);
  const existing = bank[key];
  if (!existing) return bank;

  const nextStreak = existing.masteredStreak + 1;
  const next = { ...bank };
  if (nextStreak >= CLEAN_STREAK_TO_MASTER) {
    delete next[key];
  } else {
    next[key] = {
      ...existing,
      masteredStreak: nextStreak,
    };
  }
  return next;
}

export function removeMistakeEntry(
  bank: MistakeBankMap,
  surahNumber: number,
  ayahNumber: number
): MistakeBankMap {
  const key = makeMistakeKey(surahNumber, ayahNumber);
  if (!bank[key]) return bank;
  const next = { ...bank };
  delete next[key];
  return next;
}

export function getSortedMistakes(bank: MistakeBankMap): MistakeRecord[] {
  return Object.values(bank).sort((a, b) => {
    if (b.mistakeCount !== a.mistakeCount) {
      return b.mistakeCount - a.mistakeCount;
    }
    return b.lastMistakeAt - a.lastMistakeAt;
  });
}
