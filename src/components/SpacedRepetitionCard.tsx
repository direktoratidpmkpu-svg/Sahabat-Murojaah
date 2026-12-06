import { useMemo } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Play,
  Sparkles,
} from 'lucide-react';
import type { ProgressStore } from '../utils/progressStorage';
import {
  getSpacedRepetitionSummary,
  type SrsQueueItem,
} from '../utils/spacedRepetition';

interface SpacedRepetitionCardProps {
  progress: ProgressStore;
  variant: 'compact' | 'full';
  disabled?: boolean;
  loadingSurahNumber?: number | null;
  onStartSurah: (surahNumber: number) => void;
  onOpenProgressTab?: () => void;
}

function DueStatusText({ item }: { item: SrsQueueItem }) {
  if (item.status === 'overdue') {
    return (
      <span className="inline-flex items-center gap-1 font-bold text-[#B45309] dark:text-[#F5B74B]">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{item.dueLabel}</span>
      </span>
    );
  }
  if (item.status === 'due-today') {
    return (
      <span className="inline-flex items-center gap-1 font-bold text-[#2D6A1A] dark:text-[#86DA68]">
        <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{item.dueLabel}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 font-semibold text-[#566E5B] dark:text-[#96AE9A]">
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#3D7F22] dark:text-[#7AD458]" aria-hidden="true" />
      <span>{item.dueLabel}</span>
    </span>
  );
}

export function SpacedRepetitionCard({
  progress,
  variant,
  disabled = false,
  loadingSurahNumber = null,
  onStartSurah,
  onOpenProgressTab,
}: SpacedRepetitionCardProps) {
  const summary = useMemo(
    () =>
      getSpacedRepetitionSummary({
        srsSchedule: progress.srsSchedule,
        records: progress.records,
        mistakes: progress.mistakes,
      }),
    [progress.srsSchedule, progress.records, progress.mistakes]
  );

  // Compact recommendation card for the Mulai tab
  if (variant === 'compact') {
    const top = summary.topRecommendation;

    if (top) {
      const isLoading = loadingSurahNumber === top.surah.number;
      const isOverdue = top.status === 'overdue';
      return (
        <div
          data-testid="srs-recommendation-card"
          data-srs-status={top.status}
          className={`mt-4 rounded-xl border p-4 ${
            isOverdue
              ? 'border-[#E6CFA0] bg-[#FFFBF0] dark:border-[#4B3D1F] dark:bg-[#1E1A11]'
              : 'border-[#C6DFBF] bg-[#F3FAF0] dark:border-[#2B4734] dark:bg-[#112017]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#1A3321] dark:text-[#ECF3EC]">
              <CalendarClock
                className={`h-3.5 w-3.5 shrink-0 ${
                  isOverdue
                    ? 'text-[#B45309] dark:text-[#F5B74B]'
                    : 'text-[#2D6A1A] dark:text-[#86DA68]'
                }`}
                aria-hidden="true"
              />
              <span>Jadwal Murojaah Otomatis</span>
            </span>
            <span className="text-[11px] font-semibold text-[#546E58] tabular-nums dark:text-[#96AE9A]">
              {summary.dueItems.length} surat perlu diulang · retensi ~
              {top.retentionPercent}%
            </span>
          </div>

          <div className="mt-2 flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate font-display text-xl font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                Surah {top.surah.nameLatin}
              </h2>
              <p className="mt-0.5 text-xs text-[#4B6350] dark:text-[#A4BBA8]">
                <DueStatusText item={top} />
                <span className="mx-1.5 opacity-60" aria-hidden="true">
                  ·
                </span>
                <span>{top.reasonLabel}</span>
              </p>
            </div>
            <span
              className="shrink-0 font-quran text-2xl text-[#2D6A1A] dark:text-[#86DA68]"
              dir="rtl"
            >
              {top.surah.nameArabic.replace(/^سُورَةُ\s*/, '')}
            </span>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-start="true"
              data-testid="srs-start-due-btn"
              disabled={disabled}
              onClick={() => onStartSurah(top.surah.number)}
              className="flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#3D7F22] px-4 py-2.5 text-sm font-bold whitespace-nowrap text-white shadow-[0_3px_0_#295915] transition-all duration-150 hover:bg-[#336D1B] active:translate-y-0.5 active:shadow-none disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915]"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>
                {isLoading
                  ? 'Membuka Surat...'
                  : `Murojaah ${top.surah.nameLatin}`}
              </span>
            </button>

            {summary.dueItems.length > 1 && onOpenProgressTab && (
              <button
                type="button"
                onClick={onOpenProgressTab}
                className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#C6DEC3] bg-white px-3.5 py-2 text-xs font-bold whitespace-nowrap text-[#2D6A1A] transition-colors hover:bg-[#EFF8EA] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#9BE382] dark:hover:bg-[#22372A]"
              >
                +{summary.dueItems.length - 1} lainnya
              </button>
            )}
          </div>
        </div>
      );
    }

    // No overdue Surahs: either all caught up OR brand-new user starter card
    const suggested = summary.suggestedNewSurah;
    if (!suggested) return null;

    const isAllCaughtUp = summary.totalTrackedCount > 0;
    const nextUpcoming = summary.upcomingItems[0];
    const isLoading = loadingSurahNumber === suggested.number;

    return (
      <div
        data-testid="srs-recommendation-card"
        data-srs-status={isAllCaughtUp ? 'caught-up' : 'starter'}
        className="mt-4 rounded-xl border border-[#DCE5C8] bg-[#F5F9EE] p-4 dark:border-[#293E30] dark:bg-[#111E16]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#3C6537] dark:text-[#8FB88D]">
          <span className="inline-flex items-center gap-1.5">
            {isAllCaughtUp ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isAllCaughtUp
                ? 'Jadwal Hari Ini Terjaga'
                : 'Mulai Jadwal Murojaah Otomatis'}
            </span>
          </span>
          <span className="tabular-nums text-[#5A725E] dark:text-[#96AE9A]">
            {isAllCaughtUp && nextUpcoming
              ? `Ulang berikut: ${nextUpcoming.surah.nameLatin} (${nextUpcoming.dueLabel})`
              : `${suggested.numberOfAyahs} Ayat · Siap Offline`}
          </span>
        </div>

        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate font-display text-xl font-bold text-[#1A3321] dark:text-[#ECF3EC]">
              Surah {suggested.nameLatin}
            </h2>
            <p className="mt-0.5 text-xs text-[#546E58] dark:text-[#96AE9A]">
              {isAllCaughtUp
                ? `Semua ${summary.totalTrackedCount} surat terjaga. Tambah hafalan baru hari ini:`
                : 'Selesaikan 1 surat untuk mengaktifkan pengingat ulang otomatis.'}
            </p>
          </div>
          <span
            className="shrink-0 font-quran text-2xl text-[#3D7F22] dark:text-[#86DA68]"
            dir="rtl"
          >
            {suggested.nameArabic.replace(/^سُورَةُ\s*/, '')}
          </span>
        </div>

        <button
          type="button"
          data-start="true"
          data-testid="srs-start-suggested-btn"
          disabled={disabled}
          onClick={() => onStartSurah(suggested.number)}
          className="mt-3.5 flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#3D7F22] px-5 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_#295915] transition-all duration-150 hover:bg-[#336D1B] active:translate-y-0.5 active:shadow-none disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915]"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>
            {isLoading
              ? 'Membuka Surat...'
              : `Mulai Murojaah ${suggested.nameLatin}`}
          </span>
        </button>
      </div>
    );
  }

  // Full SRS Queue section for the Progres tab
  return (
    <section
      aria-label="Jadwal Murojaah Otomatis (Spaced Repetition)"
      data-testid="srs-schedule-section"
      className="rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2]/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.3)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF4E6] text-[#2D6A1A] dark:bg-[#1E3524] dark:text-[#82D665]"
          >
            <CalendarClock className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[#1A3321] sm:text-xl dark:text-[#ECF3EC]">
              Jadwal Murojaah Otomatis
            </h2>
            <p className="text-xs text-[#556D5B] dark:text-[#96AE9A]">
              Interval pengulangan menyesuaikan kekuatan hafalan dan akurasi Anda (metode pengulangan berjarak).
            </p>
          </div>
        </div>

        <div className="text-xs font-semibold text-[#546E58] tabular-nums dark:text-[#96AE9A]">
          <strong className="text-[#1A3321] dark:text-[#ECF3EC]">
            {summary.dueItems.length}
          </strong>{' '}
          perlu diulang ·{' '}
          <strong className="text-[#1A3321] dark:text-[#ECF3EC]">
            {summary.upcomingItems.length}
          </strong>{' '}
          terjaga
        </div>
      </div>

      {summary.totalTrackedCount === 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#D3E0D2] bg-white/80 px-4 py-4 dark:border-[#2A4133] dark:bg-[#121F17]">
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#1A3321] dark:text-[#ECF3EC]">
              Jadwal murojaah Anda masih kosong
            </p>
            <p className="mt-0.5 text-xs text-[#556D5B] dark:text-[#96AE9A]">
              Tuntaskan 1 surat agar aplikasi menjadwalkan waktu ulang optimal (1 → 3 → 7 hari dst.) secara otomatis.
            </p>
          </div>
          {summary.suggestedNewSurah && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onStartSurah(summary.suggestedNewSurah!.number)}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#3D7F22] px-4 py-2 text-xs font-bold whitespace-nowrap text-white shadow-[0_2px_0_#295915] hover:bg-[#336D1B] disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Mulai {summary.suggestedNewSurah.nameLatin}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {summary.dueItems.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-[#3D5742] dark:text-[#B9CEBC]">
                Prioritas Murojaah Hari Ini ({summary.dueItems.length})
              </h3>
              <ul className="mt-2 divide-y divide-[#E7E2CE] rounded-xl border border-[#E2DCCA] bg-white/90 dark:divide-[#24382B] dark:border-[#263B2F] dark:bg-[#121F17]">
                {summary.dueItems.slice(0, 6).map((item) => {
                  const isLoading = loadingSurahNumber === item.surah.number;
                  return (
                    <li
                      key={item.surah.number}
                      data-testid={`srs-due-row-${item.surah.number}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF4E6] text-xs font-bold text-[#2D6A1A] tabular-nums dark:bg-[#1E3325] dark:text-[#86DA68]">
                          {item.surah.number}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <span className="font-display text-sm font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                              {item.surah.nameLatin}
                            </span>
                            <span className="text-xs">
                              <DueStatusText item={item} />
                            </span>
                          </div>
                          <p className="text-[11px] text-[#556D5B] tabular-nums dark:text-[#96AE9A]">
                            {item.reasonLabel} · Retensi ~{item.retentionPercent}%
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onStartSurah(item.surah.number)}
                        className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#3D7F22] px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white shadow-[0_2px_0_#295915] hover:bg-[#336D1B] disabled:opacity-60"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>{isLoading ? 'Memuat...' : 'Murojaah'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {summary.upcomingItems.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-[#3D5742] dark:text-[#B9CEBC]">
                Jadwal Terjaga Berikutnya ({summary.upcomingItems.length})
              </h3>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {summary.upcomingItems.slice(0, 6).map((item) => (
                  <button
                    key={item.surah.number}
                    type="button"
                    disabled={disabled}
                    onClick={() => onStartSurah(item.surah.number)}
                    className="flex min-h-[54px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#DCE7DA] bg-white/85 px-3 py-2 text-left transition-colors hover:border-[#4E9626] hover:bg-[#F3FAF0] disabled:opacity-60 dark:border-[#24372B] dark:bg-[#121E17] dark:hover:border-[#6CC24A] dark:hover:bg-[#192B20]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                        {item.surah.number}. {item.surah.nameLatin}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#566E5B] tabular-nums dark:text-[#96AE9A]">
                        {item.dueLabel} · interval {item.record.intervalDays} hr
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-[#2D6A1A] tabular-nums dark:text-[#86DA68]">
                      {item.retentionPercent}%
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
