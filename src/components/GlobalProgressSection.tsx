import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  Star,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ResolvedTheme } from '../utils/arabicDisplay';
import {
  buildGlobalJuzProgress,
  filterJuzProgressPoints,
  getStatusLabelId,
  type GlobalProgressFilter,
  type JuzAttentionStatus,
  type JuzProgressPoint,
} from '../utils/globalProgress';
import type { ProgressStore } from '../utils/progressStorage';

interface GlobalProgressSectionProps {
  progress: ProgressStore;
  selectedJuz: number;
  theme?: ResolvedTheme;
  onJumpToJuz: (juz: number) => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: JuzProgressPoint;
  }>;
}

function getBarColor(status: JuzAttentionStatus, isDark: boolean): string {
  switch (status) {
    case 'mastered':
      return isDark ? '#6CC24A' : '#3D7F22';
    case 'needs-attention':
      return isDark ? '#F87171' : '#DC2626';
    case 'in-progress':
      return isDark ? '#F5B74B' : '#D97706';
    case 'unstarted':
    default:
      return isDark ? '#2A4033' : '#D4E1D1';
  }
}

function getStatusTextClass(status: JuzAttentionStatus): string {
  switch (status) {
    case 'mastered':
      return 'text-[#2D6A1A] dark:text-[#86DA68]';
    case 'needs-attention':
      return 'text-[#B91C1C] dark:text-[#FCA5A5]';
    case 'in-progress':
      return 'text-[#B45309] dark:text-[#F5C563]';
    case 'unstarted':
    default:
      return 'text-[#5A725E] dark:text-[#8FA894]';
  }
}

function StatusIcon({
  status,
  className = 'h-3.5 w-3.5 shrink-0',
}: {
  status: JuzAttentionStatus;
  className?: string;
}) {
  switch (status) {
    case 'mastered':
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case 'needs-attention':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'in-progress':
      return <Compass className={className} aria-hidden="true" />;
    case 'unstarted':
    default:
      return <BookOpen className={className} aria-hidden="true" />;
  }
}

function GlobalProgressTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="max-w-[230px] rounded-xl border border-[#D4E3D1] bg-[#FDFBF2] px-3 py-2.5 text-xs shadow-lg dark:border-[#2C4535] dark:bg-[#17261D]">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold text-[#1A3321] dark:text-[#ECF3EC]">
          Juz {point.juz}
        </p>
        <span className={`font-bold ${getStatusTextClass(point.status)}`}>
          {getStatusLabelId(point.status)}
        </span>
      </div>
      <p className="mt-0.5 truncate text-[11px] font-medium text-[#546E58] dark:text-[#96AE9A]">
        {point.label}
      </p>

      <div className="mt-2 space-y-1 border-t border-[#EAE2CC] pt-1.5 tabular-nums dark:border-[#24382B]">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#4B6650] dark:text-[#A4BBA7]">Capaian surat</span>
          <strong className="font-bold text-[#1A3321] dark:text-[#ECF3EC]">
            {point.completionPercent}% ({point.completedSurahs}/{point.totalSurahs})
          </strong>
        </div>
        {point.averageStars > 0 && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#4B6650] dark:text-[#A4BBA7]">Rata-rata bintang</span>
            <strong className="inline-flex items-center gap-0.5 font-bold text-[#B45309] dark:text-[#F5C563]">
              <Star className="h-3 w-3 fill-current" aria-hidden="true" />
              {point.averageStars.toFixed(1)}/3
            </strong>
          </div>
        )}
        {point.mistakeCount > 0 && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#991B1B] dark:text-[#FCA5A5]">Ayat keliru</span>
            <strong className="font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
              {point.mistakeCount} ayat
            </strong>
          </div>
        )}
      </div>
      <p className="mt-1.5 text-[10px] font-medium text-[#6B8070] dark:text-[#86A08B]">
        Klik batang untuk memilih Juz ini
      </p>
    </div>
  );
}

export function GlobalProgressSection({
  progress,
  selectedJuz,
  theme = 'light',
  onJumpToJuz,
}: GlobalProgressSectionProps) {
  const [filter, setFilter] = useState<GlobalProgressFilter>('all');
  const [inspectedJuz, setInspectedJuz] = useState<number | null>(null);

  const report = useMemo(() => buildGlobalJuzProgress(progress), [progress]);
  const { points, summary } = report;

  const filteredPoints = useMemo(
    () => filterJuzProgressPoints(points, filter),
    [points, filter]
  );

  const activeJuzNumber = inspectedJuz ?? selectedJuz;
  const focusedPoint = useMemo(
    () => points.find((p) => p.juz === activeJuzNumber) ?? points[29],
    [points, activeJuzNumber]
  );

  const startedCount =
    summary.masteredJuzCount +
    summary.inProgressJuzCount +
    summary.needsAttentionJuzCount;

  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#24382B' : '#E4ECD9';
  const axisStroke = isDark ? '#2E4737' : '#D5E1CE';
  const tickFill = isDark ? '#9BB39F' : '#516956';
  const trackFill = isDark ? '#1E3125' : '#EEF4E8';
  const focusStroke = isDark ? '#ECF3EC' : '#1A3321';

  return (
    <section
      aria-label="Progres Global 30 Juz Al-Qur'an"
      data-testid="global-progress-section"
      className="mt-6 rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2]/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.3)]"
    >
      {/* Header + Unboxed Tabular Summary */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF4E6] text-[#2D6A1A] dark:bg-[#1E3524] dark:text-[#82D665]"
          >
            <BarChart3 className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[#1A3321] sm:text-xl dark:text-[#ECF3EC]">
              Progres Global 30 Juz
            </h2>
            <p className="text-xs text-[#556D5B] dark:text-[#96AE9A]">
              Peta capaian seluruh Juz untuk menemukan bagian yang paling perlu perhatian
            </p>
          </div>
        </div>

        <div
          data-testid="global-progress-summary"
          className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs tabular-nums"
        >
          <div className="flex items-baseline gap-1.5">
            <span
              data-testid="global-progress-overall-percent"
              className="font-display text-2xl font-extrabold text-[#1A3321] dark:text-[#ECF3EC]"
            >
              {summary.overallPercent}%
            </span>
            <span className="font-semibold text-[#556D5B] dark:text-[#96AE9A]">
              dari 30 Juz
            </span>
          </div>
          <span className="text-[#9AB09E] dark:text-[#445F4C]" aria-hidden="true">
            ·
          </span>
          <span className="font-medium text-[#3D5742] dark:text-[#B4C8B8]">
            <strong className="font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
              {summary.completedSurahsTotal}
            </strong>
            /{summary.totalSurahsQuran} surat
          </span>
          <span className="text-[#9AB09E] dark:text-[#445F4C]" aria-hidden="true">
            ·
          </span>
          <span className="font-medium text-[#2D6A1A] dark:text-[#86DA68]">
            <strong className="font-extrabold">{summary.masteredJuzCount}</strong>{' '}
            tuntas
          </span>
          {summary.needsAttentionJuzCount > 0 && (
            <>
              <span
                className="text-[#9AB09E] dark:text-[#445F4C]"
                aria-hidden="true"
              >
                ·
              </span>
              <span className="font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                <strong className="font-extrabold">
                  {summary.needsAttentionJuzCount}
                </strong>{' '}
                perlu perhatian
              </span>
            </>
          )}
        </div>
      </div>

      {/* Filter Controls & Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter tampilan grafik 30 Juz"
          data-testid="global-progress-filter"
          className="grid w-full grid-cols-3 gap-1 rounded-xl bg-[#EEF3E8] p-1 sm:inline-flex sm:w-auto sm:items-center dark:bg-[#0F1B14]"
        >
          {(
            [
              { id: 'all', label: 'Semua 30 Juz', shortLabel: 'Semua (30)' },
              {
                id: 'attention',
                label: `Perlu Perhatian (${summary.needsAttentionJuzCount})`,
                shortLabel: `Perhatian (${summary.needsAttentionJuzCount})`,
              },
              {
                id: 'started',
                label: `Sudah Mulai (${startedCount})`,
                shortLabel: `Mulai (${startedCount})`,
              },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`global-filter-${tab.id}`}
                aria-pressed={active}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[32px] cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] sm:px-2.5 sm:text-xs ${
                  active
                    ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                    : 'text-[#4E6954] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                }`}
              >
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[#2D6A1A] dark:text-[#86DA68]">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-xs bg-[#3D7F22] dark:bg-[#6CC24A]"
            />
            Tuntas
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#B45309] dark:text-[#F5C563]">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-xs bg-[#D97706] dark:bg-[#F5B74B]"
            />
            Berjalan
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#B91C1C] dark:text-[#FCA5A5]">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-xs bg-[#DC2626] dark:bg-[#F87171]"
            />
            Perlu Perhatian
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#5A725E] dark:text-[#8FA894]">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-xs bg-[#D4E1D1] dark:bg-[#2A4033]"
            />
            Belum Mulai
          </span>
        </div>
      </div>

      {/* Recharts 30-Juz Bar Chart */}
      <div
        data-testid="global-progress-chart"
        className="mt-4 h-[225px] w-full min-w-0 sm:h-[250px]"
      >
        {filteredPoints.length === 0 ? (
          <div
            data-testid="global-progress-empty-filter"
            className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-[#D3E0D2] bg-[#F7FAF5] px-4 text-center dark:border-[#2B4033] dark:bg-[#111E16]"
          >
            <p className="text-sm font-bold text-[#1A3321] dark:text-[#ECF3EC]">
              {filter === 'attention'
                ? 'Tidak ada Juz dengan status Perlu Perhatian saat ini'
                : 'Belum ada Juz yang dimulai'}
            </p>
            <p className="mt-1 max-w-md text-xs text-[#556D5B] dark:text-[#96AE9A]">
              {filter === 'attention'
                ? 'Seluruh Juz yang Anda latih berjalan lancar tanpa ayat keliru. Silakan pilih Juz lain untuk melanjutkan murojaah.'
                : 'Selesaikan satu surat pada Juz 30 atau Juz 1 untuk mulai mengisi peta 30 Juz.'}
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="mt-3 cursor-pointer rounded-lg border border-[#B8D7AE] bg-white px-3 py-1.5 text-xs font-bold text-[#2D6A1A] transition-colors hover:bg-[#EFF8EA] dark:border-[#2F4F39] dark:bg-[#192B20] dark:text-[#86DA68] dark:hover:bg-[#203628]"
            >
              Tampilkan Semua 30 Juz
            </button>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={filteredPoints}
              margin={{ top: 10, right: 8, left: 2, bottom: 2 }}
              barCategoryGap={filteredPoints.length > 15 ? '18%' : '26%'}
            >
              <CartesianGrid
                stroke={gridStroke}
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="shortLabel"
                axisLine={{ stroke: axisStroke }}
                tickLine={false}
                minTickGap={4}
                tick={{ fill: tickFill, fontSize: 11, fontWeight: 600 }}
                dy={6}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                axisLine={false}
                tickLine={false}
                width={38}
                tickFormatter={(val: number) => `${val}%`}
                tick={{ fill: tickFill, fontSize: 11, fontWeight: 600 }}
              />
              <Tooltip
                cursor={{
                  fill: isDark
                    ? 'rgba(134, 218, 104, 0.08)'
                    : 'rgba(61, 127, 34, 0.08)',
                }}
                content={<GlobalProgressTooltip />}
              />
              <Bar
                dataKey="chartValue"
                name="Capaian Juz"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
                background={{ fill: trackFill, radius: 4 }}
                animationDuration={320}
                onClick={(barData) => {
                  const payload = (
                    barData as unknown as { payload?: JuzProgressPoint }
                  )?.payload;
                  if (payload?.juz) {
                    setInspectedJuz(payload.juz);
                  }
                }}
              >
                {filteredPoints.map((entry) => {
                  const isFocused = entry.juz === focusedPoint.juz;
                  return (
                    <Cell
                      key={`juz-cell-${entry.juz}`}
                      cursor="pointer"
                      fill={getBarColor(entry.status, isDark)}
                      stroke={isFocused ? focusStroke : 'none'}
                      strokeWidth={isFocused ? 1.75 : 0}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Selected Juz Quick Inspection Strip */}
      <div
        data-testid="global-progress-focused-juz"
        className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2EAD8] bg-[#F6FAF1] px-3.5 py-2.5 dark:border-[#24382B] dark:bg-[#111E16]"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <strong className="font-display text-sm font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
              Juz {focusedPoint.juz}
            </strong>
            <span className="truncate font-semibold text-[#3D5742] dark:text-[#B4C8B8]">
              {focusedPoint.label}
            </span>
            <span className="text-[#9AB09E] dark:text-[#445F4C]" aria-hidden="true">
              ·
            </span>
            <span
              className={`inline-flex items-center gap-1 font-bold ${getStatusTextClass(focusedPoint.status)}`}
            >
              <StatusIcon status={focusedPoint.status} className="h-3.5 w-3.5" />
              {getStatusLabelId(focusedPoint.status)}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#556D5B] tabular-nums dark:text-[#96AE9A]">
            {focusedPoint.completionPercent}% selesai ({focusedPoint.completedSurahs}/
            {focusedPoint.totalSurahs} surat) · {focusedPoint.attentionReason}
          </p>
        </div>

        <button
          type="button"
          data-testid="global-progress-jump-focused-btn"
          onClick={() => onJumpToJuz(focusedPoint.juz)}
          className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#3D7F22] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#336D1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] dark:bg-[#4E9626] dark:hover:bg-[#3F7F1E]"
        >
          <span>Buka Juz {focusedPoint.juz}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Priority Attention Recommendations */}
      {summary.priorityJuzList.length > 0 && (
        <div className="mt-4 border-t border-[#EAE2CC] pt-3.5 dark:border-[#24382B]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold tracking-wide text-[#3D5742] uppercase dark:text-[#A4BBA7]">
              {summary.needsAttentionJuzCount > 0
                ? 'Juz Paling Perlu Perhatian'
                : summary.hasAnyProgress
                  ? 'Rekomendasi Juz Berikutnya'
                  : 'Saran Mulai Murojaah 30 Juz'}
            </h3>
            <span className="text-[11px] text-[#647B68] dark:text-[#89A28E]">
              Klik kartu untuk langsung membuka daftar suratnya
            </span>
          </div>

          <div
            data-testid="global-progress-priority-list"
            className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          >
            {summary.priorityJuzList.map((item) => (
              <button
                key={item.juz}
                type="button"
                data-testid={`global-priority-juz-${item.juz}`}
                aria-label={`Pilih Juz ${item.juz} (${item.label}), ${getStatusLabelId(item.status)}, ${item.completionPercent}% selesai`}
                onClick={() => {
                  setInspectedJuz(item.juz);
                  onJumpToJuz(item.juz);
                }}
                className="group flex cursor-pointer flex-col justify-between rounded-xl border border-[#DCE6D5] bg-white/90 p-3 text-left transition-all hover:border-[#4E9626] hover:bg-[#F4FAF0] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] dark:border-[#263B2F] dark:bg-[#121F17] dark:hover:border-[#6CC24A] dark:hover:bg-[#192B20]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
                      Juz {item.juz}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold ${getStatusTextClass(item.status)}`}
                    >
                      <StatusIcon status={item.status} className="h-3 w-3" />
                      {getStatusLabelId(item.status)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold text-[#364F3C] dark:text-[#C4D7C7]">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5A725E] tabular-nums dark:text-[#8FA894]">
                    {item.attentionReason}
                  </p>
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E8EFE4] dark:bg-[#1F3126]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(item.completionPercent, item.mistakeCount > 0 ? 8 : 0)}%`,
                        backgroundColor: getBarColor(item.status, isDark),
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-[#2D6A1A] tabular-nums group-hover:underline dark:text-[#86DA68]">
                    {item.completionPercent}%
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
