import { useMemo, useState, type FormEvent } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Flame,
  Settings2,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ResolvedTheme } from '../utils/arabicDisplay';
import {
  getEffectiveDailyStreak,
  hasCompletedToday,
} from '../utils/dailyStreak';
import {
  DAILY_TARGET_LIMITS,
  DAILY_TARGET_PRESETS,
  getDailyTargetProgress,
  validateDailyTargetValue,
  type DailyTargetConfig,
  type DailyTargetMetric,
} from '../utils/dailyTarget';
import type { ProgressStore } from '../utils/progressStorage';
import {
  buildWeeklyConsistencySeries,
  formatStudyDurationId,
  getWeeklyConsistencySummary,
  type WeeklyConsistencyPoint,
} from '../utils/weeklyHistory';
import { buildWeeklyStreakActivity } from '../utils/weeklyStreakActivity';

interface UnifiedProgressStatsCardProps {
  progress: ProgressStore;
  theme?: ResolvedTheme;
  onSaveTarget: (config: DailyTargetConfig) => void;
}

type StatsChartView = 'streak-bars' | 'consistency-line';

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: WeeklyConsistencyPoint;
  }>;
}

function WeeklyChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-[#D4E3D1] bg-[#FDFBF2] px-3 py-2 text-xs shadow-lg dark:border-[#2C4535] dark:bg-[#17261D]">
      <p className="font-bold text-[#1A3321] dark:text-[#ECF3EC]">
        {point.fullDateLabel}
        {point.isToday ? ' (Hari ini)' : ''}
      </p>
      <div className="mt-1.5 space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#36513C] dark:text-[#B4C8B8]">Ayat selesai</span>
          <strong className="font-bold text-[#1A3321] dark:text-[#ECF3EC]">
            {point.verses} ayat
          </strong>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#36513C] dark:text-[#B4C8B8]">Waktu belajar</span>
          <strong className="font-bold text-[#1A3321] dark:text-[#ECF3EC]">
            {formatStudyDurationId(point.seconds)}
          </strong>
        </div>
      </div>
    </div>
  );
}

export function UnifiedProgressStatsCard({
  progress,
  theme = 'light',
  onSaveTarget,
}: UnifiedProgressStatsCardProps) {
  const [chartView, setChartView] = useState<StatsChartView>('streak-bars');
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [draftMetric, setDraftMetric] = useState<DailyTargetMetric>(
    progress.dailyTarget.metric
  );
  const [draftValue, setDraftValue] = useState<string>(
    String(progress.dailyTarget.targetValue)
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const activeDailyStreak = getEffectiveDailyStreak(progress);
  const doneToday = hasCompletedToday(progress);
  const targetProgress = getDailyTargetProgress(
    progress.dailyTarget,
    progress.dailyActivity
  );

  const streakActivity = useMemo(
    () =>
      buildWeeklyStreakActivity(
        progress.dailyHistory,
        progress,
        progress.dailyTarget
      ),
    [progress]
  );

  const consistencySeries = useMemo(
    () => buildWeeklyConsistencySeries(progress.dailyHistory),
    [progress.dailyHistory]
  );

  const consistencySummary = useMemo(
    () => getWeeklyConsistencySummary(consistencySeries),
    [consistencySeries]
  );

  const unitLabel = targetProgress.metric === 'verses' ? 'ayat' : 'menit';
  const currentTargetDisplay =
    targetProgress.metric === 'minutes' &&
    targetProgress.secondsToday > 0 &&
    targetProgress.currentValue === 0
      ? '< 1'
      : String(targetProgress.currentValue);

  const openTargetEditor = () => {
    setDraftMetric(progress.dailyTarget.metric);
    setDraftValue(String(progress.dailyTarget.targetValue));
    setValidationError(null);
    setIsEditingTarget(true);
  };

  const handleSelectMetric = (nextMetric: DailyTargetMetric) => {
    setDraftMetric(nextMetric);
    setValidationError(null);
    setDraftValue(
      nextMetric === progress.dailyTarget.metric
        ? String(progress.dailyTarget.targetValue)
        : '10'
    );
  };

  const handleTargetSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateDailyTargetValue(draftMetric, draftValue);
    if (!result.valid) {
      setValidationError(result.error);
      return;
    }
    onSaveTarget({ metric: draftMetric, targetValue: result.value });
    setValidationError(null);
    setIsEditingTarget(false);
  };

  const presets = DAILY_TARGET_PRESETS[draftMetric];
  const limits = DAILY_TARGET_LIMITS[draftMetric];

  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#24382B' : '#E4ECD9';
  const axisStroke = isDark ? '#2E4737' : '#D5E1CE';
  const xTickFill = isDark ? '#9BB39F' : '#516956';
  const verseStroke = isDark ? '#7AD458' : '#3D7F22';
  const minuteStroke = isDark ? '#F5B74B' : '#D97706';
  const dotOutline = isDark ? '#16241C' : '#FDFBF2';

  return (
    <section
      aria-label="Ringkasan Streak, Target, dan Konsistensi Mingguan"
      data-testid="unified-weekly-stats-card"
      className="rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2]/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.3)]"
    >
      {/* Card Header + 2-View Chart Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1A3321] sm:text-xl dark:text-[#ECF3EC]">
            Ringkasan Pekan & Target Harian
          </h2>
          <p className="mt-0.5 text-xs text-[#556D5B] dark:text-[#96AE9A]">
            Streak, target hari ini, dan konsistensi 7 hari dalam satu tampilan terpadu.
          </p>
        </div>

        <div
          role="group"
          aria-label="Pilih tampilan grafik 7 hari"
          className="inline-flex shrink-0 rounded-xl bg-[#EAF1E5] p-1 dark:bg-[#0F1B14]"
        >
          <button
            type="button"
            data-testid="stats-view-streak"
            aria-pressed={chartView === 'streak-bars'}
            onClick={() => setChartView('streak-bars')}
            className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
              chartView === 'streak-bars'
                ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                : 'text-[#4D6853] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Streak 7 Hari</span>
          </button>
          <button
            type="button"
            data-testid="stats-view-trend"
            aria-pressed={chartView === 'consistency-line'}
            onClick={() => setChartView('consistency-line')}
            className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
              chartView === 'consistency-line'
                ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                : 'text-[#4D6853] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tren Ayat & Waktu</span>
          </button>
        </div>
      </div>

      {/* Consolidated 3-Column KPI Strip (No nested heavy cards) */}
      <div className="mt-4 grid grid-cols-1 gap-4 border-y border-[#E6DFC8] py-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[#E6DFC8] dark:border-[#24382B] dark:sm:divide-[#24382B]">
        {/* KPI 1: Daily Streak */}
        <div
          data-testid="daily-streak-display"
          className="flex items-start justify-between gap-3 sm:pr-5"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5A725E] dark:text-[#96AE9A]">
              <Flame
                className={`h-3.5 w-3.5 shrink-0 ${
                  doneToday
                    ? 'fill-[#F59E0B] text-[#C96B00] dark:text-[#FCD34D]'
                    : 'text-[#B86A08] dark:text-[#F5B74B]'
                }`}
                aria-hidden="true"
              />
              <span>Streak Harian</span>
            </div>
            <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
              <span
                data-testid="daily-streak-count"
                className="font-display text-2xl font-extrabold text-[#1A3321] dark:text-[#ECF3EC]"
              >
                {activeDailyStreak}
              </span>
              <span className="text-xs font-semibold text-[#566C5A] dark:text-[#96AE9A]">
                hari berturut
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-[#5A725E] tabular-nums dark:text-[#8FA894]">
              {doneToday
                ? 'Hari ini tuntas'
                : activeDailyStreak > 0
                  ? 'Lanjutkan hari ini'
                  : 'Mulai hari ini'}{' '}
              · Rekor {progress.longestDailyStreak} hari
            </p>
          </div>
        </div>

        {/* KPI 2: Daily Target + Inline Edit Button */}
        <div
          data-testid="daily-target-card"
          className="flex flex-col justify-between sm:px-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5A725E] dark:text-[#96AE9A]">
                {targetProgress.isAchieved ? (
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-[#2D6A1A] dark:text-[#86DA68]"
                    aria-hidden="true"
                  />
                ) : (
                  <Target
                    className="h-3.5 w-3.5 shrink-0 text-[#3D7F22] dark:text-[#7AD458]"
                    aria-hidden="true"
                  />
                )}
                <span>Target Harian</span>
              </div>
              <div
                data-testid="daily-target-summary"
                className="mt-1 flex items-baseline gap-1.5 tabular-nums"
              >
                <span className="font-display text-2xl font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
                  {currentTargetDisplay}
                </span>
                <span className="text-xs font-semibold text-[#566C5A] dark:text-[#96AE9A]">
                  / {targetProgress.targetValue} {unitLabel} ({targetProgress.percent}%)
                </span>
              </div>
            </div>

            <button
              type="button"
              aria-expanded={isEditingTarget}
              aria-label="Atur target harian"
              onClick={() =>
                isEditingTarget ? setIsEditingTarget(false) : openTargetEditor()
              }
              className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#C9DEC6] bg-white px-2.5 py-1 text-[11px] font-bold text-[#2D6A1A] transition-colors hover:border-[#4E9626] hover:bg-[#F3FAF0] dark:border-[#2C4535] dark:bg-[#1B2C22] dark:text-[#9BE382] dark:hover:bg-[#23372A]"
            >
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEditingTarget ? 'Tutup' : 'Atur'}</span>
            </button>
          </div>

          <div
            role="progressbar"
            aria-label="Progres target harian"
            aria-valuenow={targetProgress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DCE9D6] dark:bg-[#223529]"
          >
            <div
              data-testid="daily-target-bar"
              className="h-full rounded-full bg-[#3D7F22] transition-all duration-300 dark:bg-[#6CC24A]"
              style={{ width: `${targetProgress.percent}%` }}
            />
          </div>
        </div>

        {/* KPI 3: 7-Day Activity Totals */}
        <div
          data-testid="weekly-consistency-summary"
          className="sm:pl-5"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5A725E] dark:text-[#96AE9A]">
            <Clock
              className="h-3.5 w-3.5 shrink-0 text-[#D97706] dark:text-[#F5B74B]"
              aria-hidden="true"
            />
            <span>Total 7 Hari Terakhir</span>
          </div>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className="font-display text-2xl font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
              {consistencySummary.totalVerses}
            </span>
            <span className="text-xs font-semibold text-[#566C5A] dark:text-[#96AE9A]">
              ayat · {formatStudyDurationId(consistencySummary.totalSeconds)}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#5A725E] tabular-nums dark:text-[#8FA894]">
            {streakActivity.activeDaysCount}/7 hari aktif · {streakActivity.encouragementText}
          </p>
        </div>
      </div>

      {/* Inline Target Editor (Collapsible) */}
      {isEditingTarget && (
        <form
          onSubmit={handleTargetSubmit}
          noValidate
          className="mt-4 rounded-xl border border-[#D4E3D1] bg-white p-3.5 dark:border-[#2A4133] dark:bg-[#121F17]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="grid grid-cols-2 gap-1 rounded-lg bg-[#EEF3E8] p-1 dark:bg-[#0F1B14]"
              role="group"
              aria-label="Pilih satuan target harian"
            >
              <button
                type="button"
                aria-pressed={draftMetric === 'verses'}
                onClick={() => handleSelectMetric('verses')}
                className={`min-h-[34px] cursor-pointer rounded-md px-3 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                  draftMetric === 'verses'
                    ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                    : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                }`}
              >
                Jumlah Ayat
              </button>
              <button
                type="button"
                aria-pressed={draftMetric === 'minutes'}
                onClick={() => handleSelectMetric('minutes')}
                className={`min-h-[34px] cursor-pointer rounded-md px-3 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                  draftMetric === 'minutes'
                    ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                    : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                }`}
              >
                Durasi Menit
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {presets.map((preset) => {
                const selected = draftValue.trim() === String(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setDraftValue(String(preset));
                      setValidationError(null);
                    }}
                    className={`min-h-[32px] cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-bold whitespace-nowrap tabular-nums transition-colors ${
                      selected
                        ? 'border-[#3D7F22] bg-[#3D7F22] text-white'
                        : 'border-[#D4E2D3] bg-[#F8FBF7] text-[#2C4633] hover:border-[#6BB242] dark:border-[#2A4133] dark:bg-[#16241C] dark:text-[#C5D8C8]'
                    }`}
                  >
                    {preset} {draftMetric === 'verses' ? 'ayat' : 'mnt'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label
              htmlFor="unified-daily-target-input"
              className="text-xs font-semibold text-[#3D5742] dark:text-[#B9CEBC]"
            >
              Target khusus ({limits.min}–{limits.max}{' '}
              {draftMetric === 'verses' ? 'ayat' : 'menit'}):
            </label>
            <input
              id="unified-daily-target-input"
              type="number"
              inputMode="numeric"
              min={limits.min}
              max={limits.max}
              step={1}
              value={draftValue}
              onChange={(e) => {
                setDraftValue(e.target.value);
                if (validationError) setValidationError(null);
              }}
              className="h-9 w-24 rounded-lg border border-[#D4E2D3] bg-[#F8FBF7] px-3 text-xs font-bold text-[#1A3321] tabular-nums focus:border-[#4E9626] focus:bg-white focus:outline-none dark:border-[#2D4536] dark:bg-[#16241C] dark:text-[#ECF3EC]"
            />
            <button
              type="submit"
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-[#3D7F22] px-4 text-xs font-bold text-white shadow-[0_2px_0_#295915] hover:bg-[#336D1B]"
            >
              Simpan Target
            </button>
          </div>
          {validationError && (
            <p
              role="alert"
              className="mt-1.5 text-[11px] font-semibold text-[#C62828] dark:text-[#FCA5A5]"
            >
              {validationError}
            </p>
          )}
        </form>
      )}

      {/* Unified Visualization Area */}
      {chartView === 'streak-bars' ? (
        <div
          data-testid="weekly-streak-chart"
          className="mt-4"
        >
          <div
            role="list"
            aria-label="Grafik batang aktivitas 7 hari terakhir"
            className="grid grid-cols-7 gap-2 sm:gap-3"
          >
            {streakActivity.days.map((day) => {
              const barHeightPct = day.isActive
                ? Math.max(22, day.barHeightPercent)
                : 10;
              const barColorClass = !day.isActive
                ? 'bg-[#E7E2CF] dark:bg-[#233229]'
                : day.metDailyTarget
                  ? 'bg-[#3D7F22] dark:bg-[#6CC24A]'
                  : 'bg-[#D9820B] dark:bg-[#F5B74B]';

              return (
                <div
                  key={day.dateKey}
                  role="listitem"
                  data-testid={`weekly-streak-bar-${day.dateKey}`}
                  data-active={day.isActive ? 'true' : 'false'}
                  data-today={day.isToday ? 'true' : 'false'}
                  title={`${day.fullDateLabel}${day.isToday ? ' (Hari ini)' : ''}: ${day.verses} ayat${day.minutes > 0 ? `, ${day.minutes} mnt` : ''}`}
                  className={`flex flex-col items-center rounded-xl px-1.5 py-2.5 transition-colors ${
                    day.isToday
                      ? 'bg-[#F1F8EC] ring-1 ring-[#BBD9B0] dark:bg-[#192D21] dark:ring-[#32573D]'
                      : 'bg-[#F8F5EA]/70 dark:bg-[#111E17]/70'
                  }`}
                >
                  <span
                    className={`mb-1.5 text-[11px] font-bold tabular-nums ${
                      day.isActive
                        ? 'text-[#1A3321] dark:text-[#ECF3EC]'
                        : 'text-[#8C988D] dark:text-[#5B7261]'
                    }`}
                  >
                    {day.verses > 0 ? `${day.verses}` : '0'}
                  </span>

                  <div className="flex h-24 w-full max-w-[34px] items-end justify-center">
                    <div
                      className={`w-full rounded-t-md rounded-b-[3px] transition-all duration-300 ${barColorClass}`}
                      style={{ height: `${barHeightPct}%` }}
                    />
                  </div>

                  <span
                    className={`mt-2 text-xs font-bold whitespace-nowrap ${
                      day.isToday
                        ? 'text-[#2D6A1A] dark:text-[#86DA68]'
                        : 'text-[#5A705E] dark:text-[#96AE9A]'
                    }`}
                  >
                    {day.isToday ? 'Hari ini' : day.shortDayLabel}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#5B725F] dark:text-[#96AE9A]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#3D7F22] dark:bg-[#6CC24A]" />
                <span>Target tercapai</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#D9820B] dark:bg-[#F5B74B]" />
                <span>Aktif berlatih</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#E7E2CF] dark:bg-[#233229]" />
                <span>Belum latihan</span>
              </span>
            </div>
            <span className="tabular-nums">
              Angka di atas batang = jumlah ayat selesai per hari
            </span>
          </div>
        </div>
      ) : (
        <div
          data-testid="weekly-consistency-chart"
          className="mt-4"
        >
          <div className="h-[220px] w-full min-w-0 sm:h-[240px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart
                data={consistencySeries}
                margin={{ top: 10, right: 8, left: -12, bottom: 2 }}
              >
                <CartesianGrid
                  stroke={gridStroke}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="dayLabel"
                  axisLine={{ stroke: axisStroke }}
                  tickLine={false}
                  tick={{ fill: xTickFill, fontSize: 11, fontWeight: 600 }}
                  dy={6}
                />
                <YAxis
                  yAxisId="verses"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  width={38}
                  domain={[0, (max: number) => Math.max(4, Math.ceil(max * 1.2))]}
                  tick={{ fill: verseStroke, fontSize: 11, fontWeight: 600 }}
                />
                <YAxis
                  yAxisId="minutes"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  width={42}
                  domain={[0, (max: number) => Math.max(5, Math.ceil(max * 1.2))]}
                  tickFormatter={(val: number) => `${val}m`}
                  tick={{ fill: minuteStroke, fontSize: 11, fontWeight: 600 }}
                />
                <Tooltip content={<WeeklyChartTooltip />} />
                <Line
                  yAxisId="verses"
                  type="monotone"
                  dataKey="verses"
                  name="Ayat Selesai"
                  stroke={verseStroke}
                  strokeWidth={2.75}
                  dot={{
                    r: 4,
                    fill: verseStroke,
                    stroke: dotOutline,
                    strokeWidth: 2,
                  }}
                  activeDot={{
                    r: 6,
                    fill: verseStroke,
                    stroke: dotOutline,
                    strokeWidth: 2,
                  }}
                  animationDuration={350}
                />
                <Line
                  yAxisId="minutes"
                  type="monotone"
                  dataKey="minutes"
                  name="Waktu Belajar (menit)"
                  stroke={minuteStroke}
                  strokeWidth={2.5}
                  dot={{
                    r: 4,
                    fill: minuteStroke,
                    stroke: dotOutline,
                    strokeWidth: 2,
                  }}
                  activeDot={{
                    r: 6,
                    fill: minuteStroke,
                    stroke: dotOutline,
                    strokeWidth: 2,
                  }}
                  animationDuration={350}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#5B725F] dark:text-[#96AE9A]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#2D6A1A] dark:text-[#86DA68]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#3D7F22] dark:bg-[#7AD458]" />
                Ayat Selesai (kiri)
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#B45309] dark:text-[#F5C563]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#D97706] dark:bg-[#F5B74B]" />
                Waktu Belajar Menit (kanan)
              </span>
            </div>
            {!consistencySummary.hasActivity && (
              <span className="font-medium text-[#6B8070] dark:text-[#89A28E]">
                Selesaikan 1 surat hari ini untuk mulai mengisi grafik pekan Anda.
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
