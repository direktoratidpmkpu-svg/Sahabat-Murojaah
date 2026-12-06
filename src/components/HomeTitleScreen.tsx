import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookmarkCheck,
  BookOpen,
  Database,
  Flame,
  Headphones,
  Moon,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import { JUZ_CATALOG } from '../data/juzCatalog';
import {
  ALL_SURAH_META,
  getJuzByNumber,
  getSurahListForJuz,
  isSurahBundledOffline,
} from '../data/surahRepository';
import type {
  GameLevel,
  GameMode,
  MurottalScopeId,
  ReviewPracticeMode,
} from '../game/mushafEngine';
import {
  MUROTTAL_SCOPE_OPTIONS,
  MUROTTAL_SHORT_CLIP_SECONDS,
} from '../game/tebakMurottal';
import {
  getEffectivePreferences,
  getInterfaceVisibility,
  INTERFACE_MODE_CONFIGS,
  INTERFACE_MODE_LIST,
  type DisplayPreferences,
  type InterfaceMode,
  type ResolvedTheme,
} from '../utils/arabicDisplay';
import { getEffectiveDailyStreak } from '../utils/dailyStreak';
import type { DailyTargetConfig } from '../utils/dailyTarget';
import {
  buildKidsJuz30Summary,
  isJuz30SurahNumber,
} from '../utils/kidsJuz30';
import {
  getJuzCompletionCount,
  getSurahBestStars,
  getSurahBestTimeSeconds,
  type ProgressStore,
} from '../utils/progressStorage';
import {
  formatBookmarkSavedAt,
  type ReadingBookmark,
} from '../utils/readingBookmark';
import { summarizeMistakeReview } from '../utils/reviewMistakes';
import { getSpacedRepetitionSummary } from '../utils/spacedRepetition';
import { searchSurahAndVerse } from '../utils/surahSearch';
import type { StudyPlanPreferences } from '../utils/weeklyStudyPlan';
import { AchievementsSection } from './AchievementsSection';
import { BrandEmblem } from './BrandEmblem';
import { DailyDuaSection } from './DailyDuaSection';
import { DailyDzikirWidget } from './DailyDzikirWidget';
import { DailyVerseBanner } from './DailyVerseBanner';
import { formatDuration } from './GameModals';
import { GlobalProgressSection } from './GlobalProgressSection';
import { HomeSettingsPanel } from './HomeSettingsPanel';
import { StarIcon } from './HudIcons';
import { KidsJuz30Panel } from './KidsJuz30Panel';
import { KidsProgressPanel } from './KidsProgressPanel';
import { MistakeBankSection } from './MistakeBankSection';
import { PWAInstallButton } from './PWAInstallButton';
import { SpacedRepetitionCard } from './SpacedRepetitionCard';
import { UnifiedProgressStatsCard } from './UnifiedProgressStatsCard';
import { WeeklyStudyPlanSection } from './WeeklyStudyPlanSection';

type HomeTab = 'mulai' | 'progres' | 'pengaturan';

interface HomeTitleScreenProps {
  mode: GameMode;
  isReviewModeSelected: boolean;
  reviewPracticeMode: ReviewPracticeMode;
  murottalScope: Exclude<MurottalScopeId, 'single-surah'>;
  level: GameLevel;
  selectedJuz: number;
  progress: ProgressStore;
  preferences: DisplayPreferences;
  resolvedTheme: ResolvedTheme;
  loadingSurahNumber: number | null;
  loadingReviewMistakes: boolean;
  errorMessage: string | null;
  onChangeMode: (mode: GameMode) => void;
  onSelectReviewMode: () => void;
  onChangeReviewPracticeMode: (practiceMode: ReviewPracticeMode) => void;
  onStartReviewMistakes: (practiceMode: ReviewPracticeMode) => void;
  onChangeMurottalScope: (
    scope: Exclude<MurottalScopeId, 'single-surah'>
  ) => void;
  onStartTebakMurottal: (
    scope: Exclude<MurottalScopeId, 'single-surah'>
  ) => void;
  onChangeLevel: (level: GameLevel) => void;
  onSelectJuz: (juz: number) => void;
  onStartSurah: (
    surahNumber: number,
    preferredJuz?: number,
    startAyahNumber?: number
  ) => void;
  onResumeBookmark: (bookmark: ReadingBookmark) => void;
  onClearBookmark: () => void;
  onUpdateDailyTarget: (config: DailyTargetConfig) => void;
  onUpdateStudyPlanPrefs: (prefs: StudyPlanPreferences) => void;
  onImportBackup: (
    nextProgress: ProgressStore,
    nextPreferences?: DisplayPreferences
  ) => void;
  onChangePreferences: (next: DisplayPreferences) => void;
  onChangeInterfaceMode: (mode: InterfaceMode) => void;
  onToggleTheme: () => void;
  onDismissMistake: (surahNumber: number, ayahNumber: number) => void;
  onDismissError: () => void;
}

export function HomeTitleScreen({
  mode,
  isReviewModeSelected,
  reviewPracticeMode,
  murottalScope,
  level,
  selectedJuz,
  progress,
  preferences,
  resolvedTheme,
  loadingSurahNumber,
  loadingReviewMistakes,
  errorMessage,
  onChangeMode,
  onSelectReviewMode,
  onChangeReviewPracticeMode,
  onStartReviewMistakes,
  onChangeMurottalScope,
  onStartTebakMurottal,
  onChangeLevel,
  onSelectJuz,
  onStartSurah,
  onResumeBookmark,
  onClearBookmark,
  onUpdateDailyTarget,
  onUpdateStudyPlanPrefs,
  onImportBackup,
  onChangePreferences,
  onChangeInterfaceMode,
  onToggleTheme,
  onDismissMistake,
  onDismissError,
}: HomeTitleScreenProps) {
  const [activeTab, setActiveTab] = useState<HomeTab>('mulai');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickAyahInput, setQuickAyahInput] = useState('');
  const [quickAyahError, setQuickAyahError] = useState<string | null>(null);
  const juzPickerRef = useRef<HTMLElement | null>(null);

  const handleJumpToJuz = (juz: number) => {
    setSearchQuery('');
    setQuickAyahInput('');
    setQuickAyahError(null);
    onSelectJuz(juz);
    setActiveTab('mulai');
    window.setTimeout(() => {
      juzPickerRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 50);
  };

  const activeJuzInfo = getJuzByNumber(selectedJuz);
  const juzSurahs = useMemo(
    () => getSurahListForJuz(activeJuzInfo),
    [activeJuzInfo]
  );

  const searchResult = useMemo(
    () => searchSurahAndVerse(ALL_SURAH_META, searchQuery),
    [searchQuery]
  );

  const isSearching = searchQuery.trim().length > 0;
  const visibleSurahs = isSearching ? searchResult.matchingSurahs : juzSurahs;
  const topMatchedSurah =
    isSearching && !searchResult.verseJump && visibleSurahs.length > 0
      ? visibleSurahs[0]
      : null;

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (loadingSurahNumber !== null) return;
    if (searchResult.verseJump) {
      onStartSurah(
        searchResult.verseJump.surah.number,
        undefined,
        searchResult.verseJump.ayahNumber
      );
      return;
    }
    if (!searchResult.validationError && visibleSurahs.length === 1) {
      onStartSurah(visibleSurahs[0].number);
    }
  };

  const handleQuickAyahSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!topMatchedSurah || loadingSurahNumber !== null) return;
    const trimmed = quickAyahInput.trim();
    if (!trimmed) {
      setQuickAyahError('Masukkan nomor ayat.');
      return;
    }
    if (!/^\d+$/.test(trimmed)) {
      setQuickAyahError('Nomor ayat harus berupa angka.');
      return;
    }
    const ayahNum = Number(trimmed);
    if (ayahNum < 1 || ayahNum > topMatchedSurah.numberOfAyahs) {
      setQuickAyahError(
        `Ayat harus antara 1 sampai ${topMatchedSurah.numberOfAyahs}.`
      );
      return;
    }
    setQuickAyahError(null);
    onStartSurah(topMatchedSurah.number, undefined, ayahNum);
  };

  const completedCount = useMemo(
    () => Object.keys(progress.records).length,
    [progress.records]
  );

  const mistakeSummary = useMemo(
    () => summarizeMistakeReview(progress.mistakes, 4),
    [progress.mistakes]
  );

  const srsSummary = useMemo(
    () =>
      getSpacedRepetitionSummary({
        srsSchedule: progress.srsSchedule,
        records: progress.records,
        mistakes: progress.mistakes,
      }),
    [progress.srsSchedule, progress.records, progress.mistakes]
  );

  const isBusyLoading = loadingSurahNumber !== null || loadingReviewMistakes;
  const activeDailyStreak = getEffectiveDailyStreak(progress);
  const effectivePreferences = getEffectivePreferences(preferences);
  const visibility = getInterfaceVisibility(
    preferences.interfaceMode,
    effectivePreferences.focusMode
  );
  const isKidsMode = visibility.showKidsJuz30Hub;
  const kidsSummary = useMemo(
    () => buildKidsJuz30Summary(ALL_SURAH_META, progress, mode),
    [progress, mode]
  );
  const visibleBookmark =
    progress.lastReadBookmark &&
    (!isKidsMode ||
      (progress.lastReadBookmark.juz === 30 &&
        isJuz30SurahNumber(progress.lastReadBookmark.surahNumber)))
      ? progress.lastReadBookmark
      : null;
  const activeChoiceMode = isReviewModeSelected ? reviewPracticeMode : mode;
  const level1ChoicesLabel =
    activeChoiceMode === 'tebak-arti' ? '5 Hati · 3 Pilihan' : '5 Hati · 4 Pilihan';
  const level2ChoicesLabel =
    activeChoiceMode === 'tebak-arti' ? '3 Hati · 4 Pilihan' : '3 Hati · 6 Pilihan';

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Clean 3-Zone Top Navigation Bar: Brand — 3 Home Tabs — 3-Mode Switcher & Theme */}
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2]/95 px-2.5 py-2 shadow-[0_6px_18px_rgba(32,68,38,0.07)] sm:gap-2.5 sm:px-4 sm:py-2.5 dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_6px_18px_rgba(0,0,0,0.3)]">
        {/* Zone 1: Brand wordmark */}
        <div className="order-1 flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <BrandEmblem size={28} />
          <span className="font-display text-[15px] font-extrabold tracking-tight whitespace-nowrap text-[#1A3321] sm:text-xl dark:text-[#ECF3EC]">
            Sahabat Murojaah
          </span>
        </div>

        {/* Zone 2: 3 Clean Single-Line Navigation Tabs */}
        <nav
          role="tablist"
          aria-label="Navigasi utama Beranda"
          className="order-4 flex w-full items-center gap-1 rounded-xl bg-[#EAF1E5] p-1 md:order-2 md:w-auto dark:bg-[#0F1B14]"
        >
          <button
            type="button"
            role="tab"
            id="tab-mulai"
            data-testid="home-tab-mulai"
            aria-selected={activeTab === 'mulai'}
            aria-controls="panel-mulai"
            onClick={() => setActiveTab('mulai')}
            className={`inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors md:flex-initial sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
              activeTab === 'mulai'
                ? 'bg-white text-[#1A3321] shadow-xs dark:bg-[#23372B] dark:text-white'
                : 'text-[#4B6651] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Mulai</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-progres"
            data-testid="home-tab-progres"
            aria-selected={activeTab === 'progres'}
            aria-controls="panel-progres"
            onClick={() => setActiveTab('progres')}
            className={`inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors md:flex-initial sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
              activeTab === 'progres'
                ? 'bg-white text-[#1A3321] shadow-xs dark:bg-[#23372B] dark:text-white'
                : 'text-[#4B6651] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
            }`}
          >
            {isKidsMode ? (
              <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{isKidsMode ? 'Bintangku' : 'Progres'}</span>
            {!isKidsMode && srsSummary.dueItems.length > 0 && (
              <span className="text-[11px] font-extrabold text-[#B45309] tabular-nums dark:text-[#F5B74B]">
                ({srsSummary.dueItems.length})
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            id="tab-pengaturan"
            data-testid="home-tab-pengaturan"
            aria-selected={activeTab === 'pengaturan'}
            aria-controls="panel-pengaturan"
            onClick={() => setActiveTab('pengaturan')}
            className={`inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors md:flex-initial sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
              activeTab === 'pengaturan'
                ? 'bg-white text-[#1A3321] shadow-xs dark:bg-[#23372B] dark:text-white'
                : 'text-[#4B6651] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Pengaturan</span>
          </button>
        </nav>

        {/* Zone 3a: 3-Mode Classification Switcher (Simpel | Anak | Lengkap) */}
        <div
          role="group"
          aria-label="Klasifikasi menu beranda: Simpel, Anak, atau Lengkap"
          data-testid="header-interface-mode-switcher"
          className="order-3 grid w-full grid-cols-3 items-center rounded-xl border border-[#CBE0CC] bg-[#EAF1E5] p-0.5 sm:order-2 sm:inline-flex sm:w-auto md:order-3 dark:border-[#2C4535] dark:bg-[#0F1B14]"
        >
          {INTERFACE_MODE_LIST.map((modeId) => {
            const cfg = INTERFACE_MODE_CONFIGS[modeId];
            const active = preferences.interfaceMode === modeId;
            return (
              <button
                key={modeId}
                type="button"
                data-testid={`header-interface-mode-${modeId}`}
                aria-pressed={active}
                onClick={() => onChangeInterfaceMode(modeId)}
                className={`min-h-[32px] cursor-pointer rounded-lg px-2 py-1 text-xs font-bold whitespace-nowrap transition-colors sm:px-2.5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
                  active
                    ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                    : 'text-[#4B6651] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Zone 3b: Theme Toggle + PWA Install */}
        <div className="order-2 flex shrink-0 items-center gap-1.5 sm:order-3 md:order-4">
          <button
            type="button"
            data-testid="theme-toggle-btn"
            data-theme-mode={preferences.theme}
            data-resolved-theme={resolvedTheme}
            onClick={onToggleTheme}
            aria-label={
              preferences.theme === 'auto'
                ? resolvedTheme === 'dark'
                  ? 'Tema Otomatis (Mode Malam aktif) · Ganti ke Mode Siang'
                  : 'Tema Otomatis (Mode Siang aktif) · Ganti ke Mode Malam'
                : resolvedTheme === 'dark'
                  ? 'Ganti ke Mode Siang'
                  : 'Ganti ke Mode Malam'
            }
            title={
              preferences.theme === 'auto'
                ? resolvedTheme === 'dark'
                  ? 'Tema Otomatis: Mode Malam · Klik untuk ganti ke Mode Siang'
                  : 'Tema Otomatis: Mode Siang · Klik untuk ganti ke Mode Malam'
                : resolvedTheme === 'dark'
                  ? 'Ganti ke Mode Siang'
                  : 'Ganti ke Mode Malam'
            }
            className="relative inline-flex h-[36px] w-[36px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#CBE0CC] bg-white/95 text-[#27472C] shadow-2xs transition-colors hover:bg-[#F2FAF0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] sm:h-[38px] sm:w-[38px] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#F5C563] dark:hover:bg-[#22362A]"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
            {preferences.theme === 'auto' && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#3D7F22] dark:bg-[#82D468]"
              />
            )}
          </button>

          <PWAInstallButton />
        </div>
      </header>

      {/* ==================== TAB 1: MULAI ==================== */}
      {activeTab === 'mulai' && (
        <div
          id="panel-mulai"
          role="tabpanel"
          aria-labelledby="tab-mulai"
          className="flex flex-1 flex-col"
        >
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            {/* Left Focal Column: Smart SRS / Mode Launch + Mode & Level Selectors */}
            <section
              aria-label="Pengaturan Permainan"
              className="flex flex-col justify-between rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2]/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] sm:p-6 lg:col-span-5 dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.35)]"
            >
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-balance text-[#1A3321] sm:text-[26px] dark:text-[#ECF3EC]">
                  {isKidsMode
                    ? "Murojaah Anak · Juz 30 (Juz 'Amma)"
                    : 'Murojaah Mushaf Interaktif'}
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-[#47624C] dark:text-[#A3B9A7]">
                  {isKidsMode
                    ? 'Latihan menghafal surat-surat pendek secara bertahap dengan harakat lengkap, petunjuk arti, dan kumpulkan bintang.'
                    : 'Perbaiki hafalan ayat yang sering tertukar melalui latihan susun kata, pemahaman arti, hingga tebak murottal.'}
                </p>

                {/* Saved Bookmark: Resume Last Read */}
                {visibleBookmark && (
                  <div
                    data-testid="resume-last-read-card"
                    className="mt-4 rounded-xl border border-[#DFC994] bg-gradient-to-br from-[#FFF9E8] to-[#F7FBF1] p-3.5 shadow-2xs dark:border-[#4B3F23] dark:from-[#211E14] dark:to-[#132118]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#9A5B00] dark:text-[#F5C563]">
                      <span className="inline-flex items-center gap-1.5">
                        <BookmarkCheck
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          Penanda Bacaan · Juz {visibleBookmark.juz}
                        </span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#5D6F5D] tabular-nums dark:text-[#A4BBA7]">
                          Hal. {visibleBookmark.page}
                        </span>
                        <button
                          type="button"
                          data-testid="clear-bookmark-btn"
                          onClick={onClearBookmark}
                          aria-label="Hapus penanda terakhir dibaca"
                          title="Hapus penanda"
                          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#7B8A7B] transition-colors hover:bg-[#EFE6CE] hover:text-[#1A3321] dark:text-[#8CA391] dark:hover:bg-[#2A3B30] dark:hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-base font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                          Surah {visibleBookmark.surahNameLatin} · Ayat{' '}
                          {visibleBookmark.ayahNumber}
                        </h2>
                        <p className="text-[11px] text-[#546E58] tabular-nums dark:text-[#96AE9A]">
                          {formatBookmarkSavedAt(visibleBookmark.savedAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="resume-last-read-btn"
                        disabled={loadingSurahNumber !== null}
                        onClick={() => onResumeBookmark(visibleBookmark)}
                        className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#3D7F22] px-3.5 py-1.5 text-xs font-bold whitespace-nowrap text-white shadow-[0_2px_0_#295915] hover:bg-[#336D1B] disabled:opacity-60"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>Lanjutkan</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Primary Focal Card: Review Mistakes OR Tebak Murottal OR Kids Next Surah OR Automatic Spaced Repetition */}
                {visibility.showReviewMistakesMode && isReviewModeSelected ? (
                  <div
                    data-testid="review-mistakes-card"
                    className="mt-4 rounded-xl border border-[#E8C8C4] bg-[#FFF8F6] p-4 dark:border-[#4F2D2C] dark:bg-[#1E1617]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#9E2A2B] dark:text-[#FCA5A5]">
                      <span>Mode Ulangi Kesalahan</span>
                      <span className="tabular-nums">
                        {mistakeSummary.verseCount === 0
                          ? 'Semua lancar'
                          : `${mistakeSummary.verseCount} Ayat · ${mistakeSummary.surahCount} Surat`}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <div>
                        <h2 className="font-display text-xl font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                          Latih Ayat Rawan
                        </h2>
                        <p className="text-xs text-[#5A5250] dark:text-[#B9A8A8]">
                          Hanya memuat ayat yang pernah salah dijawab dari catatan Anda.
                        </p>
                      </div>
                      <span
                        className="shrink-0 font-quran text-xl text-[#9E2A2B] dark:text-[#FCA5A5]"
                        dir="rtl"
                      >
                        مُرَاجَعَةُ الْأَخْطَاءِ
                      </span>
                    </div>

                    {mistakeSummary.verseCount === 0 ? (
                      <div
                        data-testid="review-mistakes-empty"
                        className="mt-3 flex items-start gap-2.5 rounded-lg border border-dashed border-[#D3E0D2] bg-white/80 px-3 py-2.5 text-xs leading-relaxed text-[#425E47] dark:border-[#2B4033] dark:bg-[#141E18] dark:text-[#A9C0AD]"
                      >
                        <ShieldCheck
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#3D7F22] dark:text-[#7AD458]"
                          aria-hidden="true"
                        />
                        <span>
                          Belum ada ayat yang keliru. Silakan mulai latihan surat terlebih dahulu —
                          ayat yang salah dijawab akan tersimpan secara otomatis di sini.
                        </span>
                      </div>
                    ) : (
                      <>
                        <ul
                          data-testid="review-mistakes-preview-list"
                          className="mt-3 divide-y divide-[#F0DCDA] rounded-lg border border-[#F0DCDA] bg-white/85 px-3 py-1 text-xs dark:divide-[#382324] dark:border-[#382324] dark:bg-[#161213]"
                        >
                          {mistakeSummary.previewRecords.map((item) => (
                            <li
                              key={item.key}
                              className="flex items-center justify-between gap-2 py-1.5"
                            >
                              <span className="min-w-0 truncate font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                                QS. {item.surahNameLatin} [{item.surahNumber}]:{' '}
                                {item.ayahNumber}
                              </span>
                              <span className="shrink-0 font-semibold text-[#B91C1C] tabular-nums dark:text-[#FCA5A5]">
                                {item.mistakeCount}x keliru
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div
                          className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-[#F5E7E5] p-1 dark:bg-[#2A1B1C]"
                          role="group"
                          aria-label="Format latihan ulangi kesalahan"
                        >
                          <button
                            type="button"
                            data-testid="review-style-tebak-ayat"
                            aria-pressed={reviewPracticeMode === 'tebak-ayat'}
                            onClick={() =>
                              onChangeReviewPracticeMode('tebak-ayat')
                            }
                            className={`min-h-[34px] cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                              reviewPracticeMode === 'tebak-ayat'
                                ? 'bg-white text-[#1D3523] shadow-2xs dark:bg-[#3A2426] dark:text-white'
                                : 'text-[#6B4A48] hover:text-[#1D3523] dark:text-[#C4A6A6] dark:hover:text-white'
                            }`}
                          >
                            Susun Kata
                          </button>
                          <button
                            type="button"
                            data-testid="review-style-tebak-arti"
                            aria-pressed={reviewPracticeMode === 'tebak-arti'}
                            onClick={() =>
                              onChangeReviewPracticeMode('tebak-arti')
                            }
                            className={`min-h-[34px] cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                              reviewPracticeMode === 'tebak-arti'
                                ? 'bg-white text-[#1D3523] shadow-2xs dark:bg-[#3A2426] dark:text-white'
                                : 'text-[#6B4A48] hover:text-[#1D3523] dark:text-[#C4A6A6] dark:hover:text-white'
                            }`}
                          >
                            Tebak Arti
                          </button>
                        </div>
                      </>
                    )}

                    <button
                      type="button"
                      data-testid="start-review-mistakes-btn"
                      disabled={mistakeSummary.verseCount === 0 || isBusyLoading}
                      onClick={() => onStartReviewMistakes(reviewPracticeMode)}
                      className="mt-3.5 flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-5 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_#7F1D1D] transition-all duration-150 hover:bg-[#991B1B] active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#991B1B]"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {loadingReviewMistakes
                          ? 'Memuat Ayat Kesalahan...'
                          : mistakeSummary.verseCount === 0
                            ? 'Belum Ada Ayat Kesalahan'
                            : `Mulai Ulangi Kesalahan (${mistakeSummary.verseCount} Ayat)`}
                      </span>
                    </button>
                  </div>
                ) : mode === 'tebak-murottal' ? (
                  <div
                    data-testid="tebak-murottal-card"
                    className="mt-4 rounded-xl border border-[#C6DFBF] bg-[#F3FAF0] p-4 dark:border-[#2B4734] dark:bg-[#112017]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#2D6A1A] dark:text-[#86DA68]">
                      <span className="inline-flex items-center gap-1.5">
                        <Headphones
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Latihan Hafalan Audio</span>
                      </span>
                      <span className="text-[#4E6954] tabular-nums dark:text-[#96AE9A]">
                        Klip {MUROTTAL_SHORT_CLIP_SECONDS} dtk ·{' '}
                        {level === 1 ? '8' : '10'} Soal
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <div>
                        <h2 className="font-display text-xl font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                          Tebak Murottal
                        </h2>
                        <p className="text-xs text-[#4C6551] dark:text-[#9CB3A1]">
                          Dengarkan potongan lantunan ayat, lalu tebak Surat & nomor ayatnya.
                        </p>
                      </div>
                      <span
                        className="shrink-0 font-quran text-xl text-[#2D6A1A] dark:text-[#86DA68]"
                        dir="rtl"
                      >
                        تَخْمِينُ الْمُرَتَّلِ
                      </span>
                    </div>

                    {!isKidsMode ? (
                      <>
                        <div
                          className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-[#E4EFE0] p-1 dark:bg-[#0D1912]"
                          role="group"
                          aria-label="Pilih cakupan surat Tebak Murottal"
                        >
                          {MUROTTAL_SCOPE_OPTIONS.map((opt) => {
                            const active = murottalScope === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                data-testid={`murottal-scope-${opt.id}`}
                                aria-pressed={active}
                                onClick={() => onChangeMurottalScope(opt.id)}
                                className={`min-h-[36px] cursor-pointer rounded-md px-2 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                                  active
                                    ? 'bg-white text-[#1D3523] shadow-2xs dark:bg-[#22372A] dark:text-white'
                                    : 'text-[#48634E] hover:text-[#1D3523] dark:text-[#8FA894] dark:hover:text-white'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        <p className="mt-2 text-[11px] font-medium text-[#546E58] dark:text-[#96AE9A]">
                          {MUROTTAL_SCOPE_OPTIONS.find(
                            (o) => o.id === murottalScope
                          )?.description ?? ''}{' '}
                          · Atau pilih 1 surat spesifik di panel kanan.
                        </p>
                      </>
                    ) : (
                      <p className="mt-2.5 rounded-lg border border-[#D4E6CE] bg-white/80 px-3 py-2 text-[11px] font-medium text-[#46624B] dark:border-[#243B2D] dark:bg-[#14231A] dark:text-[#9AB29E]">
                        Cakupan khusus <strong>Juz 30 (37 Surat Pendek)</strong>{' '}
                        dengan Level Mudah. Bisa juga ketuk 1 surat di peta
                        kanan.
                      </p>
                    )}

                    <button
                      type="button"
                      data-start="true"
                      data-testid="start-tebak-murottal-btn"
                      disabled={isBusyLoading}
                      onClick={() =>
                        onStartTebakMurottal(
                          isKidsMode ? 'juz-30' : murottalScope
                        )
                      }
                      className="mt-3.5 flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#3D7F22] px-5 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_#295915] transition-all duration-150 hover:bg-[#336D1B] active:translate-y-0.5 active:shadow-none disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915]"
                    >
                      <Headphones className="h-4.5 w-4.5" aria-hidden="true" />
                      <span>
                        {isKidsMode
                          ? 'Mulai Tebak Murottal Juz 30 (8 Klip)'
                          : `Mulai Tebak Murottal (${level === 1 ? '8' : '10'} Klip)`}
                      </span>
                    </button>
                  </div>
                ) : isKidsMode && kidsSummary.nextRecommendedSurah ? (
                  <div
                    data-testid="kids-next-surah-card"
                    className="mt-4 rounded-xl border border-[#C6DFBF] bg-gradient-to-br from-[#F3FAF0] to-[#FFFBF0] p-4 dark:border-[#2B4734] dark:from-[#122218] dark:to-[#1B1A13]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#2D6A1A] dark:text-[#86DA68]">
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkles
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Surat Pilihan Berikutnya</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#9A5B00] tabular-nums dark:text-[#F5C563]">
                        <StarIcon filled size={13} />
                        <span>
                          {kidsSummary.totalStars}/{kidsSummary.maxStars}
                        </span>
                      </span>
                    </div>

                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="font-display text-xl font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
                          Surah {kidsSummary.nextRecommendedSurah.nameLatin}
                        </h2>
                        <p className="text-xs text-[#4C6551] tabular-nums dark:text-[#9CB3A1]">
                          Juz 30 · {kidsSummary.nextRecommendedSurah.numberOfAyahs}{' '}
                          ayat · {kidsSummary.rankTitle}
                        </p>
                      </div>
                      <span
                        className="shrink-0 font-quran text-2xl leading-none text-[#2D6A1A] dark:text-[#86DA68]"
                        dir="rtl"
                      >
                        {kidsSummary.nextRecommendedSurah.nameArabic.replace(
                          /^سُورَةُ\s*/,
                          ''
                        )}
                      </span>
                    </div>

                    <button
                      type="button"
                      data-start="true"
                      data-testid="kids-start-recommended-btn"
                      disabled={isBusyLoading}
                      onClick={() =>
                        onStartSurah(
                          kidsSummary.nextRecommendedSurah!.number,
                          30
                        )
                      }
                      className="mt-3.5 flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#3D7F22] px-5 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_#295915] transition-all duration-150 hover:bg-[#336D1B] active:translate-y-0.5 active:shadow-none disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915]"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>
                        {loadingSurahNumber ===
                        kidsSummary.nextRecommendedSurah.number
                          ? 'Memuat Surat...'
                          : `Mulai Latihan ${kidsSummary.nextRecommendedSurah.nameLatin}`}
                      </span>
                    </button>
                  </div>
                ) : (
                  /* Automatic Spaced Repetition (SRS) Recommendation Card */
                  <SpacedRepetitionCard
                    progress={progress}
                    variant="compact"
                    disabled={isBusyLoading}
                    loadingSurahNumber={loadingSurahNumber}
                    onStartSurah={(surahNum) => onStartSurah(surahNum)}
                    onOpenProgressTab={() => setActiveTab('progres')}
                  />
                )}

                {/* Mode Selector */}
                <div className="mt-4">
                  <span className="block text-xs font-bold text-[#3D5742] dark:text-[#B9CEBC]">
                    Mode Permainan
                  </span>
                  <div
                    className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#EEF3E8] p-1 dark:bg-[#0F1B14]"
                    role="group"
                    aria-label="Pilih mode permainan"
                  >
                    <button
                      type="button"
                      data-testid="mode-tebak-ayat"
                      aria-pressed={!isReviewModeSelected && mode === 'tebak-ayat'}
                      onClick={() => onChangeMode('tebak-ayat')}
                      className={`flex min-h-[46px] cursor-pointer flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-colors ${
                        !isReviewModeSelected && mode === 'tebak-ayat'
                          ? 'bg-white text-[#1D3523] shadow-xs dark:bg-[#23372B] dark:text-white'
                          : 'text-[#4E6954] hover:text-[#1D3523] dark:text-[#8FA894] dark:hover:text-white'
                      }`}
                    >
                      <span className="text-xs font-bold whitespace-nowrap sm:text-[13px]">
                        Tebak Ayat
                      </span>
                      <span className="text-[10px] font-medium opacity-75">
                        Susun kata
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="mode-tebak-arti"
                      aria-pressed={!isReviewModeSelected && mode === 'tebak-arti'}
                      onClick={() => onChangeMode('tebak-arti')}
                      className={`flex min-h-[46px] cursor-pointer flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-colors ${
                        !isReviewModeSelected && mode === 'tebak-arti'
                          ? 'bg-white text-[#1D3523] shadow-xs dark:bg-[#23372B] dark:text-white'
                          : 'text-[#4E6954] hover:text-[#1D3523] dark:text-[#8FA894] dark:hover:text-white'
                      }`}
                    >
                      <span className="text-xs font-bold whitespace-nowrap sm:text-[13px]">
                        Tebak Arti
                      </span>
                      <span className="text-[10px] font-medium opacity-75">
                        Cocokkan arti
                      </span>
                    </button>

                    {visibility.showTimeAttackMode && (
                      <button
                        type="button"
                        data-testid="mode-tantangan-waktu"
                        aria-pressed={
                          !isReviewModeSelected && mode === 'tantangan-waktu'
                        }
                        onClick={() => onChangeMode('tantangan-waktu')}
                        className={`flex min-h-[46px] cursor-pointer flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-colors ${
                          !isReviewModeSelected && mode === 'tantangan-waktu'
                            ? 'bg-white text-[#1D3523] shadow-xs dark:bg-[#23372B] dark:text-white'
                            : 'text-[#4E6954] hover:text-[#1D3523] dark:text-[#8FA894] dark:hover:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap sm:text-[13px]">
                          <Timer
                            className="h-3.5 w-3.5 text-[#D97706] dark:text-[#F5B74B]"
                            aria-hidden="true"
                          />
                          <span>Kejar Waktu</span>
                        </span>
                        <span className="text-[10px] font-medium opacity-75">
                          Rekor cepat
                        </span>
                      </button>
                    )}

                    {visibility.showReviewMistakesMode && (
                      <button
                        type="button"
                        data-testid="mode-review-mistakes"
                        aria-pressed={isReviewModeSelected}
                        onClick={onSelectReviewMode}
                        className={`flex min-h-[46px] cursor-pointer flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-colors ${
                          isReviewModeSelected
                            ? 'bg-white text-[#991B1B] shadow-xs dark:bg-[#2E1E1F] dark:text-[#FCA5A5]'
                            : 'text-[#4E6954] hover:text-[#1D3523] dark:text-[#8FA894] dark:hover:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap sm:text-[13px]">
                          <RotateCcw
                            className="h-3.5 w-3.5 text-[#B91C1C] dark:text-[#FCA5A5]"
                            aria-hidden="true"
                          />
                          <span>Ulangi Salah</span>
                        </span>
                        <span className="text-[10px] font-medium tabular-nums opacity-80">
                          {mistakeSummary.verseCount > 0
                            ? `${mistakeSummary.verseCount} ayat rawan`
                            : '0 ayat salah'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      data-testid="mode-tebak-murottal"
                      aria-pressed={
                        !isReviewModeSelected && mode === 'tebak-murottal'
                      }
                      onClick={() => onChangeMode('tebak-murottal')}
                      className={`flex min-h-[46px] cursor-pointer items-center justify-center rounded-lg px-3 py-1.5 text-center transition-colors ${
                        visibility.showTimeAttackMode || isKidsMode
                          ? 'col-span-2 flex-row gap-2'
                          : 'flex-col'
                      } ${
                        !isReviewModeSelected && mode === 'tebak-murottal'
                          ? 'bg-white text-[#1D3523] shadow-xs dark:bg-[#23372B] dark:text-white'
                          : 'text-[#4E6954] hover:text-[#1D3523] dark:text-[#8FA894] dark:hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap sm:text-[13px]">
                        <Headphones
                          className="h-3.5 w-3.5 text-[#2D6A1A] dark:text-[#86DA68]"
                          aria-hidden="true"
                        />
                        <span>Tebak Murottal</span>
                      </span>
                      <span className="text-[10px] font-medium opacity-75">
                        {isKidsMode
                          ? '· Dengar bacaan Juz 30'
                          : visibility.showTimeAttackMode
                            ? '· Dengar klip, tebak surat & ayat'
                            : 'Tebak audio'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Level Selector (Adult modes) OR Gentle Level Info (Kids mode) */}
                {visibility.showLevelSelector ? (
                  <div className="mt-3.5">
                    <span className="block text-xs font-bold text-[#3D5742] dark:text-[#B9CEBC]">
                      Level Permainan
                    </span>
                    <div
                      className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#EEF3E8] p-1 dark:bg-[#0F1B14]"
                      role="group"
                      aria-label="Pilih level permainan"
                    >
                      <button
                        type="button"
                        aria-pressed={level === 1}
                        onClick={() => onChangeLevel(1)}
                        className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center rounded-lg px-3 py-1.5 text-center whitespace-nowrap transition-colors ${
                          level === 1
                            ? 'bg-white text-[#1D3523] shadow-xs dark:bg-[#23372B] dark:text-white'
                            : 'text-[#4E6954] hover:text-[#1D3523] dark:text-[#8FA894] dark:hover:text-white'
                        }`}
                      >
                        <span className="text-xs font-bold sm:text-sm">
                          Level 1 · Mudah
                        </span>
                        <span className="text-[10px] font-medium opacity-75">
                          {level1ChoicesLabel}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={level === 2}
                        onClick={() => onChangeLevel(2)}
                        className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center rounded-lg px-3 py-1.5 text-center whitespace-nowrap transition-colors ${
                          level === 2
                            ? 'bg-white text-[#1D3523] shadow-xs dark:bg-[#23372B] dark:text-white'
                            : 'text-[#4E6954] hover:text-[#1D3523] dark:text-[#8FA894] dark:hover:text-white'
                        }`}
                      >
                        <span className="text-xs font-bold sm:text-sm">
                          Level 2 · Hafizh
                        </span>
                        <span className="text-[10px] font-medium opacity-75">
                          {level2ChoicesLabel}
                        </span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    data-testid="kids-level-info"
                    className="mt-3.5 rounded-xl border border-[#DCE7DA] bg-[#F5F9EE] px-3.5 py-2.5 text-xs text-[#3D5742] dark:border-[#293E30] dark:bg-[#111D16] dark:text-[#B9CEBC]"
                  >
                    <span className="font-extrabold text-[#2D6A1A] dark:text-[#86DA68]">
                      Level Mudah Aktif
                    </span>{' '}
                    {mode === 'tebak-arti'
                      ? '· 5 Hati, 3 Pilihan arti ayat, dan harakat penuh.'
                      : mode === 'tebak-murottal'
                        ? '· 5 Hati, 4 Pilihan surat & ayat khusus Juz 30.'
                        : '· 5 Hati, 4 Pilihan kata, harakat penuh & petunjuk arti.'}
                  </div>
                )}
              </div>

              {/* Quiet Single-Line Status Footer (No stacked heavy cards) */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DFC8] pt-3 text-xs text-[#546B5A] tabular-nums dark:border-[#24382B] dark:text-[#96AE9A]">
                {isKidsMode ? (
                  <>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-medium">
                      <span className="inline-flex items-center gap-1">
                        <StarIcon filled size={13} />
                        <strong className="text-[#1D3523] dark:text-[#ECF3EC]">
                          {kidsSummary.totalStars}
                        </strong>
                        /{kidsSummary.maxStars} bintang
                      </span>
                      <span>
                        Juz 30:{' '}
                        <strong className="text-[#1D3523] dark:text-[#ECF3EC]">
                          {kidsSummary.completedSurahs}
                        </strong>
                        /37 surat
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid="kids-progress-shortcut"
                      onClick={() => setActiveTab('progres')}
                      className="cursor-pointer text-[11px] font-bold text-[#2D6A1A] hover:underline dark:text-[#86DA68]"
                    >
                      Lihat Bintangku
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-medium">
                      {visibility.showDailyStreak && (
                        <span className="inline-flex items-center gap-1">
                          <Flame
                            className="h-3.5 w-3.5 text-[#C96B00] dark:text-[#F5B74B]"
                            aria-hidden="true"
                          />
                          <strong className="text-[#1D3523] dark:text-[#ECF3EC]">
                            {activeDailyStreak}
                          </strong>{' '}
                          hari
                        </span>
                      )}
                      <span>
                        Tuntas{' '}
                        <strong className="text-[#1D3523] dark:text-[#ECF3EC]">
                          {completedCount}
                        </strong>{' '}
                        surat
                      </span>
                      <span>
                        Sesi{' '}
                        <strong className="text-[#1D3523] dark:text-[#ECF3EC]">
                          {progress.totalSessionsCompleted}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        data-testid="home-progress-shortcut"
                        onClick={() => setActiveTab('progres')}
                        className="cursor-pointer text-[11px] font-bold text-[#2D6A1A] hover:underline dark:text-[#86DA68]"
                      >
                        Statistik
                      </button>
                      <button
                        type="button"
                        data-testid="home-backup-shortcut"
                        onClick={() => setActiveTab('pengaturan')}
                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-[#2D6A1A] hover:underline dark:text-[#86DA68]"
                      >
                        <Database
                          className="h-3 w-3 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Cadangan</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* Right Column: Kids Juz 30 Stage Map OR Full 30-Juz Selector */}
            {visibility.showKidsJuz30Hub ? (
              <KidsJuz30Panel
                summary={kidsSummary}
                activeMode={mode}
                loadingSurahNumber={loadingSurahNumber}
                errorMessage={errorMessage}
                onStartSurah={(num, prefJuz) => onStartSurah(num, prefJuz)}
                onDismissError={onDismissError}
              />
            ) : (
              <section
                ref={juzPickerRef}
                aria-label="Pilih Juz dan Surat Al-Qur'an"
                className="flex flex-col rounded-2xl border border-[#D4E3D1] bg-white/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] lg:col-span-7 dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.35)]"
              >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                    Pilih Juz Lengkap (30 Juz)
                  </h2>
                  <p className="text-xs text-[#556D5B] dark:text-[#96AE9A]">
                    Juz {activeJuzInfo.juz}: {activeJuzInfo.summary} · Hal.{' '}
                    {activeJuzInfo.startPage}–{activeJuzInfo.endPage}
                  </p>
                </div>

                <form
                  onSubmit={handleSearchSubmit}
                  className="relative flex w-full items-center sm:w-72"
                >
                  <Search
                    className="pointer-events-none absolute left-3 h-4 w-4 text-[#6B8270] dark:text-[#829B87]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setQuickAyahInput('');
                      setQuickAyahError(null);
                    }}
                    placeholder="Cari surat / ayat (cth: Al-Balad 10, 90:10)"
                    aria-label="Cari surat atau nomor ayat Al-Qur'an"
                    data-testid="surah-verse-search-input"
                    className="h-10 w-full rounded-xl border border-[#D4E2D3] bg-[#F8FBF7] pr-8 pl-9 text-xs font-medium text-[#1D3523] placeholder:text-[#7A907F] focus:border-[#4E9626] focus:bg-white focus:outline-none dark:border-[#2C4535] dark:bg-[#111D16] dark:text-[#ECF3EC] dark:placeholder:text-[#748D79] dark:focus:border-[#6CC24A] dark:focus:bg-[#15241B]"
                  />
                  {isSearching && (
                    <button
                      type="button"
                      aria-label="Hapus pencarian"
                      onClick={() => {
                        setSearchQuery('');
                        setQuickAyahInput('');
                        setQuickAyahError(null);
                      }}
                      className="absolute right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#6B8270] hover:bg-[#EAF3E7] hover:text-[#1D3523] dark:text-[#8FA894] dark:hover:bg-[#23372B] dark:hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </form>
              </div>

              {/* Direct Verse Jump Card */}
              {searchResult.verseJump && (
                <div
                  data-testid="direct-verse-jump-card"
                  className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B8D8AB] bg-[#EFF8EA] px-3.5 py-2.5 dark:border-[#2E5434] dark:bg-[#172B1E]"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#2D6A1A] dark:text-[#86DA68]">
                      Lompat Langsung ke Mushaf
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-sm font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
                      <span>
                        QS. {searchResult.verseJump.surah.nameLatin} [
                        {searchResult.verseJump.surah.number}]:{' '}
                        {searchResult.verseJump.ayahNumber}
                      </span>
                      <span
                        className="font-quran text-base font-normal text-[#2D6A1A] dark:text-[#86DA68]"
                        dir="rtl"
                      >
                        {searchResult.verseJump.surah.nameArabic.replace(
                          /^سُورَةُ\s*/,
                          ''
                        )}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="direct-verse-jump-btn"
                    disabled={loadingSurahNumber !== null}
                    onClick={() =>
                      onStartSurah(
                        searchResult.verseJump!.surah.number,
                        undefined,
                        searchResult.verseJump!.ayahNumber
                      )
                    }
                    className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#3D7F22] px-3.5 py-2 text-xs font-bold text-white shadow-[0_2px_0_#295915] transition-colors hover:bg-[#336D1B] disabled:opacity-60"
                  >
                    <span>
                      {loadingSurahNumber === searchResult.verseJump.surah.number
                        ? 'Memuat...'
                        : `Buka Ayat ${searchResult.verseJump.ayahNumber}`}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {searchResult.validationError && (
                <div
                  role="alert"
                  data-testid="search-validation-error"
                  className="mt-3 rounded-xl border border-[#F2C6C6] bg-[#FFF4F4] px-3.5 py-2 text-xs font-semibold text-[#A61E1E] dark:border-[#6E3535] dark:bg-[#2E1717] dark:text-[#FCA5A5]"
                >
                  {searchResult.validationError}
                </div>
              )}

              {topMatchedSurah && !searchResult.validationError && (
                <form
                  onSubmit={handleQuickAyahSubmit}
                  noValidate
                  data-testid="quick-ayah-jump-form"
                  className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE7DA] bg-[#F7FBF5] px-3 py-2 dark:border-[#2A4133] dark:bg-[#121F17]"
                >
                  <label
                    htmlFor="quick-ayah-input"
                    className="text-xs font-semibold text-[#2E4A34] dark:text-[#B4C8B8]"
                  >
                    Lompat ke ayat di{' '}
                    <strong className="text-[#1A3321] dark:text-[#ECF3EC]">
                      {topMatchedSurah.nameLatin}
                    </strong>{' '}
                    (1–{topMatchedSurah.numberOfAyahs}):
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="quick-ayah-input"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={topMatchedSurah.numberOfAyahs}
                      value={quickAyahInput}
                      onChange={(e) => {
                        setQuickAyahInput(e.target.value);
                        if (quickAyahError) setQuickAyahError(null);
                      }}
                      placeholder="No. ayat"
                      className="h-8 w-24 rounded-lg border border-[#CBDCC9] bg-white px-2.5 text-xs font-bold text-[#1A3321] tabular-nums focus:border-[#4E9626] focus:outline-none dark:border-[#2C4535] dark:bg-[#16241C] dark:text-[#ECF3EC]"
                    />
                    <button
                      type="submit"
                      disabled={loadingSurahNumber !== null}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-[#3D7F22] px-3 text-xs font-bold text-white hover:bg-[#336D1B] disabled:opacity-60"
                    >
                      <span>Lompat</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                  {quickAyahError && (
                    <p
                      role="alert"
                      className="w-full text-[11px] font-semibold text-[#A61E1E] dark:text-[#FCA5A5]"
                    >
                      {quickAyahError}
                    </p>
                  )}
                </form>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#F2C6C6] bg-[#FFF4F4] px-3.5 py-2.5 text-xs font-medium text-[#A61E1E] dark:border-[#6E3535] dark:bg-[#2E1717] dark:text-[#FCA5A5]"
                >
                  <span>{errorMessage}</span>
                  <button
                    type="button"
                    onClick={onDismissError}
                    className="shrink-0 font-bold whitespace-nowrap underline hover:no-underline"
                  >
                    Tutup
                  </button>
                </div>
              )}

              {/* 30 Juz Grid */}
              <div
                className="mt-3.5 grid grid-cols-5 gap-1.5 sm:grid-cols-6"
                role="tablist"
                aria-label="Daftar 30 Juz"
              >
                {JUZ_CATALOG.map((j) => {
                  const isSelected = j.juz === selectedJuz && !searchQuery.trim();
                  const doneInJuz = getJuzCompletionCount(
                    progress,
                    j.startSurah,
                    j.endSurah,
                    mode
                  );
                  const isFeaturedOffline =
                    j.juz === 30 || j.juz === 29 || j.juz === 1;

                  return (
                    <button
                      key={j.juz}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSearchQuery('');
                        onSelectJuz(j.juz);
                      }}
                      className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 text-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
                        isSelected
                          ? 'border-[#3D7F22] bg-[#4E9626] text-white shadow-xs dark:border-[#6CC24A] dark:bg-[#3D7F22]'
                          : isFeaturedOffline
                            ? 'border-[#CDE2C8] bg-[#F4FAF1] text-[#1F3A26] hover:border-[#6BB242] hover:bg-[#EAF6E5] dark:border-[#2C4735] dark:bg-[#192B20] dark:text-[#DCEADB] dark:hover:border-[#57AE34] dark:hover:bg-[#203628]'
                            : 'border-[#E2EBE1] bg-[#FAFDF9] text-[#354E3B] hover:border-[#9CC88B] hover:bg-[#F3FAF0] dark:border-[#24372B] dark:bg-[#121F17] dark:text-[#B4C8B8] dark:hover:border-[#41684D] dark:hover:bg-[#192A20]'
                      }`}
                    >
                      <span className="text-xs leading-tight font-extrabold tabular-nums">
                        Juz {j.juz}
                      </span>
                      <span
                        className={`mt-0.5 max-w-full truncate text-[10px] leading-tight ${
                          isSelected
                            ? 'text-white/90'
                            : 'text-[#627B67] dark:text-[#869E8B]'
                        }`}
                      >
                        {doneInJuz > 0
                          ? `${doneInJuz} selesai`
                          : j.juz === 30
                            ? '37 surat'
                            : `Hal ${j.startPage}`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Surah List */}
              <div className="mt-4 flex flex-1 flex-col">
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#38523E] dark:text-[#B9CEBC]">
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-[#3D7F22] dark:text-[#7AD458]" />
                    {searchQuery.trim()
                      ? `Hasil Pencarian (${visibleSurahs.length} surat)`
                      : `Daftar Surat Juz ${activeJuzInfo.juz} (${visibleSurahs.length} surat)`}
                  </span>
                  <span className="font-medium text-[#607965] dark:text-[#8FA894]">
                    Pilih surat untuk mulai
                  </span>
                </div>

                {visibleSurahs.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#D3E0D2] bg-[#F9FCF8] p-8 text-center dark:border-[#2A4133] dark:bg-[#121F17]">
                    <Sparkles className="h-6 w-6 text-[#6B8B6F] dark:text-[#86DA68]" />
                    <p className="mt-2 text-sm font-semibold text-[#2E4834] dark:text-[#DCEADB]">
                      Surat tidak ditemukan
                    </p>
                    <p className="mt-0.5 text-xs text-[#647B68] dark:text-[#8FA894]">
                      Silakan cari nama surat lain seperti Al-Balad, Al-Ikhlas, atau Al-Mulk.
                    </p>
                  </div>
                ) : (
                  <div className="grid max-h-[340px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {visibleSurahs.map((surah) => {
                      const offlineReady = isSurahBundledOffline(surah.number);
                      const bestStars = getSurahBestStars(
                        progress,
                        surah.number,
                        mode
                      );
                      const bestTime =
                        mode === 'tantangan-waktu'
                          ? getSurahBestTimeSeconds(progress, surah.number, mode)
                          : null;
                      const isLoading = loadingSurahNumber === surah.number;

                      return (
                        <button
                          key={surah.number}
                          type="button"
                          disabled={loadingSurahNumber !== null}
                          onClick={() =>
                            onStartSurah(
                              surah.number,
                              searchQuery.trim() ? undefined : activeJuzInfo.juz
                            )
                          }
                          className="group flex min-h-[60px] cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-[#DCE7DA] bg-[#FCFDFB] px-3.5 py-2.5 text-left transition-all duration-150 hover:border-[#4E9626] hover:bg-[#F3FAF0] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] dark:border-[#263B2F] dark:bg-[#121E17] dark:hover:border-[#6CC24A] dark:hover:bg-[#192B20]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF4E6] text-xs font-bold text-[#2D6A1A] tabular-nums transition-colors group-hover:bg-[#4E9626] group-hover:text-white dark:bg-[#1E3325] dark:text-[#86DA68] dark:group-hover:bg-[#4E9626] dark:group-hover:text-white">
                              {surah.number}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                                {isLoading ? 'Memuat...' : surah.nameLatin}
                              </div>
                              <div className="truncate text-[11px] font-medium text-[#5A725E] tabular-nums dark:text-[#8FA894]">
                                {surah.numberOfAyahs} ayat ·{' '}
                                {offlineReady ? 'Offline' : 'Online'}
                                {bestTime !== null
                                  ? ` · Rekor ${formatDuration(bestTime)}`
                                  : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-col items-end gap-0.5">
                            <span
                              className="font-quran text-lg leading-none text-[#2F6A1B] dark:text-[#86DA68]"
                              dir="rtl"
                            >
                              {surah.nameArabic.replace(/^سُورَةُ\s*/, '')}
                            </span>
                            {bestStars > 0 && (
                              <span
                                className="flex items-center gap-0.5"
                                aria-label={`${bestStars} bintang`}
                              >
                                {[1, 2, 3].map((s) => (
                                  <StarIcon
                                    key={s}
                                    filled={s <= bestStars}
                                    size={12}
                                  />
                                ))}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              </section>
            )}
          </div>

          {/* Peaceful Daily Inspiration Below the Primary Play Workspace */}
          {(visibility.showDailyVerseBanner ||
            visibility.showDailyDua ||
            visibility.showDailyDzikir) && (
            <div className="mt-6 space-y-4">
              {visibility.showDailyDzikir && (
                <DailyDzikirWidget preferences={effectivePreferences} />
              )}
              {visibility.showDailyDua && (
                <DailyDuaSection preferences={effectivePreferences} />
              )}
              {visibility.showDailyVerseBanner && (
                <DailyVerseBanner
                  preferences={effectivePreferences}
                  onPracticeSurah={(surahNumber, startAyah) =>
                    onStartSurah(surahNumber, undefined, startAyah)
                  }
                  disabled={loadingSurahNumber !== null}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: PROGRES / BINTANGKU ==================== */}
      {activeTab === 'progres' && (
        <div
          id="panel-progres"
          role="tabpanel"
          aria-labelledby="tab-progres"
          className="space-y-6"
        >
          {visibility.showKidsProgressView ? (
            <KidsProgressPanel
              summary={kidsSummary}
              loadingSurahNumber={loadingSurahNumber}
              onStartSurah={(surahNum, prefJuz) =>
                onStartSurah(surahNum, prefJuz)
              }
            />
          ) : (
            <>
              {/* Compact Summary Card for Mode Simpel */}
              {preferences.interfaceMode === 'simple' && (
                <section
                  data-testid="simple-progress-summary"
                  aria-label="Ringkasan Progres Mode Simpel"
                  className="rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2]/95 p-5 shadow-[0_12px_28px_rgba(32,68,38,0.08)] dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_12px_28px_rgba(0,0,0,0.3)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
                        Ringkasan Murojaah (Mode Simpel)
                      </h2>
                      <p className="mt-0.5 text-xs text-[#546E58] dark:text-[#96AE9A]">
                        Menampilkan ringkasan inti dan jadwal pengulangan otomatis tanpa grafik penuh.
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="simple-progress-open-full-btn"
                      onClick={() => onChangeInterfaceMode('full')}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#B8D8AB] bg-white px-3.5 py-1.5 text-xs font-bold whitespace-nowrap text-[#2D6A1A] transition-colors hover:bg-[#EFF8EA] dark:border-[#2E5434] dark:bg-[#1B2C22] dark:text-[#86DA68] dark:hover:bg-[#23382B]"
                    >
                      <span>Buka Statistik Lengkap</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl border border-[#E5DEC6] bg-white px-3 py-3 text-center dark:border-[#2A4133] dark:bg-[#111D16]">
                      <div className="text-[11px] font-semibold text-[#5E7463] dark:text-[#8FA894]">
                        Surat Tuntas
                      </div>
                      <div className="mt-0.5 font-display text-xl font-extrabold text-[#2D6A1A] tabular-nums dark:text-[#86DA68]">
                        {completedCount}/114
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#E5DEC6] bg-white px-3 py-3 text-center dark:border-[#2A4133] dark:bg-[#111D16]">
                      <div className="text-[11px] font-semibold text-[#5E7463] dark:text-[#8FA894]">
                        Sesi Selesai
                      </div>
                      <div className="mt-0.5 font-display text-xl font-extrabold text-[#1A3321] tabular-nums dark:text-[#ECF3EC]">
                        {progress.totalSessionsCompleted}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#E5DEC6] bg-white px-3 py-3 text-center dark:border-[#2A4133] dark:bg-[#111D16]">
                      <div className="text-[11px] font-semibold text-[#5E7463] dark:text-[#8FA894]">
                        Ayat Rawan
                      </div>
                      <div className="mt-0.5 font-display text-xl font-extrabold text-[#1A3321] tabular-nums dark:text-[#ECF3EC]">
                        {mistakeSummary.verseCount}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Unified Weekly Stats Card (Streak + Target + 7-Day Charts) */}
              {(visibility.showWeeklyChart || visibility.showDailyTarget) && (
                <UnifiedProgressStatsCard
                  progress={progress}
                  theme={resolvedTheme}
                  onSaveTarget={onUpdateDailyTarget}
                />
              )}

              {/* Full Spaced Repetition (SRS) Review Schedule */}
              {visibility.showSpacedRepetition && (
                <SpacedRepetitionCard
                  progress={progress}
                  variant="full"
                  disabled={isBusyLoading}
                  loadingSurahNumber={loadingSurahNumber}
                  onStartSurah={(surahNum) => onStartSurah(surahNum)}
                />
              )}

              {/* Global 30 Juz Mastery Visualization */}
              {visibility.showGlobalProgress && (
                <GlobalProgressSection
                  progress={progress}
                  selectedJuz={selectedJuz}
                  theme={resolvedTheme}
                  onJumpToJuz={handleJumpToJuz}
                />
              )}

              {/* Mistake Bank */}
              {visibility.showMistakeBank && (
                <MistakeBankSection
                  mistakes={progress.mistakes}
                  harakatMode={preferences.harakatMode}
                  disabled={isBusyLoading}
                  onPracticeAllMistakes={() =>
                    onStartReviewMistakes(reviewPracticeMode)
                  }
                  onPracticeAyah={(surahNum, ayahNum) =>
                    onStartSurah(surahNum, undefined, ayahNum)
                  }
                  onMarkMastered={onDismissMistake}
                />
              )}

              {/* Weekly Study Plan */}
              {visibility.showStudyPlan && (
                <WeeklyStudyPlanSection
                  progress={progress}
                  disabled={loadingSurahNumber !== null}
                  onUpdateStudyPlanPrefs={onUpdateStudyPlanPrefs}
                  onStartTask={(surahNum, juzNum, startAyah) =>
                    onStartSurah(surahNum, juzNum, startAyah)
                  }
                />
              )}

              {/* Achievements */}
              {visibility.showAchievements && (
                <AchievementsSection progress={progress} />
              )}
            </>
          )}
        </div>
      )}

      {/* ==================== TAB 3: PENGATURAN ==================== */}
      {activeTab === 'pengaturan' && (
        <div
          id="panel-pengaturan"
          role="tabpanel"
          aria-labelledby="tab-pengaturan"
        >
          <HomeSettingsPanel
            preferences={preferences}
            resolvedTheme={resolvedTheme}
            progress={progress}
            onChangePreferences={onChangePreferences}
            onChangeInterfaceMode={onChangeInterfaceMode}
            onUpdateDailyTarget={onUpdateDailyTarget}
            onImportBackup={onImportBackup}
          />
        </div>
      )}
    </main>
  );
}
