import {
  ArrowLeft,
  Bookmark,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Sun,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  isWordBasedMode,
  type MushafGameState,
} from '../game/mushafEngine';
import {
  getEffectivePreferences,
  getSessionVisibility,
  type DisplayPreferences,
  type ResolvedTheme,
} from '../utils/arabicDisplay';
import { DisplaySettingsPopover } from './DisplaySettingsPopover';
import { HeartPip } from './HudIcons';

interface GameHudProps {
  game: MushafGameState;
  muted: boolean;
  preferences: DisplayPreferences;
  resolvedTheme: ResolvedTheme;
  isBookmarked: boolean;
  bookmarkNotice: string | null;
  onToggleBookmark: () => void;
  onChangePreferences: (next: DisplayPreferences) => void;
  onToggleTheme: () => void;
  onToggleZenMode: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onBackHome: () => void;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function GameHud({
  game,
  muted,
  preferences,
  resolvedTheme,
  isBookmarked,
  bookmarkNotice,
  onToggleBookmark,
  onChangePreferences,
  onToggleTheme,
  onToggleZenMode,
  onToggleMute,
  onPause,
  onBackHome,
}: GameHudProps) {
  const wordBased = isWordBasedMode(game.mode);
  const isReviewMistakes = game.sessionKind === 'review-mistakes';
  const isMurottalQuiz = game.sessionKind === 'murottal-quiz';
  const totalSteps = wordBased ? game.tokens.length : game.ayahs.length;
  const completedSteps = wordBased
    ? Math.min(game.currentTokenIndex, game.tokens.length)
    : isMurottalQuiz
      ? Math.min(game.correctCount, game.ayahs.length)
      : Math.min(game.currentAyahIndex, game.ayahs.length);
  const progressPct =
    totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  const activePage = game.selectedPage ?? game.surah.startPage;
  const effectivePrefs = getEffectivePreferences(preferences);
  const isKidsMode = preferences.interfaceMode === 'kids';
  const backHomeAriaLabel = isKidsMode
    ? 'Kembali ke peta Juz 30'
    : 'Kembali ke daftar Juz dan Surat';
  const sessionVis = getSessionVisibility(
    effectivePrefs.focusMode,
    effectivePrefs.zenMode
  );
  const isTimeAttack =
    game.mode === 'tantangan-waktu' && game.timeRemainingSeconds !== null;
  const timeLeft = game.timeRemainingSeconds ?? 0;
  const isTimeCritical = isTimeAttack && timeLeft <= 8;
  const isTimeLow = isTimeAttack && timeLeft > 8 && timeLeft <= 15;

  if (!sessionVis.showFullHud) {
    return (
      <div
        data-testid="zen-mode-bar"
        className="mx-auto flex w-full max-w-4xl shrink-0 items-center justify-between gap-3 px-3 pt-2.5 pb-1 sm:px-4"
        role="region"
        aria-label="Kontrol Zen Mode"
      >
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onBackHome();
          }}
          aria-label={backHomeAriaLabel}
          title="Kembali ke Beranda"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#D4E2D3]/80 bg-white/75 text-[#3A5640] opacity-75 transition-all hover:bg-white hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] dark:border-[#2A4133]/80 dark:bg-[#16241C]/75 dark:text-[#B9CEBC] dark:hover:bg-[#1E3126]"
        >
          <ArrowLeft className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 text-center">
          <span className="truncate text-xs font-semibold text-[#48634E] tabular-nums opacity-80 sm:text-[13px] dark:text-[#A3B9A7]">
            {isMurottalQuiz
              ? `Tebak Murottal · ${game.murottalMeta?.scopeLabel ?? 'Juz 30'}`
              : isReviewMistakes
                ? `Ulangi Kesalahan · ${game.ayahs.length} Ayat`
                : `Surah ${game.surah.nameLatin} · Hal. ${activePage}`}
          </span>
          {isTimeAttack && (
            <span
              data-testid="speed-timer"
              aria-label={`Sisa waktu ${timeLeft} detik`}
              className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums ${
                isTimeCritical
                  ? 'text-[#B71C1C] dark:text-[#FCA5A5]'
                  : 'text-[#3B5942] dark:text-[#A3B9A7]'
              }`}
            >
              <Timer className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{formatCountdown(timeLeft)}</span>
            </span>
          )}
        </div>

        <button
          type="button"
          tabIndex={-1}
          data-testid="zen-mode-exit-btn"
          aria-pressed="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleZenMode();
          }}
          aria-label="Keluar dari Zen Mode"
          title="Keluar dari Zen Mode (Z)"
          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C9DEC6]/90 bg-white/80 px-3 text-xs font-bold whitespace-nowrap text-[#27472C] opacity-80 transition-all hover:border-[#4E9626] hover:bg-white hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] dark:border-[#2C4535]/90 dark:bg-[#19281F]/80 dark:text-[#CBE3CF] dark:hover:border-[#6CC24A] dark:hover:bg-[#22362A]"
        >
          <Minimize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Keluar Zen</span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="game-hud-bar"
      className="mx-auto flex w-full max-w-4xl shrink-0 flex-wrap items-center justify-between gap-x-1.5 gap-y-1.5 px-2.5 pt-2 pb-1 sm:flex-nowrap sm:gap-4 sm:px-4 sm:pt-3 sm:pb-2"
      role="region"
      aria-label="Status Permainan"
    >
      {/* Left: Back + Vitality Hearts + Optional Speed Timer */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={onBackHome}
          aria-label={backHomeAriaLabel}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#CBE0CC] bg-white/95 text-[#27472C] shadow-xs transition-colors hover:bg-[#F2FAF0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] sm:h-10 sm:w-10 dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#D9EAD8] dark:hover:bg-[#22362A]"
        >
          <ArrowLeft className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
        </button>

        {sessionVis.showHearts && (
          <div
            className="flex h-9 items-center gap-1 rounded-xl border border-[#D4E4D3] bg-white/90 px-2 sm:h-10 sm:px-2.5 dark:border-[#2C4535] dark:bg-[#19281F]/95"
            aria-label={`Sisa nyawa ${game.hearts} dari ${game.maxHearts}`}
            data-testid="hearts-display"
          >
            {/* Compact single-heart badge on narrow mobile screens to preserve Mushaf vertical space */}
            <span className="flex items-center sm:hidden">
              <HeartPip
                filled={game.hearts > 0}
                cracked={game.hearts < game.maxHearts && game.mistakeCount > 0}
              />
            </span>
            {/* Full 5-heart strip on tablet/desktop */}
            <span className="hidden items-center gap-1 sm:flex">
              {Array.from({ length: game.maxHearts }).map((_, idx) => (
                <HeartPip
                  key={idx}
                  filled={idx < game.hearts}
                  cracked={idx === game.hearts && game.mistakeCount > 0}
                />
              ))}
            </span>
            <span className="text-xs font-bold text-[#3C5242] tabular-nums dark:text-[#C5D8C8]">
              {game.hearts}/{game.maxHearts}
            </span>
          </div>
        )}

        {isTimeAttack && (
          <div
            data-testid="speed-timer"
            aria-label={`Sisa waktu ${timeLeft} detik`}
            className={`flex h-9 items-center gap-1 rounded-xl border px-2 text-xs font-extrabold tabular-nums transition-colors sm:h-10 sm:px-2.5 ${
              isTimeCritical
                ? 'border-[#E53935] bg-[#FFEBEE] text-[#B71C1C] dark:border-[#EF5350] dark:bg-[#3A1919] dark:text-[#FCA5A5]'
                : isTimeLow
                  ? 'border-[#E09112] bg-[#FFF8E1] text-[#9A5B00] dark:border-[#D97706] dark:bg-[#332611] dark:text-[#FCD34D]'
                  : 'border-[#C9DEC6] bg-white/95 text-[#2D6A1A] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#86DA68]'
            }`}
          >
            <Timer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{formatCountdown(timeLeft)}</span>
          </div>
        )}
      </div>

      {/* Center: Progress bar & score (or calm Surah title in Focus Mode) */}
      {sessionVis.showProgressBar ? (
        <div className="order-3 flex w-full flex-col gap-1 sm:order-2 sm:w-auto sm:flex-1 sm:max-w-md">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#304A36] sm:text-xs dark:text-[#B8CEBC]">
            <span className="tabular-nums">
              {completedSteps}/{totalSteps}{' '}
              {wordBased ? 'kata' : isMurottalQuiz ? 'soal' : 'ayat'}
            </span>
            {sessionVis.showScoreAndStreak && (
              <span
                data-testid="hud-score-streak"
                className="tabular-nums text-[#2D6A1A] dark:text-[#86DA68]"
              >
                Skor {game.score}
                {game.streak >= 2 ? ` · Beruntun ${game.streak}x` : ''}
              </span>
            )}
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-[#D2E6CE] sm:h-2.5 dark:bg-[#223529]"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Kemajuan murojaah"
          >
            <div
              className="h-full origin-left rounded-full bg-[#529B29] transition-transform duration-200 dark:bg-[#6CC24A]"
              style={{
                transform: `scaleX(${Math.max(0.02, progressPct / 100)})`,
              }}
            />
          </div>
        </div>
      ) : (
        <div
          data-testid="focus-mode-header"
          className="order-2 flex min-w-0 flex-1 items-center justify-center px-2 text-center"
        >
          <span className="truncate text-xs font-bold text-[#27472C] tabular-nums sm:text-sm dark:text-[#D9EAD8]">
            {isMurottalQuiz
              ? `Tebak Murottal · ${game.murottalMeta?.scopeLabel ?? 'Juz 30'}`
              : isReviewMistakes
                ? `Ulangi Kesalahan · ${game.ayahs.length} Ayat`
                : `${game.surah.nameLatin} · Hal. ${activePage}`}
          </span>
        </div>
      )}

      {/* Right: Surah & Page + Bookmark/Theme/Display/Audio/Pause */}
      <div className="order-2 flex shrink-0 items-center gap-1 sm:order-3 sm:gap-1.5">
        {sessionVis.showHudSecondaryButtons && (
          <div className="hidden text-right leading-tight md:block">
            <div className="text-xs font-bold whitespace-nowrap text-[#1D3523] dark:text-[#ECF3EC]">
              {isMurottalQuiz
                ? `Tebak Murottal · ${game.murottalMeta?.scopeLabel ?? 'Juz 30'}`
                : isReviewMistakes
                  ? `Ulangi Kesalahan · ${game.ayahs.length} ayat`
                  : `${game.surah.nameLatin} · hal. ${activePage}`}
            </div>
            <div
              className="font-quran text-sm text-[#3F7B22] dark:text-[#86DA68]"
              dir="rtl"
            >
              {isMurottalQuiz ? 'تَخْمِينُ الْمُرَتَّلِ' : game.surah.nameArabic}
            </div>
          </div>
        )}

        {!isReviewMistakes && !isMurottalQuiz && (
          <div className="relative">
          <button
            type="button"
            tabIndex={-1}
            data-testid="bookmark-page-btn"
            aria-pressed={isBookmarked}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleBookmark();
            }}
            aria-label={
              isBookmarked
                ? `Halaman ${activePage} ditandai, klik untuk menghapus penanda`
                : `Tandai halaman ${activePage} sebagai terakhir dibaca`
            }
            title={
              isBookmarked
                ? `Halaman ${activePage} ditandai (B)`
                : `Tandai halaman ${activePage} (B)`
            }
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] sm:h-10 sm:w-10 ${
              isBookmarked
                ? 'border-[#E0A938] bg-[#FFF8E6] text-[#B45309] hover:bg-[#FEF0C7] dark:border-[#9E6E1E] dark:bg-[#2F2411] dark:text-[#F5C563] dark:hover:bg-[#3A2D15]'
                : 'border-[#CBE0CC] bg-white/95 text-[#27472C] hover:bg-[#F2FAF0] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#D9EAD8] dark:hover:bg-[#22362A]'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 sm:h-4.5 sm:w-4.5 ${isBookmarked ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>

          {bookmarkNotice && (
            <div
              role="status"
              aria-live="polite"
              data-testid="bookmark-feedback"
              className="pointer-events-none absolute top-full right-0 z-30 mt-1.5 rounded-lg border border-[#D8C798] bg-[#1F3524] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[#FDFBF2] shadow-md dark:border-[#3D5946] dark:bg-[#0D1912] dark:text-[#ECF3EC]"
            >
              {bookmarkNotice}
            </div>
          )}
        </div>
        )}

        {sessionVis.showHudSecondaryButtons && (
          <button
            type="button"
            tabIndex={-1}
            data-theme-mode={preferences.theme}
            data-resolved-theme={resolvedTheme}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleTheme();
            }}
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
            className="relative hidden h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#CBE0CC] bg-white/95 text-[#27472C] transition-colors hover:bg-[#F2FAF0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] sm:flex dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#F5C563] dark:hover:bg-[#22362A]"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4.5 w-4.5" />
            ) : (
              <Moon className="h-4.5 w-4.5" />
            )}
            {preferences.theme === 'auto' && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#3D7F22] dark:bg-[#82D468]"
              />
            )}
          </button>
        )}

        {preferences.interfaceMode !== 'kids' && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="zen-mode-toggle-btn"
            aria-pressed="false"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleZenMode();
            }}
            aria-label="Aktifkan Zen Mode"
            title="Aktifkan Zen Mode (Z)"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#CBE0CC] bg-white/95 text-xs font-bold whitespace-nowrap text-[#27472C] transition-colors hover:border-[#4E9626] hover:bg-[#F2FAF0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] sm:h-10 sm:w-auto sm:px-2.5 dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#D9EAD8] dark:hover:border-[#6CC24A] dark:hover:bg-[#22362A]"
          >
            <Maximize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Zen</span>
          </button>
        )}

        <DisplaySettingsPopover
          preferences={preferences}
          resolvedTheme={resolvedTheme}
          onChange={onChangePreferences}
          compactTrigger
        />

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Nyalakan efek suara' : 'Matikan efek suara'}
          title={muted ? 'Nyalakan efek suara (M)' : 'Matikan efek suara (M)'}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#CBE0CC] bg-white/95 text-[#27472C] transition-colors hover:bg-[#F2FAF0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] sm:h-10 sm:w-10 dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#D9EAD8] dark:hover:bg-[#22362A]"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          ) : (
            <Volume2 className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          aria-label="Jeda permainan"
          title="Jeda permainan (Esc)"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#CBE0CC] bg-white/95 text-[#27472C] transition-colors hover:bg-[#F2FAF0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] sm:h-10 sm:w-10 dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#D9EAD8] dark:hover:bg-[#22362A]"
        >
          <Pause className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
        </button>
      </div>
    </div>
  );
}
