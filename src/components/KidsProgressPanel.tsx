import { Award, Play, Sparkles } from 'lucide-react';
import type { KidsJuz30Summary } from '../utils/kidsJuz30';
import { StarIcon } from './HudIcons';

interface KidsProgressPanelProps {
  summary: KidsJuz30Summary;
  loadingSurahNumber: number | null;
  onStartSurah: (surahNumber: number, preferredJuz?: number) => void;
}

export function KidsProgressPanel({
  summary,
  loadingSurahNumber,
  onStartSurah,
}: KidsProgressPanelProps) {
  return (
    <div data-testid="kids-progress-panel" className="space-y-6">
      {/* Hero Star Trophy Card */}
      <section
        aria-label="Ringkasan Bintang Juz 30"
        className="rounded-2xl border border-[#DFC994] bg-gradient-to-br from-[#FFFBF0] via-[#FDFBF2] to-[#F2FAF0] p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] sm:p-6 dark:border-[#413A22] dark:from-[#1D1B12] dark:via-[#16241C] dark:to-[#122218] dark:shadow-[0_14px_34px_rgba(0,0,0,0.35)]"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#9A5B00] dark:text-[#F5C563]">
              <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Papan Bintang Juz 30</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#1A3321] sm:text-[28px] dark:text-[#ECF3EC]">
              {summary.rankTitle}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#47624C] dark:text-[#A3B9A7]">
              {summary.rankMessage}
            </p>
          </div>

          {summary.nextRecommendedSurah && (
            <button
              type="button"
              data-testid="kids-progress-continue-btn"
              disabled={loadingSurahNumber !== null}
              onClick={() => onStartSurah(summary.nextRecommendedSurah!.number, 30)}
              className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[#3D7F22] px-5 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_#295915] transition-all hover:bg-[#336D1B] active:translate-y-0.5 active:shadow-none disabled:opacity-60"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>
                Latih {summary.nextRecommendedSurah.nameLatin}
              </span>
            </button>
          )}
        </div>

        {/* 3 Clear Metrics */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-xl border border-[#E5DAB9] bg-white/90 p-3.5 dark:border-[#2F3F2E] dark:bg-[#121F17]">
            <span className="block text-[11px] font-bold text-[#667B69] dark:text-[#8FA894]">
              Bintang Juz 30
            </span>
            <div className="mt-1 flex items-center gap-1.5 font-display text-xl font-extrabold text-[#1A3321] tabular-nums sm:text-2xl dark:text-[#ECF3EC]">
              <StarIcon filled size={18} />
              <span>
                {summary.totalStars}
                <span className="text-xs font-semibold text-[#667B69] dark:text-[#8FA894]">
                  /{summary.maxStars}
                </span>
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[#DCE7DA] bg-white/90 p-3.5 dark:border-[#263B2F] dark:bg-[#121F17]">
            <span className="block text-[11px] font-bold text-[#667B69] dark:text-[#8FA894]">
              Surat Tuntas
            </span>
            <div className="mt-1 font-display text-xl font-extrabold text-[#1A3321] tabular-nums sm:text-2xl dark:text-[#ECF3EC]">
              {summary.completedSurahs}
              <span className="text-xs font-semibold text-[#667B69] dark:text-[#8FA894]">
                /{summary.totalSurahs}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[#DCE7DA] bg-white/90 p-3.5 dark:border-[#263B2F] dark:bg-[#121F17]">
            <span className="block text-[11px] font-bold text-[#667B69] dark:text-[#8FA894]">
              Sempurna 3★
            </span>
            <div className="mt-1 font-display text-xl font-extrabold text-[#2D6A1A] tabular-nums sm:text-2xl dark:text-[#86DA68]">
              {summary.threeStarSurahs}
              <span className="text-xs font-semibold text-[#667B69] dark:text-[#8FA894]">
                {' '}
                surat
              </span>
            </div>
          </div>
        </div>

        {/* Overall Juz 30 Progress Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-bold text-[#3D5742] tabular-nums dark:text-[#B9CEBC]">
            <span>Kemajuan Hafalan Juz &apos;Amma</span>
            <span>{summary.percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={summary.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Persentase kemajuan surat Juz 30"
            className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-[#E3EDE0] dark:bg-[#1F3126]"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4E9626] to-[#74BE3F] transition-all duration-300"
              style={{ width: `${summary.percent}%` }}
            />
          </div>
        </div>
      </section>

      {/* 3 Stage Breakdown Cards */}
      <section
        aria-label="Kemajuan Tiga Tahap Juz 30"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        {summary.stages.map((stageItem) => (
          <div
            key={stageItem.stage.id}
            className="flex flex-col justify-between rounded-2xl border border-[#D4E3D1] bg-white/95 p-4 shadow-[0_10px_24px_rgba(32,68,38,0.08)] dark:border-[#263B2F] dark:bg-[#16241C]/95"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#2D6A1A] dark:text-[#86DA68]">
                  {stageItem.stage.shortLabel}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#9A5B00] tabular-nums dark:text-[#F5C563]">
                  <StarIcon filled size={13} />
                  <span>
                    {stageItem.starsEarned}/{stageItem.maxStars}
                  </span>
                </span>
              </div>
              <h3 className="mt-1 font-display text-base font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                {stageItem.stage.title.replace(/^Tahap \d · /, '')}
              </h3>
              <p className="mt-0.5 text-xs text-[#556D5B] dark:text-[#96AE9A]">
                {stageItem.stage.description}
              </p>

              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#4B6651] tabular-nums dark:text-[#9CB3A1]">
                  <span>
                    {stageItem.completedCount}/{stageItem.totalCount} surat tuntas
                  </span>
                  <span>{stageItem.percent}%</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#E8F0E5] dark:bg-[#1E3126]">
                  <div
                    className="h-full rounded-full bg-[#4E9626] transition-all duration-300 dark:bg-[#6CC24A]"
                    style={{ width: `${stageItem.percent}%` }}
                  />
                </div>
              </div>
            </div>

            {stageItem.nextSurah && (
              <button
                type="button"
                disabled={loadingSurahNumber !== null}
                onClick={() => onStartSurah(stageItem.nextSurah!.number, 30)}
                className="mt-4 flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#CBE0CC] bg-[#F3FAF0] px-3 py-2 text-xs font-bold text-[#1F4A17] transition-colors hover:border-[#4E9626] hover:bg-[#E7F5E1] disabled:opacity-60 dark:border-[#2C4735] dark:bg-[#192B20] dark:text-[#B9E8A8] dark:hover:bg-[#22392B]"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Latih {stageItem.nextSurah.nameLatin}</span>
              </button>
            )}
          </div>
        ))}
      </section>

      {/* Complete 37-Surah Star Checklist */}
      <section
        aria-label="Daftar 37 Surat Juz 30"
        className="rounded-2xl border border-[#D4E3D1] bg-white/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.08)] dark:border-[#263B2F] dark:bg-[#16241C]/95"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#1A3321] dark:text-[#ECF3EC]">
              Koleksi Bintang 37 Surat Juz &apos;Amma
            </h3>
            <p className="text-xs text-[#556D5B] dark:text-[#96AE9A]">
              Ketuk surat mana saja untuk langsung berlatih dan menambah bintang.
            </p>
          </div>
          <span className="text-xs font-bold text-[#2D6A1A] tabular-nums dark:text-[#86DA68]">
            Urutan: An-Nas (114) → An-Naba&apos; (78)
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {summary.orderedSurahs.map((item) => {
            const isMastered = item.bestStars >= 3;
            const isDone = item.bestStars > 0;
            return (
              <button
                key={item.surah.number}
                type="button"
                disabled={loadingSurahNumber !== null}
                onClick={() => onStartSurah(item.surah.number, 30)}
                className={`flex min-h-[66px] cursor-pointer flex-col justify-between rounded-xl border p-2.5 text-left transition-colors disabled:opacity-60 ${
                  isMastered
                    ? 'border-[#BBD9AE] bg-[#F1FAF0] hover:border-[#4E9626] dark:border-[#2E5434] dark:bg-[#162A1E]'
                    : isDone
                      ? 'border-[#E5DAB9] bg-[#FFFDF5] hover:border-[#C67B0C] dark:border-[#413922] dark:bg-[#1B1A13]'
                      : 'border-[#E2EBE1] bg-[#FAFDF9] hover:border-[#8BC076] dark:border-[#24372B] dark:bg-[#121F17]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-[#607965] tabular-nums dark:text-[#8FA894]">
                    #{item.surah.number}
                  </span>
                  <span
                    className="flex items-center gap-0.5"
                    aria-label={`${item.bestStars} dari 3 bintang`}
                  >
                    {[1, 2, 3].map((s) => (
                      <StarIcon
                        key={s}
                        filled={s <= item.bestStars}
                        size={11}
                      />
                    ))}
                  </span>
                </div>
                <div className="mt-1 truncate text-xs font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
                  {item.surah.nameLatin}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
