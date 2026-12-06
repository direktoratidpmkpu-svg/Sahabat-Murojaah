import { useMemo, useState } from 'react';
import { BookOpen, Search, Sparkles, X } from 'lucide-react';
import { ALL_SURAH_META } from '../data/surahRepository';
import type { GameMode } from '../game/mushafEngine';
import {
  filterKidsJuz30Surahs,
  type KidsJuz30StageId,
  type KidsJuz30Summary,
} from '../utils/kidsJuz30';
import { StarIcon } from './HudIcons';

interface KidsJuz30PanelProps {
  summary: KidsJuz30Summary;
  activeMode: GameMode;
  loadingSurahNumber: number | null;
  errorMessage: string | null;
  onStartSurah: (surahNumber: number, preferredJuz?: number) => void;
  onDismissError: () => void;
}

export function KidsJuz30Panel({
  summary,
  activeMode,
  loadingSurahNumber,
  errorMessage,
  onStartSurah,
  onDismissError,
}: KidsJuz30PanelProps) {
  const [activeStageId, setActiveStageId] =
    useState<KidsJuz30StageId>('tahap-1');
  const [searchQuery, setSearchQuery] = useState('');

  const isSearching = searchQuery.trim().length > 0;

  const activeStage = useMemo(
    () =>
      summary.stages.find((s) => s.stage.id === activeStageId) ??
      summary.stages[0],
    [activeStageId, summary.stages]
  );

  const starBySurah = useMemo(() => {
    const map = new Map<number, { bestStars: number; modeStars: number }>();
    for (const item of summary.orderedSurahs) {
      map.set(item.surah.number, {
        bestStars: item.bestStars,
        modeStars: item.modeStars,
      });
    }
    return map;
  }, [summary.orderedSurahs]);

  const searchMatches = useMemo(
    () => (isSearching ? filterKidsJuz30Surahs(ALL_SURAH_META, searchQuery) : []),
    [isSearching, searchQuery]
  );

  const visibleSurahs = isSearching
    ? searchMatches
    : activeStage.surahs.map((item) => item.surah);

  return (
    <section
      data-testid="kids-juz30-panel"
      aria-label="Peta Surat Juz 30 untuk Anak"
      className="flex flex-col rounded-2xl border border-[#D4E3D1] bg-white/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] lg:col-span-7 dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.35)]"
    >
      {/* Header + Juz 30 Only Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1A3321] dark:text-[#ECF3EC]">
            Peta Surat Juz 30 (Juz &apos;Amma)
          </h2>
          <p className="text-xs text-[#556D5B] dark:text-[#96AE9A]">
            37 surat pendek siap offline · diurutkan dari yang paling pendek (An-Nas → An-Naba&apos;)
          </p>
        </div>

        <div className="relative flex w-full items-center sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-[#6B8270] dark:text-[#829B87]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari surat Juz 30 (cth: An-Nas)"
            aria-label="Cari surat di Juz 30"
            data-testid="kids-juz30-search-input"
            className="h-10 w-full rounded-xl border border-[#D4E2D3] bg-[#F8FBF7] pr-8 pl-9 text-xs font-medium text-[#1D3523] placeholder:text-[#7A907F] focus:border-[#4E9626] focus:bg-white focus:outline-none dark:border-[#2C4535] dark:bg-[#111D16] dark:text-[#ECF3EC] dark:placeholder:text-[#748D79] dark:focus:border-[#6CC24A] dark:focus:bg-[#15241B]"
          />
          {isSearching && (
            <button
              type="button"
              aria-label="Hapus pencarian surat Juz 30"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#6B8270] hover:bg-[#EAF3E7] hover:text-[#1D3523] dark:text-[#8FA894] dark:hover:bg-[#23372B] dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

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

      {/* 3 Progressive Juz 30 Stage Tabs */}
      <div
        className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#EEF3E8] p-1 dark:bg-[#0F1B14]"
        role="tablist"
        aria-label="Pilih tahap hafalan Juz 30"
      >
        {summary.stages.map((stageItem) => {
          const selected = !isSearching && activeStageId === stageItem.stage.id;
          return (
            <button
              key={stageItem.stage.id}
              type="button"
              role="tab"
              data-testid={`kids-stage-${stageItem.stage.id}`}
              aria-selected={selected}
              onClick={() => {
                setSearchQuery('');
                setActiveStageId(stageItem.stage.id);
              }}
              className={`flex min-h-[48px] cursor-pointer flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
                selected
                  ? 'bg-white text-[#1A3321] shadow-xs dark:bg-[#23372B] dark:text-white'
                  : 'text-[#4E6954] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
              }`}
            >
              <span className="text-xs font-extrabold whitespace-nowrap sm:text-[13px]">
                {stageItem.stage.shortLabel}
              </span>
              <span className="text-[10px] font-semibold tabular-nums opacity-80">
                {stageItem.completedCount}/{stageItem.totalCount} surat
              </span>
            </button>
          );
        })}
      </div>

      {/* Stage Banner Summary */}
      {!isSearching && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE7DA] bg-[#F7FBF5] px-3.5 py-2.5 dark:border-[#2A4133] dark:bg-[#121F17]">
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
              {activeStage.stage.title}
            </div>
            <div className="text-[11px] text-[#556D5B] dark:text-[#96AE9A]">
              {activeStage.stage.description}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 text-xs font-extrabold text-[#9A5B00] tabular-nums dark:text-[#F5C563]">
            <StarIcon filled size={14} />
            <span>
              {activeStage.starsEarned}/{activeStage.maxStars}
            </span>
          </div>
        </div>
      )}

      {/* Surah Cards List */}
      <div className="mt-3.5 flex flex-1 flex-col">
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#38523E] dark:text-[#B9CEBC]">
          <span className="flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-[#3D7F22] dark:text-[#7AD458]" />
            {isSearching
              ? `Hasil Juz 30 (${visibleSurahs.length} surat)`
              : `${activeStage.stage.shortLabel} · ${visibleSurahs.length} Surat`}
          </span>
          <span className="font-medium text-[#607965] dark:text-[#8FA894]">
            Ketuk surat untuk mulai
          </span>
        </div>

        {visibleSurahs.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#D3E0D2] bg-[#F9FCF8] p-8 text-center dark:border-[#2A4133] dark:bg-[#121F17]">
            <Sparkles className="h-6 w-6 text-[#6B8B6F] dark:text-[#86DA68]" />
            <p className="mt-2 text-sm font-semibold text-[#2E4834] dark:text-[#DCEADB]">
              Surat tidak ditemukan di Juz 30
            </p>
            <p className="mt-0.5 text-xs text-[#647B68] dark:text-[#8FA894]">
              Mode Anak fokus pada 37 surat Juz &apos;Amma seperti An-Nas, Al-Falaq, Al-Ikhlas, hingga An-Naba&apos;.
            </p>
          </div>
        ) : (
          <div className="grid max-h-[390px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {visibleSurahs.map((surah) => {
              const starInfo = starBySurah.get(surah.number);
              const displayStars =
                activeMode === 'tebak-ayat' ||
                activeMode === 'tebak-arti' ||
                activeMode === 'tebak-murottal'
                  ? Math.max(starInfo?.bestStars ?? 0, starInfo?.modeStars ?? 0)
                  : (starInfo?.bestStars ?? 0);
              const isNextRecommended =
                summary.nextRecommendedSurah?.number === surah.number;
              const isLoading = loadingSurahNumber === surah.number;

              return (
                <button
                  key={surah.number}
                  type="button"
                  data-testid={`kids-surah-card-${surah.number}`}
                  disabled={loadingSurahNumber !== null}
                  onClick={() => onStartSurah(surah.number, 30)}
                  className={`group flex min-h-[68px] cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-150 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
                    isNextRecommended
                      ? 'border-[#5CA434] bg-[#F3FAF0] shadow-xs hover:border-[#3D7F22] hover:bg-[#EAF6E5] dark:border-[#57AE34] dark:bg-[#172B1E] dark:hover:bg-[#1D3525]'
                      : 'border-[#DCE7DA] bg-[#FCFDFB] hover:border-[#4E9626] hover:bg-[#F3FAF0] dark:border-[#263B2F] dark:bg-[#121E17] dark:hover:border-[#6CC24A] dark:hover:bg-[#192B20]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold tabular-nums transition-colors ${
                        isNextRecommended
                          ? 'bg-[#3D7F22] text-white'
                          : 'bg-[#EAF4E6] text-[#2D6A1A] group-hover:bg-[#4E9626] group-hover:text-white dark:bg-[#1E3325] dark:text-[#86DA68] dark:group-hover:bg-[#4E9626] dark:group-hover:text-white'
                      }`}
                    >
                      {surah.number}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
                          {isLoading ? 'Memuat...' : surah.nameLatin}
                        </span>
                        {isNextRecommended && (
                          <span className="shrink-0 text-[10px] font-extrabold text-[#2D6A1A] dark:text-[#86DA68]">
                            · Lanjut
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[11px] font-medium text-[#5A725E] tabular-nums dark:text-[#8FA894]">
                        {surah.numberOfAyahs} ayat · Offline
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span
                      className="font-quran text-lg leading-snug text-[#2F6A1B] dark:text-[#86DA68]"
                      dir="rtl"
                    >
                      {surah.nameArabic.replace(/^سُورَةُ\s*/, '')}
                    </span>
                    <span
                      className="flex items-center gap-0.5"
                      aria-label={`${displayStars} dari 3 bintang`}
                    >
                      {[1, 2, 3].map((s) => (
                        <StarIcon
                          key={s}
                          filled={s <= displayStars}
                          size={12}
                        />
                      ))}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
