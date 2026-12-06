import type {
  GameLevel,
  GameMode,
  MushafGameState,
} from '../game/mushafEngine';

export interface ReadingBookmark {
  surahNumber: number;
  surahNameLatin: string;
  surahNameArabic: string;
  page: number;
  ayahNumber: number;
  juz: number;
  mode: GameMode;
  level: GameLevel;
  savedAt: number;
}

const VALID_MODES: readonly GameMode[] = [
  'tebak-ayat',
  'tebak-arti',
  'tantangan-waktu',
  'tebak-murottal',
];

export function normalizeReadingBookmark(
  input: unknown
): ReadingBookmark | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return null;
  }
  const raw = input as Partial<ReadingBookmark>;
  const surahNumber =
    typeof raw.surahNumber === 'number' && Number.isFinite(raw.surahNumber)
      ? Math.floor(raw.surahNumber)
      : 0;
  const page =
    typeof raw.page === 'number' && Number.isFinite(raw.page)
      ? Math.floor(raw.page)
      : 0;
  const ayahNumber =
    typeof raw.ayahNumber === 'number' && Number.isFinite(raw.ayahNumber)
      ? Math.floor(raw.ayahNumber)
      : 0;
  const juz =
    typeof raw.juz === 'number' && Number.isFinite(raw.juz)
      ? Math.floor(raw.juz)
      : 0;
  const surahNameLatin =
    typeof raw.surahNameLatin === 'string' ? raw.surahNameLatin.trim() : '';
  const surahNameArabic =
    typeof raw.surahNameArabic === 'string' ? raw.surahNameArabic.trim() : '';

  if (
    surahNumber < 1 ||
    surahNumber > 114 ||
    page < 1 ||
    page > 604 ||
    ayahNumber < 1 ||
    juz < 1 ||
    juz > 30 ||
    !surahNameLatin
  ) {
    return null;
  }

  const mode: GameMode = VALID_MODES.includes(raw.mode as GameMode)
    ? (raw.mode as GameMode)
    : 'tebak-ayat';
  const level: GameLevel = raw.level === 2 ? 2 : 1;
  const savedAt =
    typeof raw.savedAt === 'number' && Number.isFinite(raw.savedAt) && raw.savedAt > 0
      ? raw.savedAt
      : Date.now();

  return {
    surahNumber,
    surahNameLatin,
    surahNameArabic,
    page,
    ayahNumber,
    juz,
    mode,
    level,
    savedAt,
  };
}

export function getActiveGameLocation(game: MushafGameState): {
  page: number;
  ayahNumber: number;
  juz: number;
} {
  const activeAyah =
    game.ayahs[game.currentAyahIndex] ?? game.ayahs[0] ?? game.surah.ayahs[0];
  const page =
    game.selectedPage ?? activeAyah?.page ?? game.surah.startPage ?? 1;
  const ayahNumber = activeAyah?.numberInSurah ?? 1;
  const juz = activeAyah?.juz ?? game.surah.juz ?? 30;
  return { page, ayahNumber, juz };
}

export function createBookmarkFromGame(
  game: MushafGameState,
  now: number = Date.now()
): ReadingBookmark {
  const loc = getActiveGameLocation(game);
  return {
    surahNumber: game.surah.number,
    surahNameLatin: game.surah.nameLatin,
    surahNameArabic: game.surah.nameArabic,
    page: loc.page,
    ayahNumber: loc.ayahNumber,
    juz: loc.juz,
    mode: game.mode,
    level: game.level,
    savedAt: now,
  };
}

export function isCurrentPageBookmarked(
  bookmark: ReadingBookmark | null,
  game: MushafGameState
): boolean {
  if (!bookmark) return false;
  const loc = getActiveGameLocation(game);
  return (
    bookmark.surahNumber === game.surah.number &&
    bookmark.page === loc.page &&
    bookmark.ayahNumber === loc.ayahNumber
  );
}

const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatBookmarkSavedAt(
  savedAt: number,
  now: number = Date.now()
): string {
  const diffMs = Math.max(0, now - savedAt);
  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 1) return 'Baru saja';
  if (diffMinutes < 60) return `${diffMinutes} mnt lalu`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const d = new Date(savedAt);
  return `${d.getDate()} ${SHORT_MONTHS_ID[d.getMonth()]}`;
}
