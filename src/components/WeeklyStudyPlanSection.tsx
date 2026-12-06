import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  Compass,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { isSurahBundledOffline } from '../data/surahRepository';
import type { ProgressStore } from '../utils/progressStorage';
import {
  generateWeeklyStudyPlan,
  type StudyFocusType,
  type StudyPlanOrder,
  type StudyPlanPace,
  type StudyPlanPreferences,
} from '../utils/weeklyStudyPlan';

interface WeeklyStudyPlanSectionProps {
  progress: ProgressStore;
  disabled?: boolean;
  onUpdateStudyPlanPrefs: (next: StudyPlanPreferences) => void;
  onStartTask: (surahNumber: number, juz: number, startAyah: number) => void;
}

const FOCUS_META: Record<
  StudyFocusType,
  { label: string; dotClass: string; badgeClass: string }
> = {
  perbaikan: {
    label: 'Perbaikan',
    dotClass: 'bg-[#D97706] dark:bg-[#F5B74B]',
    badgeClass:
      'border-[#F0D39A] bg-[#FFF8E6] text-[#9A5B00] dark:border-[#5C4519] dark:bg-[#2F2411] dark:text-[#FCD34D]',
  },
  murojaah: {
    label: 'Murojaah',
    dotClass: 'bg-[#2B7A78] dark:bg-[#5EEAD4]',
    badgeClass:
      'border-[#BDE3DE] bg-[#EDF9F7] text-[#1D5E5B] dark:border-[#244E4B] dark:bg-[#132927] dark:text-[#86E6DC]',
  },
  'target-baru': {
    label: 'Cakupan 30 Juz',
    dotClass: 'bg-[#3D7F22] dark:bg-[#6CC24A]',
    badgeClass:
      'border-[#C8DFC0] bg-[#F1F8EE] text-[#2D6A1A] dark:border-[#2B4A34] dark:bg-[#16291D] dark:text-[#86DA68]',
  },
  evaluasi: {
    label: 'Evaluasi Pekan',
    dotClass: 'bg-[#6D5BD0] dark:bg-[#A78BFA]',
    badgeClass:
      'border-[#D5CEF2] bg-[#F4F2FC] text-[#4C3B9E] dark:border-[#3A3163] dark:bg-[#1E1A33] dark:text-[#C4B5FD]',
  },
};

export function WeeklyStudyPlanSection({
  progress,
  disabled = false,
  onUpdateStudyPlanPrefs,
  onStartTask,
}: WeeklyStudyPlanSectionProps) {
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0);

  const prefs = progress.studyPlanPrefs;
  const plan = useMemo(
    () => generateWeeklyStudyPlan(progress, prefs),
    [progress, prefs]
  );

  const selectedDay = plan.days[selectedDayIndex] ?? plan.days[0];
  const todayPct = Math.min(
    100,
    Math.round(
      (plan.todayVersesDone / Math.max(1, plan.days[0]?.targetVerses ?? 1)) *
        100
    )
  );
  const todayComplete =
    plan.days[0] !== undefined &&
    plan.todayVersesDone >= plan.days[0].targetVerses;

  const quranCoveragePct = Math.min(
    100,
    Math.round((plan.masteredVersesCount / plan.totalQuranVerses) * 100)
  );

  const handleChangePace = (pace: StudyPlanPace) => {
    onUpdateStudyPlanPrefs({ ...prefs, pace, customDailyVerses: null });
  };

  const handleChangeOrder = (startOrder: StudyPlanOrder) => {
    onUpdateStudyPlanPrefs({ ...prefs, startOrder });
  };

  const handleAdjustVerses = (delta: number) => {
    const next = Math.max(
      5,
      Math.min(120, plan.effectiveDailyVerses + delta)
    );
    onUpdateStudyPlanPrefs({ ...prefs, customDailyVerses: next });
  };

  const handleResetAuto = () => {
    onUpdateStudyPlanPrefs({ ...prefs, customDailyVerses: null });
  };

  return (
    <section
      aria-label="Rencana Belajar Mingguan 30 Juz"
      data-testid="weekly-study-plan"
      className="mt-6 rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2]/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.08)] sm:p-6 dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.35)]"
    >
      {/* Header Row */}
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF5E5] text-[#2D6A1A] dark:bg-[#1E3325] dark:text-[#86DA68]">
              <CalendarRange className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-extrabold text-[#1A3321] sm:text-xl dark:text-[#ECF3EC]">
              Rencana Belajar Mingguan
            </h2>
            <span
              data-testid="study-plan-weekly-total"
              className="rounded-lg border border-[#CDE2C5] bg-[#F2F9EE] px-2.5 py-0.5 text-xs font-bold text-[#2D6A1A] tabular-nums dark:border-[#2E4D37] dark:bg-[#172A1E] dark:text-[#86DA68]"
            >
              {plan.weeklyTotalVerses} ayat / pekan
            </span>
          </div>
          <p
            data-testid="study-plan-adaptation-note"
            className="mt-2 text-xs leading-relaxed text-[#4E6853] sm:text-[13px] dark:text-[#9AB29E]"
          >
            {plan.adaptationNote}
          </p>
        </div>

        {/* 30-Juz Coverage Summary Tile */}
        <div className="flex w-full flex-col gap-1 rounded-xl border border-[#E2DCC4] bg-[#F8F5E8] px-3.5 py-2.5 text-xs tabular-nums sm:w-auto sm:shrink-0 dark:border-[#2C4234] dark:bg-[#111D16]">
          <div className="flex items-center justify-between gap-4 font-bold text-[#1A3321] dark:text-[#ECF3EC]">
            <span className="inline-flex items-center gap-1.5">
              <Compass
                className="h-3.5 w-3.5 text-[#3D7F22] dark:text-[#86DA68]"
                aria-hidden="true"
              />
              <span>Cakupan 30 Juz</span>
            </span>
            <span>{quranCoveragePct}%</span>
          </div>
          <div className="text-[11px] text-[#556D5B] dark:text-[#96AE9A]">
            {plan.masteredVersesCount.toLocaleString('id-ID')} /{' '}
            {plan.totalQuranVerses.toLocaleString('id-ID')} ayat ·{' '}
            {plan.coveredJuzCount}/30 Juz
          </div>
          <div
            data-testid="study-plan-estimate"
            className="text-[11px] font-semibold text-[#2D6A1A] dark:text-[#86DA68]"
          >
            {plan.estimatedWeeksTo30Juz === 0
              ? 'Masyaallah, seluruh 30 Juz tercakup!'
              : `Estimasi khatam 30 Juz: ~${plan.estimatedWeeksTo30Juz} pekan`}
          </div>
        </div>
      </div>

      {/* Generator Controls: Pace, 30-Juz Direction, Daily Verse Fine-Tune */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E0CC] bg-white/85 p-3 dark:border-[#253A2E] dark:bg-[#111D16]">
        <div className="flex flex-wrap items-center gap-3">
          {/* Pace Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-[#4B6450] dark:text-[#96AE9A]">
              Ritme:
            </span>
            <div
              role="group"
              aria-label="Pilih ritme rencana belajar"
              className="inline-flex rounded-lg bg-[#EEF3E8] p-0.5 dark:bg-[#0C1610]"
            >
              {(
                [
                  { id: 'ringan', label: 'Ringan' },
                  { id: 'seimbang', label: 'Seimbang' },
                  { id: 'intensif', label: 'Intensif' },
                ] as Array<{ id: StudyPlanPace; label: string }>
              ).map((item) => {
                const active = prefs.pace === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`plan-pace-${item.id}`}
                    aria-pressed={active}
                    onClick={() => handleChangePace(item.id)}
                    className={`min-h-[30px] cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                        : 'text-[#546E58] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 30-Juz Order Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-[#4B6450] dark:text-[#96AE9A]">
              Urutan:
            </span>
            <div
              role="group"
              aria-label="Pilih urutan cakupan 30 Juz"
              className="inline-flex rounded-lg bg-[#EEF3E8] p-0.5 dark:bg-[#0C1610]"
            >
              {(
                [
                  { id: 'juz-30-ke-1', label: 'Juz 30 → 1' },
                  { id: 'juz-1-ke-30', label: 'Juz 1 → 30' },
                ] as Array<{ id: StudyPlanOrder; label: string }>
              ).map((item) => {
                const active = prefs.startOrder === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`plan-order-${item.id}`}
                    aria-pressed={active}
                    onClick={() => handleChangeOrder(item.id)}
                    className={`min-h-[30px] cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                        : 'text-[#546E58] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Daily Verse Target Stepper */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-[#4B6450] dark:text-[#96AE9A]">
            Porsi Harian:
          </span>
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#D4E2D3] bg-[#F8FBF7] px-1 py-0.5 dark:border-[#2C4535] dark:bg-[#16241C]">
            <button
              type="button"
              data-testid="plan-verses-minus"
              aria-label="Kurangi target ayat harian"
              disabled={plan.effectiveDailyVerses <= 5}
              onClick={() => handleAdjustVerses(-3)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#27472C] hover:bg-[#EAF4E6] disabled:opacity-40 dark:text-[#D9EAD8] dark:hover:bg-[#22362A]"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span
              data-testid="plan-daily-verses-value"
              className="min-w-[66px] text-center text-xs font-extrabold text-[#1A3321] tabular-nums dark:text-[#ECF3EC]"
            >
              {plan.effectiveDailyVerses} ayat
            </span>
            <button
              type="button"
              data-testid="plan-verses-plus"
              aria-label="Tambah target ayat harian"
              disabled={plan.effectiveDailyVerses >= 120}
              onClick={() => handleAdjustVerses(3)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#27472C] hover:bg-[#EAF4E6] disabled:opacity-40 dark:text-[#D9EAD8] dark:hover:bg-[#22362A]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          {prefs.customDailyVerses !== null && (
            <button
              type="button"
              onClick={handleResetAuto}
              title={`Kembalikan saran otomatis (${plan.recommendedDailyVerses} ayat/hari)`}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-[11px] font-bold text-[#2D6A1A] hover:bg-[#EAF4E6] dark:text-[#86DA68] dark:hover:bg-[#1E3325]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Otomatis</span>
            </button>
          )}
        </div>
      </div>

      {/* 7-Day Selector Strip */}
      <div
        role="tablist"
        aria-label="Jadwal 7 hari rencana belajar"
        className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-7"
      >
        {plan.days.map((day) => {
          const isSelected = day.dayIndex === selectedDay.dayIndex;
          const focus = FOCUS_META[day.focusType];
          const isDone = day.isToday && todayComplete;

          return (
            <button
              key={day.dateKey}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-testid={`study-plan-day-${day.dayIndex}`}
              onClick={() => setSelectedDayIndex(day.dayIndex)}
              className={`flex min-h-[68px] cursor-pointer flex-col items-center justify-between rounded-xl border px-2 py-2 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
                isSelected
                  ? 'border-[#3D7F22] bg-[#3D7F22] text-white shadow-xs dark:border-[#6CC24A] dark:bg-[#336D1B]'
                  : 'border-[#DCE7DA] bg-white text-[#1E3524] hover:border-[#6BB242] hover:bg-[#F3FAF0] dark:border-[#263B2F] dark:bg-[#121E17] dark:text-[#DCEADB] dark:hover:border-[#57AE34] dark:hover:bg-[#192B20]'
              }`}
            >
              <div className="flex items-center gap-1 text-[11px] font-bold">
                <span>{day.shortLabel}</span>
                {isDone && (
                  <CheckCircle2
                    className={`h-3 w-3 ${isSelected ? 'text-white' : 'text-[#3D7F22] dark:text-[#86DA68]'}`}
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="text-sm font-extrabold tabular-nums">
                {day.targetVerses}{' '}
                <span className="text-[10px] font-semibold opacity-85">
                  ayat
                </span>
              </div>

              <div className="flex items-center gap-1 text-[10px] font-semibold opacity-85">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    isSelected ? 'bg-white/90' : focus.dotClass
                  }`}
                />
                <span className="tabular-nums">Juz {day.primaryJuz}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Task Details */}
      <div
        role="tabpanel"
        data-testid="study-plan-day-detail"
        className="mt-4 rounded-xl border border-[#DFDFC7] bg-white/95 p-4 dark:border-[#263B2F] dark:bg-[#121F17]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-base font-bold text-[#1A3321] dark:text-[#ECF3EC]">
              {selectedDay.fullLabel}
            </h3>
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${FOCUS_META[selectedDay.focusType].badgeClass}`}
            >
              {FOCUS_META[selectedDay.focusType].label}
            </span>
          </div>

          <span className="text-xs font-bold text-[#2D6A1A] tabular-nums dark:text-[#86DA68]">
            Target: {selectedDay.targetVerses} ayat ({selectedDay.tasks.length}{' '}
            sesi)
          </span>
        </div>

        {/* Live Progress Bar for Today */}
        {selectedDay.isToday && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#546E58] tabular-nums dark:text-[#96AE9A]">
              <span>
                Progres hari ini:{' '}
                <strong className="text-[#1A3321] dark:text-[#ECF3EC]">
                  {plan.todayVersesDone}
                </strong>{' '}
                / {selectedDay.targetVerses} ayat
              </span>
              <span>{todayComplete ? 'Target hari ini tuntas!' : `${todayPct}%`}</span>
            </div>
            <div
              className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E3EDE0] dark:bg-[#1E3125]"
              role="progressbar"
              aria-valuenow={todayPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres rencana belajar hari ini"
            >
              <div
                className="h-full origin-left rounded-full bg-[#3D7F22] transition-transform duration-200 dark:bg-[#6CC24A]"
                style={{ transform: `scaleX(${Math.max(0.02, todayPct / 100)})` }}
              />
            </div>
          </div>
        )}

        {/* Concrete Clickable Surah/Ayah Range Tasks */}
        <div
          className={`mt-3.5 grid grid-cols-1 gap-2.5 ${
            selectedDay.tasks.length === 1
              ? 'md:max-w-lg'
              : selectedDay.tasks.length === 2
                ? 'md:grid-cols-2'
                : 'md:grid-cols-3'
          }`}
        >
          {selectedDay.tasks.map((task) => {
            const offlineReady = isSurahBundledOffline(task.surahNumber);
            const ayahRangeLabel =
              task.startAyah === task.endAyah
                ? `Ayat ${task.startAyah}`
                : `Ayat ${task.startAyah}–${task.endAyah}`;

            return (
              <div
                key={task.id}
                data-testid="study-plan-task-card"
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#DCE7DA] bg-[#FAFDF8] p-3.5 dark:border-[#263B2F] dark:bg-[#16241C]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#56705B] tabular-nums dark:text-[#96AE9A]">
                    <span>
                      Juz {task.juz} · {task.verseCount} ayat
                    </span>
                    <span>{offlineReady ? 'Offline' : 'Online'}</span>
                  </div>

                  <div className="mt-1 flex items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
                        QS. {task.surahNameLatin}
                      </div>
                      <div className="text-xs font-bold text-[#2D6A1A] tabular-nums dark:text-[#86DA68]">
                        {ayahRangeLabel}
                      </div>
                    </div>
                    <span
                      className="shrink-0 font-quran text-lg leading-none text-[#2F6A1B] dark:text-[#86DA68]"
                      dir="rtl"
                    >
                      {task.surahNameArabic.replace(/^سُورَةُ\s*/, '')}
                    </span>
                  </div>

                  <p className="mt-1.5 text-[11px] text-[#5B7360] dark:text-[#96AE9A]">
                    {task.reason}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  data-testid={`study-plan-start-${task.surahNumber}-${task.startAyah}`}
                  onClick={() =>
                    onStartTask(task.surahNumber, task.juz, task.startAyah)
                  }
                  className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#B8D7AE] bg-white px-3 py-1.5 text-xs font-bold text-[#2D6A1A] transition-colors hover:border-[#4E9626] hover:bg-[#EFF8EA] disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] dark:border-[#2F4F39] dark:bg-[#192B20] dark:text-[#9BE382] dark:hover:border-[#6CC24A] dark:hover:bg-[#203628]"
                >
                  <span>Mulai {ayahRangeLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
