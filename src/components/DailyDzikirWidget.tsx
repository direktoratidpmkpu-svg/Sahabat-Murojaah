import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  formatArabicForDisplay,
  getArabicFontScale,
  getMushafStyleConfig,
  type DisplayPreferences,
} from '../utils/arabicDisplay';
import {
  copyTextToClipboard,
  DZIKIR_TARGET_OPTIONS,
  formatDzikirForClipboard,
  formatDzikirTargetLabel,
  getDailyDzikir,
  getEffectiveDzikirTarget,
  incrementDzikirCount,
  loadDzikirCounterStore,
  loadDzikirTargetStore,
  normalizeDzikirCounterStore,
  resetDzikirCount,
  saveDzikirCounterStore,
  saveDzikirTargetStore,
  setDzikirTarget,
  type DzikirCounterStore,
  type DzikirTargetOption,
  type DzikirTargetStore,
} from '../utils/dailyDzikir';
import { getLocalDateKey } from '../utils/dailyStreak';
import { getMsUntilNextLocalMidnight } from '../utils/dailyVerse';
import { haptics } from '../utils/haptics';

interface DailyDzikirWidgetProps {
  preferences: DisplayPreferences;
}

export function DailyDzikirWidget({ preferences }: DailyDzikirWidgetProps) {
  const [dateKey, setDateKey] = useState<string>(() => getLocalDateKey());
  const [browseOffset, setBrowseOffset] = useState<number>(0);
  const [counterStore, setCounterStore] = useState<DzikirCounterStore>(() =>
    loadDzikirCounterStore(getLocalDateKey())
  );
  const [targetStore, setTargetStore] = useState<DzikirTargetStore>(() =>
    loadDzikirTargetStore()
  );
  const [copied, setCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);

  // Refresh cleanly at local midnight or when returning on a new day
  useEffect(() => {
    let midnightTimerId: number | null = null;

    const syncDateIfChanged = () => {
      const current = getLocalDateKey();
      setDateKey((prev) => {
        if (prev !== current) {
          setBrowseOffset(0);
          setCounterStore((prevStore) => {
            const nextStore = normalizeDzikirCounterStore(prevStore, current);
            saveDzikirCounterStore(nextStore);
            return nextStore;
          });
        }
        return current;
      });
    };

    const scheduleMidnightRefresh = () => {
      const ms = getMsUntilNextLocalMidnight();
      midnightTimerId = window.setTimeout(() => {
        syncDateIfChanged();
        scheduleMidnightRefresh();
      }, ms);
    };

    scheduleMidnightRefresh();

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        syncDateIfChanged();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      if (midnightTimerId !== null) window.clearTimeout(midnightTimerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const isKidsMode = preferences.interfaceMode === 'kids';

  useEffect(() => {
    setBrowseOffset(0);
  }, [isKidsMode]);

  const dzikir = useMemo(
    () => getDailyDzikir(dateKey, browseOffset, isKidsMode),
    [dateKey, browseOffset, isKidsMode]
  );

  // Clear temporary copied state when browsing to a different dhikr
  useEffect(() => {
    setCopied(false);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, [dzikir.id]);

  const mushafStyleConfig = getMushafStyleConfig(preferences.mushafStyle);
  const scale = getArabicFontScale(
    preferences.arabicFontSize,
    preferences.mushafStyle
  );

  const count =
    counterStore.dateKey === dateKey ? (counterStore.counts[dzikir.id] ?? 0) : 0;
  const activeTarget = getEffectiveDzikirTarget(dzikir, targetStore);
  const isFreeTarget = activeTarget === 'free';
  const progressPct = isFreeTarget
    ? 0
    : Math.min(100, Math.round((count / activeTarget) * 100));
  const reachedTarget = !isFreeTarget && count >= activeTarget;

  const handleSelectTarget = (target: DzikirTargetOption) => {
    const nextTargets = setDzikirTarget(targetStore, dzikir.id, target);
    setTargetStore(nextTargets);
    saveDzikirTargetStore(nextTargets);
  };

  const handleIncrement = () => {
    const nextStore = incrementDzikirCount(counterStore, dzikir.id, dateKey);
    const nextCount = nextStore.counts[dzikir.id] ?? 0;
    setCounterStore(nextStore);
    saveDzikirCounterStore(nextStore);

    if (!isFreeTarget && nextCount === activeTarget) {
      haptics.vibrateAyahComplete();
    } else {
      haptics.vibrateHint();
    }
  };

  const handleReset = () => {
    if (count === 0) return;
    const nextStore = resetDzikirCount(counterStore, dzikir.id, dateKey);
    setCounterStore(nextStore);
    saveDzikirCounterStore(nextStore);
  };

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(formatDzikirForClipboard(dzikir));
    if (!ok) return;
    setCopied(true);
    haptics.vibrateHint();
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2200);
  };

  return (
    <section
      aria-label="Dzikir Harian dari Al-Qur'an"
      data-testid="daily-dzikir-widget"
      className="rounded-2xl border border-[#DFD5B7] bg-gradient-to-r from-[#FDFBF2]/95 via-[#FAFDF6]/95 to-[#F3FAF0]/95 px-4 py-3.5 shadow-[0_10px_28px_rgba(32,68,38,0.07)] sm:px-5 sm:py-4 dark:border-[#2C4234] dark:from-[#17231B]/95 dark:via-[#15241C]/95 dark:to-[#122017]/95 dark:shadow-[0_10px_28px_rgba(0,0,0,0.3)]"
    >
      {/* Header Row: Unboxed Metadata + Copy & Browse Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#9A6300] dark:text-[#F5C563]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isKidsMode ? 'Dzikir Harian Anak' : 'Dzikir Harian'}</span>
          </span>
          <span
            className="text-[#A89E82] dark:text-[#4F6B5D]"
            aria-hidden="true"
          >
            ·
          </span>
          <span
            data-testid="dzikir-title"
            className="font-bold text-[#1A3321] dark:text-[#ECF3EC]"
          >
            {dzikir.title}
          </span>
          <span
            className="hidden text-[#A89E82] sm:inline dark:text-[#4F6B5D]"
            aria-hidden="true"
          >
            ·
          </span>
          <span
            data-testid="dzikir-ref"
            className="font-semibold text-[#486554] tabular-nums dark:text-[#B4CEBE]"
          >
            {dzikir.referenceLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="dzikir-copy-btn"
            data-copied={copied ? 'true' : 'false'}
            onClick={handleCopy}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
              copied
                ? 'border-[#3D7F22] bg-[#3D7F22] text-white dark:border-[#5CB83C] dark:bg-[#2F6A1B]'
                : 'border-[#D5DFC8] bg-white/95 text-[#264E2E] hover:border-[#4E9626] hover:bg-[#EFF8EA] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#CBE3CF] dark:hover:border-[#5EB33E] dark:hover:bg-[#213529]'
            }`}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{copied ? 'Tersalin!' : 'Salin'}</span>
          </button>

          <div
            role="group"
            aria-label="Navigasi dzikir Al-Qur'an lainnya"
            className="inline-flex items-center rounded-lg border border-[#D5DFC8] bg-white/95 p-0.5 dark:border-[#2C4535] dark:bg-[#19281F]"
          >
            <button
              type="button"
              data-testid="dzikir-prev-btn"
              aria-label="Dzikir sebelumnya"
              title="Dzikir sebelumnya"
              onClick={() => setBrowseOffset((prev) => prev - 1)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#2E5744] transition-colors hover:bg-[#EAF5EE] dark:text-[#B7D6C5] dark:hover:bg-[#23392E]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span
              data-testid="dzikir-index"
              className="px-1.5 text-[11px] font-bold text-[#486554] tabular-nums dark:text-[#9ABAA8]"
            >
              {dzikir.index + 1}/{dzikir.totalCount}
            </span>
            <button
              type="button"
              data-testid="dzikir-next-btn"
              aria-label="Dzikir berikutnya"
              title="Dzikir berikutnya"
              onClick={() => setBrowseOffset((prev) => prev + 1)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#2E5744] transition-colors hover:bg-[#EAF5EE] dark:text-[#B7D6C5] dark:hover:bg-[#23392E]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {browseOffset !== 0 && (
            <button
              type="button"
              data-testid="dzikir-today-btn"
              onClick={() => setBrowseOffset(0)}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#D5DFC8] bg-white/95 px-2.5 text-[11px] font-bold whitespace-nowrap text-[#2D6A1A] transition-colors hover:bg-[#EFF8EA] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#86DA68] dark:hover:bg-[#213529]"
            >
              <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Hari Ini</span>
            </button>
          )}
        </div>
      </div>

      {/* Polite screen-reader confirmation for clipboard copy */}
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Dzikir berhasil disalin ke papan klip.' : ''}
      </span>

      {/* Main Quranic Dhikr Body */}
      <div className="mt-3 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <div className="order-2 min-w-0 lg:order-1 lg:max-w-[52%]">
          <p
            data-testid="dzikir-transliteration"
            className="text-xs font-medium text-[#2D6A1A] dark:text-[#86DA68]"
          >
            {dzikir.transliteration}
          </p>
          <p
            data-testid="dzikir-meaning"
            className="mt-1 text-xs leading-relaxed text-[#35513E] italic sm:text-sm dark:text-[#C5D8C9]"
          >
            "{dzikir.meaningId}"
          </p>
        </div>

        <p
          data-testid="dzikir-arabic"
          dir="rtl"
          lang="ar"
          className={`order-1 leading-[2] text-[#173326] lg:order-2 lg:text-right dark:text-[#F3EFE2] ${mushafStyleConfig.fontClass} ${scale.dailyVerseText}`}
        >
          {formatArabicForDisplay(
            dzikir.arabicText,
            preferences.harakatMode,
            preferences.mushafStyle
          )}
        </p>
      </div>

      {/* Interactive Tasbih Counter Bar */}
      <div className="mt-3.5 flex flex-col gap-3 border-t border-[#E6DFC8] pt-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#24382B]">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
            <span
              data-testid="dzikir-count-display"
              className="font-extrabold text-[#1A3321] tabular-nums dark:text-[#ECF3EC]"
            >
              {isFreeTarget
                ? `${count} kali`
                : `${count} / ${activeTarget} kali`}
            </span>
            <span
              className="hidden text-[#9AA89B] sm:inline dark:text-[#4F6B5D]"
              aria-hidden="true"
            >
              ·
            </span>
            {reachedTarget ? (
              <span
                data-testid="dzikir-target-reached"
                className="inline-flex items-center gap-1 font-bold text-[#2D6A1A] dark:text-[#86DA68]"
              >
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>Target harian tercapai</span>
              </span>
            ) : (
              <span className="text-[11.5px] text-[#526B58] dark:text-[#96AE9A]">
                {dzikir.benefitNote}
              </span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-[#5B725F] dark:text-[#94AE99]">
              Target:
            </span>
            <div
              role="group"
              aria-label="Pilih target hitungan dzikir"
              data-testid="dzikir-target-selector"
              className="inline-flex flex-wrap items-center rounded-lg border border-[#D5DFC8] bg-white/95 p-0.5 dark:border-[#2C4535] dark:bg-[#19281F]"
            >
              {DZIKIR_TARGET_OPTIONS.map((option) => {
                const isSelected = activeTarget === option;
                return (
                  <button
                    key={String(option)}
                    type="button"
                    data-testid={`dzikir-target-${option}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectTarget(option)}
                    className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-bold whitespace-nowrap tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
                      isSelected
                        ? 'bg-[#3D7F22] text-white dark:bg-[#4E9626]'
                        : 'text-[#48634E] hover:bg-[#EFF8EA] hover:text-[#1A3321] dark:text-[#9AB29E] dark:hover:bg-[#22362A] dark:hover:text-white'
                    }`}
                  >
                    {formatDzikirTargetLabel(option)}
                  </button>
                );
              })}
            </div>
          </div>

          {!isFreeTarget && (
            <div
              role="progressbar"
              aria-label="Progres hitungan dzikir harian"
              aria-valuenow={count}
              aria-valuemin={0}
              aria-valuemax={activeTarget}
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E6EFE2] dark:bg-[#1E3125]"
            >
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  reachedTarget
                    ? 'bg-[#3D7F22] dark:bg-[#6CC24A]'
                    : 'bg-[#C98A1B] dark:bg-[#E7B64C]'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            data-testid="dzikir-increment-btn"
            onClick={handleIncrement}
            className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#3D7F22] px-4 py-2 text-xs font-bold whitespace-nowrap text-white shadow-[0_2px_0_#295915] transition-all duration-150 hover:bg-[#336D1B] active:translate-y-0.5 active:shadow-none sm:flex-initial sm:text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915]"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>1x Dzikir</span>
          </button>

          <button
            type="button"
            data-testid="dzikir-reset-btn"
            disabled={count === 0}
            onClick={handleReset}
            aria-label="Reset hitungan dzikir hari ini"
            title="Reset hitungan"
            className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#D4E2D3] bg-white/95 px-3 py-2 text-xs font-bold whitespace-nowrap text-[#4B6651] transition-colors hover:border-[#9CC88B] hover:bg-[#F3FAF0] hover:text-[#1A3321] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#9AB49F] dark:hover:border-[#497556] dark:hover:bg-[#22362A] dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </section>
  );
}
