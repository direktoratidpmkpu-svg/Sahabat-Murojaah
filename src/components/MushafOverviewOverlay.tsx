import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  Compass,
  Eye,
  EyeOff,
  Play,
  X,
} from 'lucide-react';
import {
  BASMALAH_TEXT,
  type MushafGameState,
} from '../game/mushafEngine';
import {
  formatArabicForDisplay,
  getArabicFontScale,
  getMushafStyleConfig,
  type DisplayPreferences,
} from '../utils/arabicDisplay';
import {
  matchesOverviewFilter,
  type AyahHeatmapItem,
  type AyahHeatmapTier,
  type OverviewFilter,
  type SurahOverviewHeatmap,
} from '../utils/mushafOverview';
import { AyahRosette } from './HudIcons';

interface MushafOverviewOverlayProps {
  game: MushafGameState;
  heatmap: SurahOverviewHeatmap;
  preferences: DisplayPreferences;
  onClose: () => void;
  onJumpToAyah: (ayahNumber: number) => void;
}

function getTierTextHighlightClass(tier: AyahHeatmapTier): string {
  switch (tier) {
    case 'mastered':
      return 'bg-[#2D7A1E]/22 text-[#11310F] dark:bg-[#4E9626]/32 dark:text-[#E5FAD9]';
    case 'completed':
      return 'bg-[#6CC24A]/18 text-[#1C3D18] dark:bg-[#6CC24A]/20 dark:text-[#D1F2C6]';
    case 'in-progress':
      return 'bg-[#F5B74B]/34 text-[#2B1F06] ring-1 ring-[#D9820B]/70 dark:bg-[#D9820B]/35 dark:text-[#FFF4D6] dark:ring-[#F5B74B]/75';
    case 'needs-review':
      return 'bg-[#DC2626]/16 text-[#6B1212] underline decoration-dashed decoration-[#DC2626]/80 underline-offset-4 dark:bg-[#EF4444]/24 dark:text-[#FFE4E4] dark:decoration-[#F87171]/85';
    case 'unpracticed':
    default:
      return 'text-[#7A8778] dark:text-[#6B8171]';
  }
}

function getTierTileClass(tier: AyahHeatmapTier): string {
  switch (tier) {
    case 'mastered':
      return 'bg-[#3D7F22] text-white dark:bg-[#5FB83D] dark:text-[#0B190E]';
    case 'completed':
      return 'bg-[#86C96E] text-[#143012] dark:bg-[#3A6D2D] dark:text-[#E3F9DB]';
    case 'in-progress':
      return 'bg-[#E59A17] text-[#231702] dark:bg-[#F5B74B] dark:text-[#1F1503]';
    case 'needs-review':
      return 'bg-[#DC2626] text-white dark:bg-[#EF4444] dark:text-white';
    case 'unpracticed':
    default:
      return 'bg-[#E5ECDF] text-[#5B705E] dark:bg-[#223529] dark:text-[#8CA491]';
  }
}

function getTierStatusTextClass(tier: AyahHeatmapTier): string {
  switch (tier) {
    case 'mastered':
      return 'text-[#2D6A1A] dark:text-[#86DA68]';
    case 'completed':
      return 'text-[#3B7C24] dark:text-[#9FE285]';
    case 'in-progress':
      return 'text-[#B45309] dark:text-[#F5C563]';
    case 'needs-review':
      return 'text-[#B91C1C] dark:text-[#FCA5A5]';
    case 'unpracticed':
    default:
      return 'text-[#5A725E] dark:text-[#8FA894]';
  }
}

function TierIcon({
  tier,
  className = 'h-3.5 w-3.5 shrink-0',
}: {
  tier: AyahHeatmapTier;
  className?: string;
}) {
  switch (tier) {
    case 'mastered':
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case 'completed':
      return <Check className={className} aria-hidden="true" />;
    case 'in-progress':
      return <Compass className={className} aria-hidden="true" />;
    case 'needs-review':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'unpracticed':
    default:
      return <Circle className={className} aria-hidden="true" />;
  }
}

export function MushafOverviewOverlay({
  game,
  heatmap,
  preferences,
  onClose,
  onJumpToAyah,
}: MushafOverviewOverlayProps) {
  const [filter, setFilter] = useState<OverviewFilter>('all');
  const [maskUnpracticed, setMaskUnpracticed] = useState(false);

  const defaultSelectedKey = useMemo(() => {
    const active = heatmap.items.find((item) => item.isCurrentInSession);
    return active?.key ?? heatmap.items[0]?.key ?? '';
  }, [heatmap.items]);

  const [selectedKey, setSelectedKey] = useState<string>(defaultSelectedKey);
  const ayahElMapRef = useRef<Map<string, HTMLSpanElement>>(new Map());

  const selectedItem: AyahHeatmapItem | null = useMemo(() => {
    return (
      heatmap.items.find((item) => item.key === selectedKey) ??
      heatmap.items.find((item) => item.isCurrentInSession) ??
      heatmap.items[0] ??
      null
    );
  }, [heatmap.items, selectedKey]);

  const mushafStyleConfig = getMushafStyleConfig(preferences.mushafStyle);
  const scale = getArabicFontScale(
    preferences.arabicFontSize,
    preferences.mushafStyle
  );
  const isReviewMistakes = game.sessionKind === 'review-mistakes';
  const showBasmalah =
    !isReviewMistakes && game.surah.number !== 1 && game.surah.number !== 9;

  const { summary } = heatmap;
  const unpracticedAndActiveCount =
    summary.unpracticedCount + summary.inProgressCount;

  // Scroll the active/selected verse gently into view when first opening Overview
  useEffect(() => {
    const el = ayahElMapRef.current.get(defaultSelectedKey);
    if (el) {
      el.scrollIntoView({ behavior: 'instant', block: 'center' });
    }
  }, [defaultSelectedKey]);

  const handleSelectAyah = (key: string, shouldScroll = false) => {
    setSelectedKey(key);
    if (shouldScroll) {
      const el = ayahElMapRef.current.get(key);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={`Mode Overview Peta Penguasaan ${game.surah.nameLatin}`}
      data-testid="mushaf-overview-overlay"
      className="absolute inset-0 z-20 flex flex-col bg-[#FDFBF2] dark:bg-[#132119]"
    >
      {/* Top Header: Surah Progress Summary + Mask Toggle + Close */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E3DAC0] px-3 py-2 sm:px-5 sm:py-2.5 dark:border-[#24382B]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0">
            <h2 className="truncate font-display text-sm font-extrabold text-[#1A3321] sm:text-base dark:text-[#ECF3EC]">
              Overview · {game.surah.nameLatin}
            </h2>
            <span
              data-testid="overview-coverage-summary"
              className="text-[11px] font-semibold text-[#48634E] tabular-nums sm:text-xs dark:text-[#9BB39F]"
            >
              <strong className="font-extrabold text-[#2D6A1A] dark:text-[#86DA68]">
                {summary.coveragePercent}%
              </strong>{' '}
              ({summary.coveredCount}/{summary.totalAyahs} ayat)
              {summary.needsReviewCount > 0 && (
                <>
                  {' · '}
                  <span className="font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                    {summary.needsReviewCount} perlu penguatan
                  </span>
                </>
              )}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            data-testid="overview-mask-toggle"
            aria-pressed={maskUnpracticed}
            onClick={() => setMaskUnpracticed((prev) => !prev)}
            title="Samarkan teks ayat yang belum dilatih agar tidak mengintip"
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2 text-[11px] font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] sm:px-2.5 ${
              maskUnpracticed
                ? 'border-[#3D7F22] bg-[#EAF5E4] text-[#215113] dark:border-[#6CC24A] dark:bg-[#1C3422] dark:text-[#9BE382]'
                : 'border-[#D5E1CE] bg-white/90 text-[#3D5742] hover:bg-[#F2F8EE] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#B8CEBC] dark:hover:bg-[#213428]'
            }`}
          >
            {maskUnpracticed ? (
              <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {maskUnpracticed ? 'Teks Disamarkan' : 'Samarkan Belum'}
            </span>
            <span className="sm:hidden">
              {maskUnpracticed ? 'Disamarkan' : 'Samarkan'}
            </span>
          </button>

          <button
            type="button"
            data-testid="close-overview-btn"
            onClick={onClose}
            aria-label="Tutup mode Overview dan kembali latihan"
            title="Tutup Overview (Esc)"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#D5E1CE] bg-white/95 text-[#1A3321] transition-colors hover:bg-[#EEF6EA] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] dark:border-[#2C4535] dark:bg-[#1B2C22] dark:text-[#ECF3EC] dark:hover:bg-[#24392C]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Filter Segmented Bar + Dual-Coded Legend + Compact Ayah Heatmap Strip */}
      <div className="shrink-0 space-y-1.5 border-b border-[#EAE2CC] bg-[#F7F4E7]/85 px-3 py-1.5 sm:space-y-2 sm:px-5 sm:py-2 dark:border-[#223529] dark:bg-[#101C15]/85">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Filter sorotan ayat di Overview"
            data-testid="overview-filter-group"
            className="grid w-full grid-cols-4 gap-1 rounded-lg bg-[#E9EFE4] p-0.5 sm:inline-flex sm:w-auto dark:bg-[#0B150F]"
          >
            {(
              [
                { id: 'all', label: 'Semua', count: summary.totalAyahs },
                { id: 'completed', label: 'Selesai', count: summary.coveredCount },
                {
                  id: 'needs-review',
                  label: 'Ulang',
                  count: summary.needsReviewCount,
                },
                {
                  id: 'unpracticed',
                  label: 'Belum',
                  count: unpracticedAndActiveCount,
                },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`overview-filter-${tab.id}`}
                  aria-pressed={active}
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[28px] cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-bold whitespace-nowrap tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
                    active
                      ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#22362A] dark:text-white'
                      : 'text-[#4E6954] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold sm:text-[11px]">
            <span className="inline-flex items-center gap-1 text-[#2D6A1A] dark:text-[#86DA68]">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-xs bg-[#3D7F22] dark:bg-[#5FB83D]"
              />
              Kuat
            </span>
            <span className="inline-flex items-center gap-1 text-[#3B7C24] dark:text-[#9FE285]">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-xs bg-[#86C96E] dark:bg-[#3A6D2D]"
              />
              Selesai
            </span>
            <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#F5C563]">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-xs bg-[#E59A17] dark:bg-[#F5B74B]"
              />
              Aktif
            </span>
            <span className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-[#FCA5A5]">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-xs bg-[#DC2626] dark:bg-[#EF4444]"
              />
              Perlu Ulang
            </span>
            <span className="inline-flex items-center gap-1 text-[#5A725E] dark:text-[#8FA894]">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-xs bg-[#DDE5D7] dark:bg-[#223529]"
              />
              Belum
            </span>
          </div>
        </div>

        {/* Mini Heatmap Progress Strip across all Ayahs of the Surah */}
        <div
          data-testid="overview-mini-strip"
          role="group"
          aria-label="Peta warna penguasaan per ayat"
          className="flex items-center gap-1 overflow-x-auto pb-0.5"
        >
          {heatmap.items.map((item) => {
            const isSelected = selectedItem?.key === item.key;
            const isFilteredOut = !matchesOverviewFilter(item.tier, filter);
            return (
              <button
                key={`tile-${item.key}`}
                type="button"
                data-testid={`overview-tile-${item.ayahNumber}`}
                data-tier={item.tier}
                aria-pressed={isSelected}
                aria-label={`Ayat ${item.ayahNumber}: ${item.statusLabel}`}
                title={`Ayat ${item.ayahNumber} · ${item.statusLabel}`}
                onClick={() => handleSelectAyah(item.key, true)}
                className={`flex h-6 min-w-[24px] flex-1 cursor-pointer items-center justify-center rounded-md px-1 text-[10px] font-extrabold tabular-nums transition-opacity focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1A3321] ${getTierTileClass(item.tier)} ${
                  isSelected
                    ? 'ring-2 ring-[#1A3321] ring-offset-1 ring-offset-[#F7F4E7] dark:ring-[#ECF3EC] dark:ring-offset-[#101C15]'
                    : ''
                } ${isFilteredOut ? 'opacity-25' : 'opacity-100'}`}
              >
                {item.ayahNumber}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scrollable Mushaf Text Heatmap */}
      <div
        dir="rtl"
        data-testid="overview-heatmap-text"
        className="min-h-0 flex-1 overflow-y-auto px-3.5 py-2.5 sm:px-7 sm:py-4"
      >
        {showBasmalah && (
          <div
            dir="rtl"
            className={`mb-2 border-b border-dashed border-[#E4DBBF] pb-1.5 text-center leading-[1.6] text-[#2C3E2E] dark:border-[#293E30] dark:text-[#E5DFCD] ${mushafStyleConfig.fontClass} text-[18px] sm:text-[23px]`}
          >
            {formatArabicForDisplay(
              BASMALAH_TEXT,
              preferences.harakatMode,
              preferences.mushafStyle
            )}
          </div>
        )}

        {isReviewMistakes ? (
          <div className="divide-y divide-[#E7DEC3]/85 dark:divide-[#24392C]">
            {heatmap.items.map((item) => {
              const isSelected = selectedItem?.key === item.key;
              const isFilteredOut = !matchesOverviewFilter(item.tier, filter);
              const shouldMask =
                maskUnpracticed && item.tier === 'unpracticed';

              return (
                <div
                  key={item.key}
                  className={`py-2.5 first:pt-1 last:pb-1 transition-opacity ${
                    isFilteredOut ? 'opacity-25' : 'opacity-100'
                  }`}
                >
                  <div
                    dir="ltr"
                    className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold tabular-nums"
                  >
                    <span className="text-[#3D5742] dark:text-[#B4C8B8]">
                      QS. {item.surahNameLatin} [{item.surahNumber}]:{' '}
                      {item.ayahNumber}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${getTierStatusTextClass(item.tier)}`}
                    >
                      <TierIcon tier={item.tier} className="h-3 w-3" />
                      {item.statusLabel}
                    </span>
                  </div>
                  <p
                    className={`text-right ${mushafStyleConfig.fontClass} ${scale.mushafText}`}
                  >
                    <span
                      ref={(node) => {
                        if (node) ayahElMapRef.current.set(item.key, node);
                        else ayahElMapRef.current.delete(item.key);
                      }}
                      role="button"
                      tabIndex={0}
                      data-testid={`overview-ayah-${item.ayahNumber}`}
                      data-tier={item.tier}
                      aria-pressed={isSelected}
                      aria-label={`QS. ${item.surahNameLatin} ayat ${item.ayahNumber}: ${item.statusLabel}`}
                      onClick={() => handleSelectAyah(item.key)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectAyah(item.key);
                        }
                      }}
                      className={`inline cursor-pointer rounded-md px-1.5 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] ${getTierTextHighlightClass(item.tier)} ${
                        isSelected
                          ? 'ring-2 ring-[#1A3321] dark:ring-[#ECF3EC]'
                          : ''
                      }`}
                    >
                      <span
                        className={
                          shouldMask ? 'blur-[4px] select-none opacity-65' : ''
                        }
                      >
                        {formatArabicForDisplay(
                          item.arabicText,
                          preferences.harakatMode,
                          preferences.mushafStyle
                        )}
                      </span>
                      <AyahRosette
                        number={item.ayahNumber}
                        completed={
                          item.tier === 'mastered' || item.tier === 'completed'
                        }
                        active={item.tier === 'in-progress' || isSelected}
                      />
                    </span>
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p
            className={`text-right text-[20px] leading-[3.1rem] sm:text-[26px] sm:leading-[3.85rem] ${mushafStyleConfig.fontClass}`}
          >
            {heatmap.items.map((item) => {
              const isSelected = selectedItem?.key === item.key;
              const isFilteredOut = !matchesOverviewFilter(item.tier, filter);
              const shouldMask =
                maskUnpracticed && item.tier === 'unpracticed';

              return (
                <span
                  key={item.key}
                  ref={(node) => {
                    if (node) ayahElMapRef.current.set(item.key, node);
                    else ayahElMapRef.current.delete(item.key);
                  }}
                  role="button"
                  tabIndex={0}
                  data-testid={`overview-ayah-${item.ayahNumber}`}
                  data-tier={item.tier}
                  aria-pressed={isSelected}
                  aria-label={`Ayat ${item.ayahNumber}: ${item.statusLabel}`}
                  onClick={() => handleSelectAyah(item.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectAyah(item.key);
                    }
                  }}
                  className={`ml-1.5 inline cursor-pointer rounded-md box-decoration-clone px-1.5 py-0 transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] ${getTierTextHighlightClass(item.tier)} ${
                    isSelected
                      ? 'ring-2 ring-[#1A3321] dark:ring-[#ECF3EC]'
                      : ''
                  } ${isFilteredOut ? 'opacity-20' : 'opacity-100'}`}
                >
                  <span
                    className={
                      shouldMask ? 'blur-[4px] select-none opacity-65' : ''
                    }
                  >
                    {formatArabicForDisplay(
                      item.arabicText,
                      preferences.harakatMode,
                      preferences.mushafStyle
                    )}
                  </span>
                  <AyahRosette
                    number={item.ayahNumber}
                    completed={
                      item.tier === 'mastered' || item.tier === 'completed'
                    }
                    active={item.tier === 'in-progress' || isSelected}
                  />
                </span>
              );
            })}
          </p>
        )}
      </div>

      {/* Selected Ayah Inspector & Direct Jump Footer */}
      {selectedItem && (
        <div
          data-testid="overview-ayah-inspector"
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E3DAC0] bg-[#F7F4E7]/95 px-3 py-2 sm:flex-nowrap sm:px-5 sm:py-2.5 dark:border-[#24382B] dark:bg-[#101C15]/95"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] tabular-nums sm:gap-x-2 sm:text-xs">
              <strong className="font-display font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
                QS. {selectedItem.surahNameLatin} ayat {selectedItem.ayahNumber}
              </strong>
              <span
                className="text-[#8FA392] dark:text-[#445E4C]"
                aria-hidden="true"
              >
                ·
              </span>
              <span className="text-[#566D5B] dark:text-[#96AE9A]">
                Hal. {selectedItem.page}
              </span>
              <span
                className="text-[#8FA392] dark:text-[#445E4C]"
                aria-hidden="true"
              >
                ·
              </span>
              <span
                className={`inline-flex items-center gap-1 font-bold ${getTierStatusTextClass(selectedItem.tier)}`}
              >
                <TierIcon tier={selectedItem.tier} className="h-3.5 w-3.5" />
                {selectedItem.statusLabel}
              </span>
              <span className="hidden text-[#566D5B] sm:inline dark:text-[#96AE9A]">
                — {selectedItem.detailText}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-[#546B58] dark:text-[#96AE9A]">
              {maskUnpracticed && selectedItem.tier === 'unpracticed'
                ? 'Arti disembunyikan karena teks belum dilatih sedang disamarkan.'
                : `“${selectedItem.translationId}”`}
            </p>
          </div>

          {!isReviewMistakes && (
            <button
              type="button"
              data-testid="overview-jump-ayah-btn"
              onClick={() => onJumpToAyah(selectedItem.ayahNumber)}
              className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#3D7F22] px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white shadow-[0_2px_0_#295915] transition-all hover:bg-[#336D1B] active:translate-y-0.5 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] sm:px-3.5 dark:bg-[#4E9626] dark:hover:bg-[#3F7F1E]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Latih Mulai Ayat {selectedItem.ayahNumber}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
