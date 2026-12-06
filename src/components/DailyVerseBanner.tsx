import { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  ExternalLink,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import {
  formatArabicForDisplay,
  getArabicFontScale,
  type DisplayPreferences,
} from '../utils/arabicDisplay';
import { getLocalDateKey } from '../utils/dailyStreak';
import {
  getDailyVerse,
  getMsUntilNextLocalMidnight,
} from '../utils/dailyVerse';
import { MurottalButton } from './MurottalButton';

interface DailyVerseBannerProps {
  preferences: DisplayPreferences;
  onPracticeSurah: (surahNumber: number, startAyahNumber?: number) => void;
  disabled?: boolean;
}

export function DailyVerseBanner({
  preferences,
  onPracticeSurah,
  disabled = false,
}: DailyVerseBannerProps) {
  const [dateKey, setDateKey] = useState<string>(() => getLocalDateKey());

  // Automatically refresh at local midnight or when user returns on a new day
  useEffect(() => {
    let timerId: number | null = null;

    const scheduleMidnightRefresh = () => {
      const ms = getMsUntilNextLocalMidnight();
      timerId = window.setTimeout(() => {
        setDateKey(getLocalDateKey());
        scheduleMidnightRefresh();
      }, ms);
    };

    scheduleMidnightRefresh();

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        const current = getLocalDateKey();
        setDateKey((prev) => (prev === current ? prev : current));
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const verse = useMemo(() => getDailyVerse(dateKey), [dateKey]);
  const scale = getArabicFontScale(preferences.arabicFontSize);

  return (
    <section
      aria-label="Ayat dan Tadabbur Hari Ini"
      data-testid="daily-verse-banner"
      className="mb-5 rounded-2xl border border-[#DFD6B8] bg-gradient-to-r from-[#FAF5E4]/95 via-[#FDFBF2]/95 to-[#F3F9EE]/95 px-4 py-3.5 shadow-[0_10px_28px_rgba(32,68,38,0.08)] sm:px-5 sm:py-4 dark:border-[#2A3F31] dark:from-[#16241B]/95 dark:via-[#17261D]/95 dark:to-[#15241B]/95 dark:shadow-[0_10px_28px_rgba(0,0,0,0.28)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#2D6A1A] dark:text-[#86DA68]">
            <Sparkles
              className="h-3.5 w-3.5 text-[#C98508] dark:text-[#F5B74B]"
              aria-hidden="true"
            />
            Ayat Hari Ini
          </span>
          <span className="text-[#96A28E] dark:text-[#5B7462]" aria-hidden="true">
            ·
          </span>
          <span
            data-testid="daily-verse-date"
            className="font-medium text-[#5A705D] dark:text-[#9DB5A1]"
          >
            {verse.formattedDateId}
          </span>
          <span
            className="hidden text-[#96A28E] sm:inline dark:text-[#5B7462]"
            aria-hidden="true"
          >
            ·
          </span>
          <span
            data-testid="daily-verse-ref"
            className="font-semibold text-[#3B5940] tabular-nums dark:text-[#CBE0CE]"
          >
            QS. {verse.surahNameLatin} [{verse.surahNumber}]: {verse.ayahNumber}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <MurottalButton
            surahNumber={verse.surahNumber}
            ayahNumber={verse.ayahNumber}
            label="Dengar Ayat"
            compact
            testId="daily-verse-murottal-btn"
          />

          <button
            type="button"
            disabled={disabled}
            onClick={() => onPracticeSurah(verse.surahNumber, verse.ayahNumber)}
            className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#C9DEC6] bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#2D6A1A] transition-colors hover:border-[#4E9626] hover:bg-[#EFF8EA] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] dark:border-[#2C4535] dark:bg-[#1B2C22] dark:text-[#9BE382] dark:hover:border-[#539E35] dark:hover:bg-[#22372A]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Murojaah {verse.surahNameLatin}</span>
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <p
          data-testid="daily-verse-translation"
          className="order-2 text-xs leading-relaxed text-[#3E5843] italic sm:text-sm lg:order-1 lg:max-w-[52%] dark:text-[#BDD0C0]"
        >
          "{verse.translationId}"
        </p>

        <p
          data-testid="daily-verse-arabic"
          dir="rtl"
          lang="ar"
          className={`order-1 font-quran leading-[1.95] text-[#1A3321] lg:order-2 lg:text-right dark:text-[#F3EFE2] ${scale.dailyVerseText}`}
        >
          {formatArabicForDisplay(verse.arabicText, preferences.harakatMode)}{' '}
          <span className="mx-1 inline-block text-[20px] text-[#3D7F22] sm:text-[22px] dark:text-[#82D665]">
            ﴿{verse.ayahNumberArabic}﴾
          </span>
        </p>
      </div>

      {/* Daily Tadabbur Reflection */}
      <div
        data-testid="daily-tadabbur-section"
        className="mt-3 border-t border-[#E6DEC3] pt-3 dark:border-[#273C2F]"
      >
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <BookMarked
                className="h-3.5 w-3.5 shrink-0 text-[#B45309] dark:text-[#F5B74B]"
                aria-hidden="true"
              />
              <span className="font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
                Tadabbur Hari Ini
              </span>
              <span className="text-[#96A28E] dark:text-[#5B7462]" aria-hidden="true">
                ·
              </span>
              <span
                data-testid="daily-tadabbur-theme"
                className="font-semibold text-[#9A5B00] dark:text-[#F5C563]"
              >
                {verse.tadabbur.theme}
              </span>
            </div>
            <p
              data-testid="daily-tadabbur-reflection"
              className="mt-1 text-xs leading-relaxed text-[#3B5240] sm:text-[13px] dark:text-[#B4C8B8]"
            >
              {verse.tadabbur.reflection}
            </p>
            <div
              data-testid="daily-tadabbur-source"
              className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-snug text-[#5B715E] dark:text-[#8FA994]"
            >
              <span className="inline-flex items-start gap-1.5">
                <ScrollText
                  className="mt-0.5 h-3 w-3 shrink-0 text-[#9A5B00] dark:text-[#E5B85C]"
                  aria-hidden="true"
                />
                <span>
                  <span className="font-semibold text-[#4A624E] dark:text-[#B4CBB8]">
                    Rujukan Tafsir:{' '}
                  </span>
                  {verse.tadabbur.tadabburReference}
                </span>
              </span>
              <span
                className="hidden text-[#B4BEAA] sm:inline dark:text-[#445C4C]"
                aria-hidden="true"
              >
                —
              </span>
              <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {verse.tadabbur.tadabburLinks.map((link, idx) => (
                  <span
                    key={link.url}
                    className="inline-flex items-center gap-1.5"
                  >
                    {idx > 0 && (
                      <span
                        className="text-[#96A28E] dark:text-[#5B7462]"
                        aria-hidden="true"
                      >
                        ·
                      </span>
                    )}
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-[#2D6A1A] underline decoration-[#2D6A1A]/40 underline-offset-2 transition-colors hover:text-[#1F4F11] hover:decoration-[#1F4F11] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] dark:text-[#86DA68] dark:decoration-[#86DA68]/40 dark:hover:text-[#A9F08E] dark:hover:decoration-[#A9F08E]"
                    >
                      <span>{link.label}</span>
                      <ExternalLink
                        className="h-2.5 w-2.5 shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  </span>
                ))}
              </span>
            </div>
          </div>

          <div
            data-testid="daily-tadabbur-action"
            className="shrink-0 rounded-xl border border-[#E5DCBC] bg-[#F7F2E2]/80 px-3 py-2 text-[11px] leading-relaxed text-[#4A5E4D] lg:max-w-[350px] dark:border-[#2D4234] dark:bg-[#111E16]/90 dark:text-[#B4C8B8]"
          >
            <div>
              <span className="font-bold text-[#2D6A1A] dark:text-[#86DA68]">
                Renungan:{' '}
              </span>
              <span>{verse.tadabbur.actionPrompt}</span>
            </div>
            <div
              data-testid="daily-renungan-source"
              className="mt-1.5 border-t border-[#E6DEC3]/90 pt-1.5 text-[10.5px] leading-snug text-[#607663] dark:border-[#25382C] dark:text-[#8CA691]"
            >
              <span className="font-semibold text-[#3C5C41] dark:text-[#A9C7AE]">
                Dalil Rujukan:{' '}
              </span>
              {verse.tadabbur.renunganLinks.map((link, idx) => (
                <span key={link.url}>
                  {idx > 0 && (
                    <span
                      className="mx-1 text-[#96A28E] dark:text-[#5B7462]"
                      aria-hidden="true"
                    >
                      ·
                    </span>
                  )}
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-semibold text-[#2D6A1A] underline decoration-[#2D6A1A]/40 underline-offset-2 transition-colors hover:text-[#1F4F11] hover:decoration-[#1F4F11] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] dark:text-[#86DA68] dark:decoration-[#86DA68]/40 dark:hover:text-[#A9F08E] dark:hover:decoration-[#A9F08E]"
                  >
                    <span>{link.label}</span>
                    <ExternalLink
                      className="h-2.5 w-2.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                </span>
              ))}
              <span className="text-[#607663] dark:text-[#8CA691]">
                {' '}
                — {verse.tadabbur.renunganReference}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
