import { useEffect, useMemo, useRef } from 'react';
import { Layers } from 'lucide-react';
import {
  BASMALAH_TEXT,
  isWordBasedMode,
  toArabicDigits,
  type MushafGameState,
} from '../game/mushafEngine';
import {
  formatArabicForDisplay,
  getArabicFontScale,
  getMushafStyleConfig,
  getSessionVisibility,
  type DisplayPreferences,
} from '../utils/arabicDisplay';
import { CLEAN_STREAK_TO_MASTER } from '../utils/mistakeBank';
import { buildSurahOverviewHeatmap } from '../utils/mushafOverview';
import type { ProgressStore } from '../utils/progressStorage';
import { AyahRosette } from './HudIcons';
import { MushafOverviewOverlay } from './MushafOverviewOverlay';

interface MushafBoardProps {
  game: MushafGameState;
  progress: ProgressStore;
  sessionMistakeKeys: ReadonlySet<string>;
  preferences: DisplayPreferences;
  isOverviewOpen: boolean;
  onToggleOverview: () => void;
  onJumpToAyah: (ayahNumber: number) => void;
  onSelectPage: (page: number) => void;
}

export function MushafBoard({
  game,
  progress,
  sessionMistakeKeys,
  preferences,
  isOverviewOpen,
  onToggleOverview,
  onJumpToAyah,
  onSelectPage,
}: MushafBoardProps) {
  const activeSlotRef = useRef<HTMLSpanElement | null>(null);
  const isReviewMistakes = game.sessionKind === 'review-mistakes';
  const showBasmalah =
    !isReviewMistakes &&
    game.surah.number !== 1 &&
    game.surah.number !== 9 &&
    game.ayahs[0]?.numberInSurah === 1;

  const activePage = game.selectedPage ?? game.surah.startPage;
  const wordBased = isWordBasedMode(game.mode);
  const mushafStyleConfig = getMushafStyleConfig(preferences.mushafStyle);
  const scale = getArabicFontScale(
    preferences.arabicFontSize,
    preferences.mushafStyle
  );
  const sessionVis = getSessionVisibility(
    preferences.focusMode,
    preferences.zenMode
  );

  // Keep the active golden cursor slot smoothly scrolled into view inside tall pages
  useEffect(() => {
    if (activeSlotRef.current) {
      activeSlotRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      });
    }
  }, [game.currentTokenIndex, game.currentAyahIndex, game.mode]);

  // Group word tokens by ayahIndex (collision-free even when cross-surah verses share ayah numbers)
  const tokensByAyahIndex = new Map<number, typeof game.tokens>();
  for (const token of game.tokens) {
    const arr = tokensByAyahIndex.get(token.ayahIndex) ?? [];
    arr.push(token);
    tokensByAyahIndex.set(token.ayahIndex, arr);
  }

  const overviewHeatmap = useMemo(
    () => buildSurahOverviewHeatmap(game, progress, sessionMistakeKeys),
    [game, progress, sessionMistakeKeys]
  );

  const modeLabel = isReviewMistakes
    ? 'Ulangi Kesalahan'
    : game.mode === 'tebak-ayat'
      ? 'Mode Tebak Ayat'
      : game.mode === 'tantangan-waktu'
        ? 'Tantangan Waktu'
        : 'Mode Tebak Arti';

  return (
    <section
      aria-label={`Halaman Mushaf ${game.surah.nameLatin}`}
      className={`mx-auto flex min-h-0 w-full flex-1 flex-col px-3 sm:px-4 ${
        sessionVis.isZenMode
          ? 'max-w-4xl py-1.5 sm:py-2'
          : 'max-w-3xl py-1 sm:py-1.5'
      }`}
    >
      {/* Top Mushaf Utility Bar: Multi-page Switcher (or Surah Progress) + Overview Heatmap Toggle */}
      {sessionVis.showMushafUtilityBar && (
        <div
          data-testid="mushaf-utility-bar"
          className="mb-1.5 flex shrink-0 items-center justify-between gap-2"
        >
          {game.availablePages.length > 1 ? (
            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="mr-0.5 text-xs font-semibold whitespace-nowrap text-[#3C5640] dark:text-[#A9C0AD]">
                Halaman:
              </span>
              {game.availablePages.map((pg) => {
                const isSelected = pg === activePage;
                return (
                  <button
                    key={pg}
                    type="button"
                    onClick={() => onSelectPage(pg)}
                    className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap tabular-nums transition-colors ${
                      isSelected
                        ? 'bg-[#3D7F22] text-white'
                        : 'border border-[#C9DEC9] bg-white/85 text-[#2D4B32] hover:bg-white dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#C5D8C8] dark:hover:bg-[#23372B]'
                    }`}
                  >
                    Hal. {pg}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="min-w-0 truncate text-xs font-semibold text-[#3C5640] tabular-nums dark:text-[#A9C0AD]">
              {sessionVis.showSurahMetaBadges ? (
                <>
                  <span className="font-bold text-[#1D3523] dark:text-[#ECF3EC]">
                    {game.surah.nameLatin}
                  </span>
                  <span className="mx-1.5 opacity-60" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    Peta {overviewHeatmap.summary.coveragePercent}% (
                    {overviewHeatmap.summary.coveredCount}/
                    {overviewHeatmap.summary.totalAyahs} ayat)
                  </span>
                </>
              ) : (
                <span>{game.surah.nameLatin}</span>
              )}
            </div>
          )}

          <button
            type="button"
            tabIndex={-1}
            data-testid="mushaf-overview-toggle"
            aria-pressed={isOverviewOpen}
            title="Peta Penguasaan Ayat (O)"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleOverview();
            }}
            className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
              isOverviewOpen
                ? 'border-[#2D6A1A] bg-[#3D7F22] text-white shadow-2xs dark:border-[#6CC24A] dark:bg-[#4E9626]'
                : 'border-[#C9DEC9] bg-white/95 text-[#27472C] hover:bg-[#F2FAF0] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#D9EAD8] dark:hover:bg-[#22362A]'
            }`}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isOverviewOpen ? 'Tutup Overview' : 'Overview'}</span>
          </button>
        </div>
      )}

      {/* Authentic Warm Parchment / Indo-Pak Framed / Tranquil Night Mushaf Sheet */}
      <div
        data-testid="mushaf-sheet"
        data-mushaf-style={preferences.mushafStyle}
        data-session-kind={game.sessionKind}
        data-overview-open={isOverviewOpen ? 'true' : 'false'}
        className={`relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border shadow-[0_14px_34px_rgba(32,68,38,0.12)] transition-colors dark:shadow-[0_14px_34px_rgba(0,0,0,0.4)] ${mushafStyleConfig.sheetFrameClass}`}
      >
        {isOverviewOpen && (
          <MushafOverviewOverlay
            game={game}
            heatmap={overviewHeatmap}
            preferences={preferences}
            onClose={onToggleOverview}
            onJumpToAyah={onJumpToAyah}
          />
        )}
        <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-5">
          {/* Surah Header Ribbon */}
          <div
            className={`relative mb-2.5 flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-white shadow-xs transition-colors sm:px-4 sm:py-3 ${mushafStyleConfig.surahBannerClass} ${
              sessionVis.showSurahMetaBadges ? 'justify-between' : 'justify-center'
            }`}
          >
            {sessionVis.showSurahMetaBadges && (
              <span
                data-testid="mushaf-surah-meta"
                className="text-[11px] font-semibold whitespace-nowrap text-white/90 tabular-nums sm:text-xs"
              >
                {isReviewMistakes ? (
                  <>
                    <span className="hidden sm:inline">Ulangi Kesalahan · </span>
                    {game.ayahs.length} Ayat
                  </>
                ) : (
                  `${game.surah.revelationType} · ${game.surah.ayahs.length} Ayat`
                )}
              </span>
            )}
            <h1
              className={`py-0.5 text-[21px] leading-[1.45] font-normal tracking-normal text-white sm:text-[27px] ${mushafStyleConfig.fontClass}`}
              dir="rtl"
            >
              {formatArabicForDisplay(
                game.surah.nameArabic,
                'full',
                preferences.mushafStyle
              )}
            </h1>
            {sessionVis.showSurahMetaBadges && (
              <span className="text-[11px] font-semibold whitespace-nowrap text-white/90 tabular-nums sm:text-xs">
                {isReviewMistakes
                  ? game.surah.revelationType
                  : `Juz ${game.surah.juz}`}
              </span>
            )}
          </div>

          {/* Basmalah */}
          {showBasmalah && (
            <div
              dir="rtl"
              className={`mb-2.5 shrink-0 border-b border-dashed border-[#E4DBBF] pb-2 text-center leading-[1.7] text-[#2C3E2E] dark:border-[#293E30] dark:text-[#E5DFCD] ${mushafStyleConfig.fontClass} ${scale.basmalahText}`}
            >
              {formatArabicForDisplay(
                BASMALAH_TEXT,
                preferences.harakatMode,
                preferences.mushafStyle
              )}
            </div>
          )}

          {/* Scrollable RTL Mushaf Text Body */}
          <div
            dir="rtl"
            className={`min-h-0 flex-1 overflow-y-auto rounded-xl px-3.5 py-3 transition-colors sm:px-7 sm:py-4 ${mushafStyleConfig.surfaceClass} ${mushafStyleConfig.bodyBorderClass}`}
            style={
              isReviewMistakes
                ? undefined
                : { backgroundSize: `100% ${scale.ruledRowHeight}` }
            }
          >
            {isReviewMistakes ? (
              <div
                data-testid="mushaf-arabic-body"
                data-mushaf-style={preferences.mushafStyle}
                className="divide-y divide-[#E7DEC3]/85 dark:divide-[#24392C]"
              >
                {game.ayahs.map((ayah, ayahIdx) => {
                  const ayahTokens = tokensByAyahIndex.get(ayahIdx) ?? [];
                  const lastTokenInAyah = ayahTokens[ayahTokens.length - 1];
                  const isAyahCompleted = wordBased
                    ? lastTokenInAyah !== undefined &&
                      game.currentTokenIndex > lastTokenInAyah.globalIndex
                    : ayahIdx < game.currentAyahIndex;
                  const isAyahActive = wordBased
                    ? ayahTokens.some(
                        (t) => t.globalIndex === game.currentTokenIndex
                      ) && game.status === 'playing'
                    : ayahIdx === game.currentAyahIndex &&
                      game.status === 'playing';
                  const srcNum = ayah.sourceSurahNumber ?? game.surah.number;
                  const srcLatin =
                    ayah.sourceSurahNameLatin ?? `Surah ${srcNum}`;

                  return (
                    <div
                      key={`${srcNum}-${ayah.numberInSurah}-${ayahIdx}`}
                      data-testid={`review-verse-${srcNum}-${ayah.numberInSurah}`}
                      className="py-3 first:pt-1 last:pb-1"
                    >
                      {/* Quiet unboxed verse source header (LTR) */}
                      <div
                        dir="ltr"
                        className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#5C6E5F] tabular-nums dark:text-[#96AE9A]"
                      >
                        <span
                          className={
                            isAyahActive
                              ? 'font-extrabold text-[#1A3321] dark:text-[#ECF3EC]'
                              : isAyahCompleted
                                ? 'font-bold text-[#2D6A1A] dark:text-[#86DA68]'
                                : ''
                          }
                        >
                          QS. {srcLatin} [{srcNum}]: {ayah.numberInSurah}
                        </span>
                        <span>
                          {ayah.mistakeCount
                            ? `${ayah.mistakeCount}x keliru`
                            : 'Perlu diulang'}
                          {ayah.masteredStreak && ayah.masteredStreak > 0
                            ? ` · ${ayah.masteredStreak}/${CLEAN_STREAK_TO_MASTER} lancar`
                            : ''}
                          {' · '}Hal. {ayah.page}
                        </span>
                      </div>

                      {wordBased ? (
                        <p
                          className={`text-right text-[#1A281E] dark:text-[#F3EFE2] ${mushafStyleConfig.fontClass} ${scale.mushafText}`}
                        >
                          {ayahTokens.map((token) => {
                            const displayWord = formatArabicForDisplay(
                              token.text,
                              preferences.harakatMode,
                              preferences.mushafStyle
                            );
                            const isRevealed =
                              token.globalIndex < game.currentTokenIndex;
                            const isJustRevealed =
                              token.globalIndex === game.currentTokenIndex - 1 &&
                              game.lastFeedback?.type !== 'wrong';
                            const isCurrent =
                              token.globalIndex === game.currentTokenIndex &&
                              game.status === 'playing';

                            if (isRevealed) {
                              return (
                                <span
                                  key={token.id}
                                  className={`${mushafStyleConfig.wordGapClass} inline-block text-[#19281D] dark:text-[#F3EFE2] ${
                                    isJustRevealed
                                      ? 'animate-word-pop text-[#2D6A1A] dark:text-[#86DA68]'
                                      : ''
                                  }`}
                                >
                                  {displayWord}
                                </span>
                              );
                            }

                            if (isCurrent) {
                              return (
                                <span
                                  key={token.id}
                                  ref={activeSlotRef}
                                  data-testid="active-word-slot"
                                  aria-label="Posisi kata berikutnya"
                                  className={`animate-slot-pulse ${mushafStyleConfig.wordGapClass} inline-flex min-w-[3.2rem] items-center justify-center rounded-lg border-2 border-[#D9820B] bg-[#F7B932] px-2.5 align-middle text-transparent select-none dark:border-[#F5B74B] dark:bg-[#B87A14]`}
                                  style={{ height: scale.slotHeight }}
                                >
                                  {displayWord}
                                </span>
                              );
                            }

                            return (
                              <span
                                key={token.id}
                                aria-hidden="true"
                                className={`${mushafStyleConfig.wordGapClass} inline-block rounded-md border-b-2 border-dashed border-[#D3C7A7] bg-[#F3EDD9]/75 px-1.5 text-transparent select-none dark:border-[#395240] dark:bg-[#1B2D22]/85`}
                                style={{
                                  lineHeight: scale.placeholderLineHeight,
                                }}
                              >
                                {displayWord}
                              </span>
                            );
                          })}
                          <AyahRosette
                            number={ayah.numberInSurah}
                            completed={isAyahCompleted}
                            active={isAyahActive}
                          />
                        </p>
                      ) : (
                        <p
                          className={`text-right text-[#1A281E] dark:text-[#F3EFE2] ${mushafStyleConfig.fontClass} ${scale.mushafText}`}
                        >
                          <span
                            ref={isAyahActive ? activeSlotRef : undefined}
                            data-testid={
                              isAyahActive ? 'active-ayah-slot' : undefined
                            }
                            className={`inline rounded-lg px-1.5 py-0.5 transition-colors duration-200 ${
                              isAyahActive
                                ? 'bg-[#FEF0C3] text-[#172419] ring-2 ring-[#E09112] dark:bg-[#3A2D12] dark:text-[#FFF8E1] dark:ring-[#F5B74B]'
                                : isAyahCompleted
                                  ? 'text-[#214B18] dark:text-[#9BE382]'
                                  : 'text-[#9BA292] dark:text-[#5B7261]'
                            }`}
                          >
                            {formatArabicForDisplay(
                              ayah.text,
                              preferences.harakatMode,
                              preferences.mushafStyle
                            )}
                            <AyahRosette
                              number={ayah.numberInSurah}
                              completed={isAyahCompleted}
                              active={isAyahActive}
                            />
                          </span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : wordBased ? (
              <p
                data-testid="mushaf-arabic-body"
                data-mushaf-style={preferences.mushafStyle}
                className={`text-right text-[#1A281E] dark:text-[#F3EFE2] ${mushafStyleConfig.fontClass} ${scale.mushafText}`}
              >
                {game.ayahs.map((ayah, ayahIdx) => {
                  const ayahTokens = tokensByAyahIndex.get(ayahIdx) ?? [];
                  const lastTokenInAyah = ayahTokens[ayahTokens.length - 1];
                  const isAyahCompleted =
                    lastTokenInAyah !== undefined &&
                    game.currentTokenIndex > lastTokenInAyah.globalIndex;
                  const isAyahActive = ayahTokens.some(
                    (t) => t.globalIndex === game.currentTokenIndex
                  );

                  return (
                    <span key={`${ayah.numberInSurah}-${ayahIdx}`} className="inline">
                      {ayahTokens.map((token) => {
                        const displayWord = formatArabicForDisplay(
                          token.text,
                          preferences.harakatMode,
                          preferences.mushafStyle
                        );
                        const isRevealed =
                          token.globalIndex < game.currentTokenIndex;
                        const isJustRevealed =
                          token.globalIndex === game.currentTokenIndex - 1 &&
                          game.lastFeedback?.type !== 'wrong';
                        const isCurrent =
                          token.globalIndex === game.currentTokenIndex &&
                          game.status === 'playing';

                        if (isRevealed) {
                          return (
                            <span
                              key={token.id}
                              className={`${mushafStyleConfig.wordGapClass} inline-block text-[#19281D] dark:text-[#F3EFE2] ${
                                isJustRevealed
                                  ? 'animate-word-pop text-[#2D6A1A] dark:text-[#86DA68]'
                                  : ''
                              }`}
                            >
                              {displayWord}
                            </span>
                          );
                        }

                        if (isCurrent) {
                          return (
                            <span
                              key={token.id}
                              ref={activeSlotRef}
                              data-testid="active-word-slot"
                              aria-label="Posisi kata berikutnya"
                              className={`animate-slot-pulse ${mushafStyleConfig.wordGapClass} inline-flex min-w-[3.2rem] items-center justify-center rounded-lg border-2 border-[#D9820B] bg-[#F7B932] px-2.5 align-middle text-transparent select-none dark:border-[#F5B74B] dark:bg-[#B87A14]`}
                              style={{ height: scale.slotHeight }}
                            >
                              {displayWord}
                            </span>
                          );
                        }

                        // Upcoming spatial placeholder preserving authentic line layout
                        return (
                          <span
                            key={token.id}
                            aria-hidden="true"
                            className={`${mushafStyleConfig.wordGapClass} inline-block rounded-md border-b-2 border-dashed border-[#D3C7A7] bg-[#F3EDD9]/75 px-1.5 text-transparent select-none dark:border-[#395240] dark:bg-[#1B2D22]/85`}
                            style={{ lineHeight: scale.placeholderLineHeight }}
                          >
                            {displayWord}
                          </span>
                        );
                      })}
                      <AyahRosette
                        number={ayah.numberInSurah}
                        completed={isAyahCompleted}
                        active={isAyahActive}
                      />
                    </span>
                  );
                })}
              </p>
            ) : (
              /* Mode Tebak Arti: Highlight active verse right in its Mushaf position */
              <p
                data-testid="mushaf-arabic-body"
                data-mushaf-style={preferences.mushafStyle}
                className={`text-right text-[#1A281E] dark:text-[#F3EFE2] ${mushafStyleConfig.fontClass} ${scale.mushafText}`}
              >
                {game.ayahs.map((ayah, idx) => {
                  const isCompleted = idx < game.currentAyahIndex;
                  const isCurrent =
                    idx === game.currentAyahIndex && game.status === 'playing';
                  return (
                    <span
                      key={`${ayah.numberInSurah}-${idx}`}
                      ref={isCurrent ? activeSlotRef : undefined}
                      data-testid={isCurrent ? 'active-ayah-slot' : undefined}
                      className={`inline rounded-lg px-1.5 py-0.5 transition-colors duration-200 ${
                        isCurrent
                          ? 'bg-[#FEF0C3] text-[#172419] ring-2 ring-[#E09112] dark:bg-[#3A2D12] dark:text-[#FFF8E1] dark:ring-[#F5B74B]'
                          : isCompleted
                            ? 'text-[#214B18] dark:text-[#9BE382]'
                            : 'text-[#9BA292] dark:text-[#5B7261]'
                      }`}
                    >
                      {formatArabicForDisplay(
                        ayah.text,
                        preferences.harakatMode,
                        preferences.mushafStyle
                      )}
                      <AyahRosette
                        number={ayah.numberInSurah}
                        completed={isCompleted}
                        active={isCurrent}
                      />
                    </span>
                  );
                })}
              </p>
            )}
          </div>

          {/* Mushaf Bottom Page Number / Review Progress */}
          <div
            className={`mt-2.5 flex items-center gap-2 text-xs font-medium text-[#7A7157] dark:text-[#96AE9A] ${
              sessionVis.showSurahMetaBadges ? 'justify-between' : 'justify-center'
            }`}
          >
            {sessionVis.showSurahMetaBadges && (
              <span
                data-testid="mushaf-mode-footer"
                className="min-w-0 truncate"
              >
                {modeLabel} · L{game.level} · {mushafStyleConfig.shortLabel}
                {preferences.harakatMode === 'minimal' ? ' · Tanpa Harakat' : ''}
              </span>
            )}
            <span
              className={`shrink-0 text-base text-[#5C533D] dark:text-[#D5CEB8] ${mushafStyleConfig.fontClass}`}
              dir="rtl"
            >
              {isReviewMistakes
                ? `${toArabicDigits(Math.min(game.currentAyahIndex + 1, game.ayahs.length))} / ${toArabicDigits(game.ayahs.length)}`
                : toArabicDigits(activePage)}
            </span>
            {sessionVis.showSurahMetaBadges && (
              <span className="shrink-0 whitespace-nowrap tabular-nums">
                {isReviewMistakes
                  ? `${Math.min(game.currentAyahIndex + 1, game.ayahs.length)}/${game.ayahs.length} Ayat`
                  : `Hal. ${activePage}`}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
