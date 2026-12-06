export type ResolvedTheme = 'light' | 'dark';
export type ThemeMode = 'auto' | 'light' | 'dark';
export type ArabicFontSize = 'sm' | 'md' | 'lg';
export type HarakatMode = 'full' | 'minimal';
export type MushafStyle = 'uthmani' | 'indopak';
export type InterfaceMode = 'simple' | 'kids' | 'full';

export type JuzScope = 'all' | 'juz30';

export interface InterfaceModeConfig {
  id: InterfaceMode;
  label: string;
  shortLabel: string;
  subtitle: string;
  juzScope: JuzScope;
  lockedLevel: 1 | null;
  forceFullHarakat: boolean;
}

export const INTERFACE_MODE_LIST: readonly InterfaceMode[] = [
  'simple',
  'kids',
  'full',
] as const;

export const INTERFACE_MODE_CONFIGS: Record<
  InterfaceMode,
  InterfaceModeConfig
> = {
  simple: {
    id: 'simple',
    label: 'Mode Simpel',
    shortLabel: 'Simpel',
    subtitle: 'Fokus murojaah inti 30 Juz',
    juzScope: 'all',
    lockedLevel: null,
    forceFullHarakat: false,
  },
  kids: {
    id: 'kids',
    label: 'Mode Anak',
    shortLabel: 'Anak',
    subtitle: 'Khusus Juz 30 · bertahap & ramah anak',
    juzScope: 'juz30',
    lockedLevel: 1,
    forceFullHarakat: true,
  },
  full: {
    id: 'full',
    label: 'Mode Lengkap',
    shortLabel: 'Lengkap',
    subtitle: '30 Juz, statistik, rencana & lencana',
    juzScope: 'all',
    lockedLevel: null,
    forceFullHarakat: false,
  },
};

export const AUTO_THEME_LIGHT_START_HOUR = 6;
export const AUTO_THEME_DARK_START_HOUR = 18;

export function getThemeForLocalTime(now: Date = new Date()): ResolvedTheme {
  const hour = now.getHours();
  return hour >= AUTO_THEME_LIGHT_START_HOUR &&
    hour < AUTO_THEME_DARK_START_HOUR
    ? 'light'
    : 'dark';
}

export function resolveThemeMode(
  theme: ThemeMode,
  now: Date = new Date()
): ResolvedTheme {
  if (theme === 'light' || theme === 'dark') {
    return theme;
  }
  return getThemeForLocalTime(now);
}

export function getMsUntilNextThemeTransition(now: Date = new Date()): number {
  const hour = now.getHours();
  const nextBoundary = new Date(now.getTime());

  if (hour < AUTO_THEME_LIGHT_START_HOUR) {
    nextBoundary.setHours(AUTO_THEME_LIGHT_START_HOUR, 0, 0, 0);
  } else if (hour < AUTO_THEME_DARK_START_HOUR) {
    nextBoundary.setHours(AUTO_THEME_DARK_START_HOUR, 0, 0, 0);
  } else {
    nextBoundary.setDate(nextBoundary.getDate() + 1);
    nextBoundary.setHours(AUTO_THEME_LIGHT_START_HOUR, 0, 0, 0);
  }

  return Math.max(1000, nextBoundary.getTime() - now.getTime());
}

export function formatAutoThemeStatus(resolved: ResolvedTheme): string {
  return resolved === 'dark'
    ? 'Mengikuti waktu lokal: Mode Malam aktif (18.00–05.59). Otomatis beralih ke Siang pukul 06.00.'
    : 'Mengikuti waktu lokal: Mode Siang aktif (06.00–17.59). Otomatis beralih ke Malam pukul 18.00.';
}

export interface DisplayPreferences {
  theme: ThemeMode;
  arabicFontSize: ArabicFontSize;
  harakatMode: HarakatMode;
  mushafStyle: MushafStyle;
  autoPlayMurottal: boolean;
  interfaceMode: InterfaceMode;
  focusMode: boolean;
  zenMode: boolean;
  reflectiveMode: boolean;
}

export const DEFAULT_PREFERENCES: DisplayPreferences = {
  theme: 'auto',
  arabicFontSize: 'md',
  harakatMode: 'full',
  mushafStyle: 'uthmani',
  autoPlayMurottal: false,
  interfaceMode: 'full',
  focusMode: false,
  zenMode: false,
  reflectiveMode: false,
};

export interface InterfaceVisibility {
  interfaceMode: InterfaceMode;
  juzScope: JuzScope;
  showJuzSelector: boolean;
  showKidsJuz30Hub: boolean;
  showKidsProgressView: boolean;
  showLevelSelector: boolean;
  showReviewMistakesMode: boolean;
  showSpacedRepetition: boolean;
  showDailyVerseBanner: boolean;
  showDailyDua: boolean;
  showDailyDzikir: boolean;
  showTimeAttackMode: boolean;
  showDailyStreak: boolean;
  showDailyTarget: boolean;
  showStudyPlan: boolean;
  showMistakeBank: boolean;
  showGlobalProgress: boolean;
  showWeeklyChart: boolean;
  showAchievements: boolean;
  showAdvancedSettings: boolean;
}

export function getInterfaceVisibility(
  interfaceMode: InterfaceMode,
  focusMode = false
): InterfaceVisibility {
  const isFull = interfaceMode === 'full';
  const isKids = interfaceMode === 'kids';
  return {
    interfaceMode,
    juzScope: isKids ? 'juz30' : 'all',
    showJuzSelector: !isKids,
    showKidsJuz30Hub: isKids,
    showKidsProgressView: isKids,
    showLevelSelector: !isKids,
    showReviewMistakesMode: !isKids,
    showSpacedRepetition: !isKids,
    showDailyVerseBanner: isFull,
    showDailyDua: isFull || isKids,
    showDailyDzikir: (isFull || isKids) && !focusMode,
    showTimeAttackMode: isFull,
    showDailyStreak: (isFull || isKids) && !focusMode,
    showDailyTarget: isFull && !focusMode,
    showStudyPlan: isFull,
    showMistakeBank: isFull,
    showGlobalProgress: isFull && !focusMode,
    showWeeklyChart: isFull && !focusMode,
    showAchievements: isFull && !focusMode,
    showAdvancedSettings: !isKids,
  };
}

export interface SessionVisibility {
  isZenMode: boolean;
  showFullHud: boolean;
  showHearts: boolean;
  showProgressBar: boolean;
  showScoreAndStreak: boolean;
  showHudSecondaryButtons: boolean;
  showMushafUtilityBar: boolean;
  showSurahMetaBadges: boolean;
  showHintButton: boolean;
  showChoiceHeaderStrip: boolean;
  showChoiceHotkeys: boolean;
  showGamifiedFeedback: boolean;
  showOutcomeAwards: boolean;
}

export function getSessionVisibility(
  focusMode: boolean,
  zenMode = false
): SessionVisibility {
  const calm = focusMode || zenMode;
  return {
    isZenMode: zenMode,
    showFullHud: !zenMode,
    showHearts: !calm,
    showProgressBar: !calm,
    showScoreAndStreak: !calm,
    showHudSecondaryButtons: !calm,
    showMushafUtilityBar: !zenMode,
    showSurahMetaBadges: !calm,
    showHintButton: !zenMode,
    showChoiceHeaderStrip: !zenMode,
    showChoiceHotkeys: !calm,
    showGamifiedFeedback: !calm,
    showOutcomeAwards: !calm,
  };
}

export function resolveGameModeForInterface<T extends string>(
  currentMode: T,
  interfaceMode: InterfaceMode
): T {
  if (
    (interfaceMode === 'simple' || interfaceMode === 'kids') &&
    currentMode === 'tantangan-waktu'
  ) {
    return 'tebak-ayat' as T;
  }
  return currentMode;
}

export function resolveLevelForInterface<T extends 1 | 2>(
  currentLevel: T,
  interfaceMode: InterfaceMode
): 1 | 2 {
  const locked = INTERFACE_MODE_CONFIGS[interfaceMode].lockedLevel;
  return locked ?? currentLevel;
}

export function resolveJuzForInterface(
  currentJuz: number,
  interfaceMode: InterfaceMode
): number {
  if (INTERFACE_MODE_CONFIGS[interfaceMode].juzScope === 'juz30') {
    return 30;
  }
  return currentJuz;
}

export function resolveMurottalScopeForInterface<T extends string>(
  currentScope: T,
  interfaceMode: InterfaceMode
): T {
  if (INTERFACE_MODE_CONFIGS[interfaceMode].juzScope === 'juz30') {
    return 'juz-30' as T;
  }
  return currentScope;
}

export function getEffectivePreferences(
  prefs: DisplayPreferences
): DisplayPreferences {
  if (prefs.interfaceMode === 'kids') {
    return {
      ...prefs,
      harakatMode: 'full',
      focusMode: false,
      zenMode: false,
      reflectiveMode: false,
    };
  }
  return prefs;
}

const PREFS_STORAGE_KEY = 'alquran_play_prefs_v1';

/**
 * Strips Quranic tashkeel / harakat marks for Hafizh reading practice
 * while preserving all Arabic base letters, alef/hamza carriers, and word spaces.
 */
const HARAKAT_REGEX =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED]/g;

export interface MushafStyleConfig {
  id: MushafStyle;
  label: string;
  shortLabel: string;
  subtitle: string;
  fontClass: string;
  surfaceClass: string;
  sheetFrameClass: string;
  bodyBorderClass: string;
  surahBannerClass: string;
  wordGapClass: string;
}

export function getMushafStyleConfig(style: MushafStyle): MushafStyleConfig {
  if (style === 'indopak') {
    return {
      id: 'indopak',
      label: 'Mushaf Indo-Pak',
      shortLabel: 'Indo-Pak',
      subtitle: 'Naskh tegas & lapang',
      fontClass: 'font-quran-indopak',
      surfaceClass: 'mushaf-indopak-surface',
      sheetFrameClass:
        'border-[#B8CBB2] bg-[#FAFDF7] dark:border-[#394A34] dark:bg-[#132219]',
      bodyBorderClass:
        'border-[3px] border-double border-[#92B08A] dark:border-[#4A6146]',
      surahBannerClass:
        'border border-[#C9A857]/75 bg-[#2A6824] dark:border-[#9E7D34]/75 dark:bg-[#1E4A1B]',
      wordGapClass: 'ml-2.5',
    };
  }

  return {
    id: 'uthmani',
    label: 'Rasm Utsmani',
    shortLabel: 'Utsmani',
    subtitle: 'Gaya Mushaf Madinah',
    fontClass: 'font-quran-uthmani',
    surfaceClass: 'mushaf-ruled-surface',
    sheetFrameClass:
      'border-[#DFD5B7] bg-[#FDFBF2] dark:border-[#2A4133] dark:bg-[#16241C]',
    bodyBorderClass: 'border border-[#EDE5CE] dark:border-[#263B2F]',
    surahBannerClass: 'bg-[#4E9626] dark:bg-[#295A1F]',
    wordGapClass: 'ml-2',
  };
}

export function formatArabicForDisplay(
  text: string,
  harakatMode: HarakatMode,
  mushafStyle: MushafStyle = 'uthmani'
): string {
  if (harakatMode === 'minimal') {
    // Normalize Alef Wasla (ٱ) to standard Alef (ا) when stripping diacritics for clean legibility
    return text
      .replace(HARAKAT_REGEX, '')
      .replace(/\u0671/g, 'ا')
      .replace(/\s+/g, ' ')
      .trim();
  }

  if (mushafStyle === 'indopak') {
    // Adapt Uthmani Quranic sukun (ۡ) to semicircular Naskh sukun (ْ) and Alef Wasla (ٱ) to standard Alef (ا)
    return text
      .replace(/\u06E1/g, '\u0652')
      .replace(/\u0671/g, 'ا')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return text;
}

export interface ArabicFontScaleClasses {
  mushafText: string;
  ruledRowHeight: string;
  slotHeight: string;
  placeholderLineHeight: string;
  choiceText: string;
  basmalahText: string;
  dailyVerseText: string;
}

export function getArabicFontScale(
  size: ArabicFontSize,
  mushafStyle: MushafStyle = 'uthmani'
): ArabicFontScaleClasses {
  const isIndoPak = mushafStyle === 'indopak';

  switch (size) {
    case 'sm':
      return isIndoPak
        ? {
            mushafText: 'text-[27px] leading-[3.35rem] sm:text-[31px]',
            ruledRowHeight: '3.35rem',
            slotHeight: '2.15rem',
            placeholderLineHeight: '1.75rem',
            choiceText: 'text-[25px] sm:text-[28px]',
            basmalahText: 'text-[24px] sm:text-[28px]',
            dailyVerseText: 'text-[24px] sm:text-[28px]',
          }
        : {
            mushafText: 'text-[22px] leading-[3.1rem] sm:text-[26px]',
            ruledRowHeight: '3.1rem',
            slotHeight: '2.05rem',
            placeholderLineHeight: '1.65rem',
            choiceText: 'text-[21px] sm:text-[23px]',
            basmalahText: 'text-[19px] sm:text-[23px]',
            dailyVerseText: 'text-[20px] sm:text-[23px]',
          };
    case 'lg':
      return isIndoPak
        ? {
            mushafText: 'text-[37px] leading-[4.55rem] sm:text-[43px]',
            ruledRowHeight: '4.55rem',
            slotHeight: '2.9rem',
            placeholderLineHeight: '2.4rem',
            choiceText: 'text-[33px] sm:text-[37px]',
            basmalahText: 'text-[30px] sm:text-[36px]',
            dailyVerseText: 'text-[31px] sm:text-[36px]',
          }
        : {
            mushafText: 'text-[31px] leading-[4.25rem] sm:text-[37px]',
            ruledRowHeight: '4.25rem',
            slotHeight: '2.75rem',
            placeholderLineHeight: '2.25rem',
            choiceText: 'text-[28px] sm:text-[31px]',
            basmalahText: 'text-[24px] sm:text-[30px]',
            dailyVerseText: 'text-[26px] sm:text-[30px]',
          };
    case 'md':
    default:
      return isIndoPak
        ? {
            mushafText: 'text-[32px] leading-[3.9rem] sm:text-[37px]',
            ruledRowHeight: '3.9rem',
            slotHeight: '2.5rem',
            placeholderLineHeight: '2.05rem',
            choiceText: 'text-[29px] sm:text-[32px]',
            basmalahText: 'text-[27px] sm:text-[32px]',
            dailyVerseText: 'text-[28px] sm:text-[32px]',
          }
        : {
            mushafText: 'text-[26px] leading-[3.6rem] sm:text-[31px]',
            ruledRowHeight: '3.6rem',
            slotHeight: '2.35rem',
            placeholderLineHeight: '1.9rem',
            choiceText: 'text-[24px] sm:text-[26px]',
            basmalahText: 'text-[21px] sm:text-[26px]',
            dailyVerseText: 'text-[23px] sm:text-[26px]',
          };
  }
}

export function normalizePreferences(input: unknown): DisplayPreferences {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_PREFERENCES };
  }
  const raw = input as Partial<DisplayPreferences>;
  return {
    theme:
      raw.theme === 'dark' || raw.theme === 'light' || raw.theme === 'auto'
        ? raw.theme
        : DEFAULT_PREFERENCES.theme,
    arabicFontSize:
      raw.arabicFontSize === 'sm' || raw.arabicFontSize === 'lg'
        ? raw.arabicFontSize
        : 'md',
    harakatMode: raw.harakatMode === 'minimal' ? 'minimal' : 'full',
    mushafStyle: raw.mushafStyle === 'indopak' ? 'indopak' : 'uthmani',
    autoPlayMurottal: Boolean(raw.autoPlayMurottal),
    interfaceMode:
      raw.interfaceMode === 'simple' ||
      raw.interfaceMode === 'kids' ||
      raw.interfaceMode === 'full'
        ? raw.interfaceMode
        : DEFAULT_PREFERENCES.interfaceMode,
    focusMode: Boolean(raw.focusMode),
    zenMode: Boolean(raw.zenMode),
    reflectiveMode: Boolean(raw.reflectiveMode),
  };
}

export function loadPreferences(): DisplayPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    return normalizePreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: DisplayPreferences): DisplayPreferences {
  const normalized = normalizePreferences(prefs);
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage write errors
  }
  return normalized;
}
