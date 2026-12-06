import { useMemo } from 'react';
import { Clock, TrendingUp } from 'lucide-react';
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
  buildWeeklyConsistencySeries,
  formatStudyDurationId,
  getWeeklyConsistencySummary,
  type DailyHistoryMap,
  type WeeklyConsistencyPoint,
} from '../utils/weeklyHistory';

interface WeeklyConsistencyChartProps {
  dailyHistory: DailyHistoryMap;
  theme?: ResolvedTheme;
}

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
          <span className="flex items-center gap-1.5 text-[#36513C] dark:text-[#B4C8B8]">
            <span className="h-2 w-2 rounded-full bg-[#3D7F22] dark:bg-[#7AD458]" />
            Ayat selesai
          </span>
          <strong className="font-bold text-[#1A3321] dark:text-[#ECF3EC]">
            {point.verses} ayat
          </strong>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#36513C] dark:text-[#B4C8B8]">
            <span className="h-2 w-2 rounded-full bg-[#D97706] dark:bg-[#F5B74B]" />
            Waktu belajar
          </span>
          <strong className="font-bold text-[#1A3321] dark:text-[#ECF3EC]">
            {formatStudyDurationId(point.seconds)}
          </strong>
        </div>
      </div>
    </div>
  );
}

export function WeeklyConsistencyChart({
  dailyHistory,
  theme = 'light',
}: WeeklyConsistencyChartProps) {
  const series = useMemo(
    () => buildWeeklyConsistencySeries(dailyHistory),
    [dailyHistory]
  );

  const summary = useMemo(
    () => getWeeklyConsistencySummary(series),
    [series]
  );

  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#24382B' : '#E4ECD9';
  const axisStroke = isDark ? '#2E4737' : '#D5E1CE';
  const xTickFill = isDark ? '#9BB39F' : '#516956';
  const verseStroke = isDark ? '#7AD458' : '#3D7F22';
  const minuteStroke = isDark ? '#F5B74B' : '#D97706';
  const dotOutline = isDark ? '#16241C' : '#FDFBF2';

  return (
    <section
      aria-label="Grafik Konsistensi Mingguan"
      data-testid="weekly-consistency-section"
      className="mt-6 rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2]/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.3)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF4E6] text-[#2D6A1A] dark:bg-[#1E3524] dark:text-[#82D665]"
          >
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[#1A3321] sm:text-xl dark:text-[#ECF3EC]">
              Konsistensi Mingguan
            </h2>
            <p className="text-xs text-[#556D5B] dark:text-[#96AE9A]">
              Perkembangan ayat selesai dan waktu belajar dalam 7 hari terakhir
            </p>
          </div>
        </div>

        {/* Summary Metrics */}
        <div
          data-testid="weekly-consistency-summary"
          className="flex flex-wrap items-center gap-2 text-xs tabular-nums"
        >
          <div className="rounded-xl border border-[#DCE5C8] bg-[#F5F9EE] px-3 py-1.5 dark:border-[#293E30] dark:bg-[#121F17]">
            <span className="text-[#566E5B] dark:text-[#96AE9A]">Hari aktif: </span>
            <strong className="font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
              {summary.activeDays}/7
            </strong>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5C8] bg-white px-3 py-1.5 dark:border-[#293E30] dark:bg-[#121F17]">
            <span className="inline-flex items-center gap-1.5 text-[#566E5B] dark:text-[#96AE9A]">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#3D7F22] dark:bg-[#7AD458]"
              />
              Ayat:
            </span>
            <strong className="font-extrabold text-[#2D6A1A] dark:text-[#86DA68]">
              {summary.totalVerses}
            </strong>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#EFE1C6] bg-[#FFFBF2] px-3 py-1.5 dark:border-[#3A3526] dark:bg-[#1D1C14]">
            <span className="inline-flex items-center gap-1.5 text-[#6D5B3E] dark:text-[#C5B48C]">
              <Clock
                className="h-3 w-3 text-[#D97706] dark:text-[#F5B74B]"
                aria-hidden="true"
              />
              Waktu:
            </span>
            <strong className="font-extrabold text-[#B45309] dark:text-[#F5C563]">
              {formatStudyDurationId(summary.totalSeconds)}
            </strong>
          </div>
        </div>
      </div>

      {/* Line Chart */}
      <div
        data-testid="weekly-consistency-chart"
        className="mt-4 h-[220px] w-full min-w-0 sm:h-[245px]"
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart
            data={series}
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

      {/* Legend & Gentle Empty Guidance */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE2CC] pt-2.5 text-[11px] text-[#5B725F] dark:border-[#24382B] dark:text-[#96AE9A]">
        <div className="flex flex-wrap items-center gap-4 font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[#2D6A1A] dark:text-[#86DA68]">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-[#3D7F22] dark:bg-[#7AD458]"
            />
            Ayat Selesai (sumbu kiri)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#B45309] dark:text-[#F5C563]">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-[#D97706] dark:bg-[#F5B74B]"
            />
            Waktu Belajar dalam Menit (sumbu kanan)
          </span>
        </div>

        {!summary.hasActivity && (
          <span className="font-medium text-[#6B8070] dark:text-[#89A28E]">
            Selesaikan 1 surat hari ini untuk mulai mengisi grafik pekan Anda.
          </span>
        )}
      </div>
    </section>
  );
}
