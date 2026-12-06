import { ArrowRight, BookOpen, ExternalLink, Pause, Play, Sparkles } from 'lucide-react';
import type { VerseReflectionData } from '../utils/verseReflection';
import { REFLECTIVE_PAUSE_MS } from '../utils/verseReflection';

interface ReflectivePausePanelProps {
  reflection: VerseReflectionData;
  remainingMs: number;
  isHeld: boolean;
  onToggleHold: () => void;
  onContinue: () => void;
}

export function ReflectivePausePanel({
  reflection,
  remainingMs,
  isHeld,
  onToggleHold,
  onContinue,
}: ReflectivePausePanelProps) {
  const clampedMs = Math.max(0, Math.min(REFLECTIVE_PAUSE_MS, remainingMs));
  const remainingSeconds = Math.max(1, Math.ceil(clampedMs / 1000));
  const progressRatio = clampedMs / REFLECTIVE_PAUSE_MS;

  return (
    <section
      aria-label="Jeda Reflektif Tadabbur Ayat"
      aria-live="polite"
      data-testid="reflective-pause-panel"
      className="mx-auto w-full max-w-3xl shrink-0 px-3 pt-1.5 pb-3 sm:px-4 sm:pt-2 sm:pb-4"
    >
      <div className="relative overflow-hidden rounded-2xl border border-[#DFC994] bg-gradient-to-br from-[#FFFBF0] via-[#FDFBF2] to-[#F3F9ED] shadow-[0_10px_28px_rgba(32,68,38,0.12)] dark:border-[#493D22] dark:from-[#1D1B13] dark:via-[#16231B] dark:to-[#122017] dark:shadow-[0_10px_28px_rgba(0,0,0,0.42)]">
        {/* Smooth 5-second countdown progress rail */}
        <div
          className="h-1.5 w-full bg-[#EFE5C8] dark:bg-[#273428]"
          role="progressbar"
          aria-label="Sisa waktu jeda reflektif"
          aria-valuemin={0}
          aria-valuemax={5}
          aria-valuenow={remainingSeconds}
          data-testid="reflective-progress-bar"
        >
          <div
            className={`h-full origin-left transition-transform duration-100 ease-linear ${
              isHeld
                ? 'bg-[#D9820B] dark:bg-[#F5B74B]'
                : 'bg-gradient-to-r from-[#D9820B] via-[#529B29] to-[#3D7F22] dark:from-[#F5B74B] dark:via-[#6CC24A] dark:to-[#4E9626]'
            }`}
            style={{ transform: `scaleX(${Math.max(0, progressRatio)})` }}
          />
        </div>

        <div className="p-3.5 sm:p-4">
          {/* Header row: badge + reference + countdown & controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#FEF3C7] px-2 py-0.5 font-extrabold text-[#9A5B00] dark:bg-[#332713] dark:text-[#F5C563]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Tadabbur Sejenak</span>
              </span>
              <span className="font-bold text-[#1D3523] tabular-nums dark:text-[#ECF3EC]">
                QS. {reflection.surahNameLatin} : {reflection.ayahNumber}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <span
                data-testid="reflective-countdown"
                className={`inline-flex min-h-[30px] items-center rounded-lg border px-2 text-xs font-extrabold tabular-nums ${
                  isHeld
                    ? 'border-[#E6C06C] bg-[#FFF4D1] text-[#8F5300] dark:border-[#6A501C] dark:bg-[#332713] dark:text-[#FCD34D]'
                    : 'border-[#D5E3CE] bg-white/90 text-[#2D6A1A] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#86DA68]'
                }`}
              >
                {isHeld ? 'Ditahan' : `${remainingSeconds} dtk`}
              </span>

              <button
                type="button"
                data-testid="reflective-hold-btn"
                aria-pressed={isHeld}
                onClick={onToggleHold}
                className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-[#D4E2CF] bg-white/95 px-2.5 py-1 text-xs font-bold text-[#2D4B32] transition-colors hover:bg-[#F1F8EE] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#CBE0CE] dark:hover:bg-[#22362A]"
              >
                {isHeld ? (
                  <>
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>Lanjutkan</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Tahan</span>
                  </>
                )}
              </button>

              <button
                type="button"
                data-testid="reflective-skip-btn"
                onClick={onContinue}
                className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg bg-[#3D7F22] px-3 py-1 text-xs font-bold text-white shadow-[0_2px_0_#295915] transition-colors hover:bg-[#336D1B] active:translate-y-0.5 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#295915]"
              >
                <span>Lanjut</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Translation quote */}
          {reflection.translationId && (
            <p
              data-testid="reflective-translation"
              className="mt-2.5 text-sm leading-relaxed font-medium text-[#1D3523] italic sm:text-[15px] dark:text-[#ECF3EC]"
            >
              “{reflection.translationId}”
            </p>
          )}

          {/* Contextual Tadabbur / Reflection Point */}
          <div
            data-testid="reflective-tadabbur"
            className="mt-2.5 rounded-xl border border-[#E5DAB9] bg-white/80 px-3 py-2.5 dark:border-[#2A3F31] dark:bg-[#111D16]/85"
          >
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D6A1A] dark:text-[#86DA68]">
              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{reflection.theme}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#364F3C] sm:text-[13px] dark:text-[#B8CEBC]">
              {reflection.tadabburPoint}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B7260] dark:text-[#8FA894]">
              <span>{reflection.referenceLabel}</span>
              <a
                href={reflection.kemenagUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[#2D6A1A] hover:underline dark:text-[#86DA68]"
              >
                <span>Tafsir Kemenag RI</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
