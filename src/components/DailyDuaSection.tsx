import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  RotateCcw,
} from 'lucide-react';
import {
  formatArabicForDisplay,
  getArabicFontScale,
  getMushafStyleConfig,
  type DisplayPreferences,
} from '../utils/arabicDisplay';
import { getDailyDua } from '../utils/dailyDua';
import { getLocalDateKey } from '../utils/dailyStreak';
import { getMsUntilNextLocalMidnight } from '../utils/dailyVerse';
import { MurottalButton } from './MurottalButton';

const DUA_RECITED_KEY = 'alquran_play_dua_recited_date_v1';

function loadRecitedDateKey(): string | null {
  try {
    return localStorage.getItem(DUA_RECITED_KEY);
  } catch {
    return null;
  }
}

function saveRecitedDateKey(dateKey: string | null): void {
  try {
    if (dateKey) {
      localStorage.setItem(DUA_RECITED_KEY, dateKey);
    } else {
      localStorage.removeItem(DUA_RECITED_KEY);
    }
  } catch {
    // Ignore storage write errors
  }
}

interface DailyDuaSectionProps {
  preferences: DisplayPreferences;
}

export function DailyDuaSection({ preferences }: DailyDuaSectionProps) {
  const [dateKey, setDateKey] = useState<string>(() => getLocalDateKey());
  const [browseOffset, setBrowseOffset] = useState<number>(0);
  const [recitedDateKey, setRecitedDateKey] = useState<string | null>(() =>
    loadRecitedDateKey()
  );

  // Refresh cleanly at local midnight or when returning on a new day
  useEffect(() => {
    let timerId: number | null = null;

    const scheduleMidnightRefresh = () => {
      const ms = getMsUntilNextLocalMidnight();
      timerId = window.setTimeout(() => {
        setDateKey(getLocalDateKey());
        setBrowseOffset(0);
        scheduleMidnightRefresh();
      }, ms);
    };

    scheduleMidnightRefresh();

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        const current = getLocalDateKey();
        setDateKey((prev) => {
          if (prev !== current) setBrowseOffset(0);
          return current;
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const isKidsMode = preferences.interfaceMode === 'kids';

  useEffect(() => {
    setBrowseOffset(0);
  }, [isKidsMode]);

  const dua = useMemo(
    () => getDailyDua(dateKey, browseOffset, isKidsMode),
    [dateKey, browseOffset, isKidsMode]
  );
  const mushafStyleConfig = getMushafStyleConfig(preferences.mushafStyle);
  const scale = getArabicFontScale(
    preferences.arabicFontSize,
    preferences.mushafStyle
  );
  const recitedToday = recitedDateKey === dateKey;

  const handleToggleRecited = () => {
    const next = recitedToday ? null : dateKey;
    setRecitedDateKey(next);
    saveRecitedDateKey(next);
  };

  return (
    <section
      aria-label="Doa Harian dari Al-Qur'an"
      data-testid="daily-dua-section"
      className="mb-5 rounded-2xl border border-[#CBE0D2] bg-gradient-to-r from-[#F2F9F4]/95 via-[#FAFDFB]/95 to-[#F9F6EA]/95 px-4 py-3.5 shadow-[0_10px_28px_rgba(32,68,38,0.07)] sm:px-5 sm:py-4 dark:border-[#253D31] dark:from-[#12221A]/95 dark:via-[#15241D]/95 dark:to-[#17231B]/95 dark:shadow-[0_10px_28px_rgba(0,0,0,0.28)]"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#1F6A56] dark:text-[#6EE7C8]">
            <Heart
              className="h-3.5 w-3.5 text-[#2D7F67] dark:text-[#6EE7C8]"
              aria-hidden="true"
            />
            {isKidsMode ? 'Doa Harian Anak' : 'Doa Harian'}
          </span>
          <span className="text-[#8DA296] dark:text-[#4F6B5D]" aria-hidden="true">
            ·
          </span>
          <span
            data-testid="daily-dua-title"
            className="font-bold text-[#1A3321] dark:text-[#ECF3EC]"
          >
            {dua.title}
          </span>
          <span
            className="hidden text-[#8DA296] sm:inline dark:text-[#4F6B5D]"
            aria-hidden="true"
          >
            ·
          </span>
          <span
            data-testid="daily-dua-ref"
            className="font-semibold text-[#3C5C4A] tabular-nums dark:text-[#B8D5C5]"
          >
            {dua.referenceLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <MurottalButton
            surahNumber={dua.surahNumber}
            ayahNumber={dua.startAyah}
            label="Dengar Doa"
            compact
            testId="daily-dua-murottal-btn"
          />

          <div
            role="group"
            aria-label="Navigasi doa Al-Qur'an lainnya"
            className="inline-flex items-center rounded-lg border border-[#CBE0D2] bg-white/90 p-0.5 dark:border-[#2B4538] dark:bg-[#192A21]"
          >
            <button
              type="button"
              data-testid="daily-dua-prev"
              aria-label="Doa sebelumnya"
              title="Doa sebelumnya"
              onClick={() => setBrowseOffset((prev) => prev - 1)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#2E5744] transition-colors hover:bg-[#EAF5EE] dark:text-[#B7D6C5] dark:hover:bg-[#23392E]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="px-1.5 text-[11px] font-bold text-[#486554] tabular-nums dark:text-[#9ABAA8]">
              {dua.index + 1}/{dua.totalCount}
            </span>
            <button
              type="button"
              data-testid="daily-dua-next"
              aria-label="Doa berikutnya"
              title="Doa berikutnya"
              onClick={() => setBrowseOffset((prev) => prev + 1)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#2E5744] transition-colors hover:bg-[#EAF5EE] dark:text-[#B7D6C5] dark:hover:bg-[#23392E]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {browseOffset !== 0 && (
            <button
              type="button"
              data-testid="daily-dua-reset-today"
              onClick={() => setBrowseOffset(0)}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#CBE0D2] bg-white/90 px-2.5 text-[11px] font-bold text-[#1F6A56] transition-colors hover:bg-[#EAF5EE] dark:border-[#2B4538] dark:bg-[#192A21] dark:text-[#7DEBD0] dark:hover:bg-[#23392E]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Hari Ini</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Supplication Content */}
      <div className="mt-3 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <div className="order-2 min-w-0 lg:order-1 lg:max-w-[54%]">
          <p
            data-testid="daily-dua-transliteration"
            className="text-xs font-medium text-[#2A6250] dark:text-[#86DAC2]"
          >
            {dua.transliteration}
          </p>
          <p
            data-testid="daily-dua-meaning"
            className="mt-1 text-xs leading-relaxed text-[#35513E] italic sm:text-sm dark:text-[#C5D8C9]"
          >
            "{dua.meaningId}"
          </p>
        </div>

        <p
          data-testid="daily-dua-arabic"
          dir="rtl"
          lang="ar"
          className={`order-1 leading-[2] text-[#173326] lg:order-2 lg:text-right dark:text-[#F3EFE2] ${mushafStyleConfig.fontClass} ${scale.dailyVerseText}`}
        >
          {formatArabicForDisplay(
            dua.arabicText,
            preferences.harakatMode,
            preferences.mushafStyle
          )}
        </p>
      </div>

      {/* Peaceful Footer: Reflection Note, Trusted Reference, and Calm "Aamiin" Check */}
      <div className="mt-3 flex flex-col gap-2 border-t border-[#DCECE1] pt-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#23382D]">
        <div className="min-w-0 flex-1 text-[11.5px] leading-relaxed text-[#4F6B59] dark:text-[#97B3A2]">
          <span>{dua.peacefulNote}</span>
          <span
            className="mx-1.5 text-[#9DB3A6] dark:text-[#4B6658]"
            aria-hidden="true"
          >
            ·
          </span>
          <a
            href={dua.kemenagUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="daily-dua-source-link"
            className="inline-flex items-center gap-0.5 font-semibold text-[#1F6A56] underline decoration-[#1F6A56]/40 underline-offset-2 transition-colors hover:text-[#154F3F] hover:decoration-[#154F3F] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2D7F67] dark:text-[#7DEBD0] dark:decoration-[#7DEBD0]/40 dark:hover:text-[#A7F3DE]"
          >
            <span>Tafsir Kemenag RI</span>
            <ExternalLink className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          </a>
        </div>

        <button
          type="button"
          data-testid="daily-dua-aamiin-btn"
          aria-pressed={recitedToday}
          onClick={handleToggleRecited}
          className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1 text-[11.5px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2D7F67] ${
            recitedToday
              ? 'border-[#2D7F67] bg-[#2D7F67] text-white shadow-2xs dark:border-[#3D9E82] dark:bg-[#236B56]'
              : 'border-[#BFDCD0] bg-white/90 text-[#1F6A56] hover:border-[#2D7F67] hover:bg-[#EAF6F1] dark:border-[#2B483B] dark:bg-[#192B22] dark:text-[#86E6CE] dark:hover:border-[#4BB294] dark:hover:bg-[#1F352A]'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{recitedToday ? 'Aamiin · Sudah Dibaca' : 'Aamiin · Tandai Dibaca'}</span>
        </button>
      </div>
    </section>
  );
}
