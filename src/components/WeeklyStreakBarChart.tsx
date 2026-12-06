import { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import type { DailyStreakState } from '../utils/dailyStreak';
import type { DailyTargetConfig } from '../utils/dailyTarget';
import type { DailyHistoryMap } from '../utils/weeklyHistory';
import { buildWeeklyStreakActivity } from '../utils/weeklyStreakActivity';

interface WeeklyStreakBarChartProps {
  dailyHistory: DailyHistoryMap;
  streakState: DailyStreakState;
  dailyTarget: DailyTargetConfig;
}

export function WeeklyStreakBarChart({
  dailyHistory,
  streakState,
  dailyTarget,
}: WeeklyStreakBarChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(6);

  const model = useMemo(
    () => buildWeeklyStreakActivity(dailyHistory, streakState, dailyTarget),
    [dailyHistory, streakState, dailyTarget]
  );

  const selectedDay = model.days[selectedIndex] ?? model.days[6];

  return (
    <div
      data-testid="weekly-streak-bar-chart"
      className="mt-3 border-t border-[#E8DEC1] pt-3 dark:border-[#2F2B1E]"
    >
      {/* Chart Subheader */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
        <span className="font-bold text-[#4B5A42] dark:text-[#C5C0A8]">
          Aktivitas Streak 7 Hari
        </span>
        <span
          data-testid="weekly-streak-active-summary"
          className="font-semibold text-[#64735D] tabular-nums dark:text-[#A4A89A]"
        >
          <strong className="font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
            {model.activeDaysCount}/7
          </strong>{' '}
          hari aktif
          {model.totalWeekVerses > 0
            ? ` · ${model.totalWeekVerses.toLocaleString('id-ID')} ayat`
            : ''}
        </span>
      </div>

      {/* 7-Day Vertical Bar Chart */}
      <div
        role="group"
        aria-label="Grafik batang aktivitas streak 7 hari terakhir"
        className="relative mt-2.5"
      >
        {/* Optional Daily Target Reference Line */}
        {model.targetLinePercent !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 left-0 z-0 border-t border-dashed border-[#C7B685]/70 dark:border-[#554B2E]"
            style={{
              bottom: `calc(22px + ${(model.targetLinePercent / 100) * 52}px)`,
            }}
          />
        )}

        <div className="relative z-10 grid grid-cols-7 gap-1.5">
          {model.days.map((day, idx) => {
            const isSelected = idx === selectedIndex;
            const barClass = day.isInCurrentStreak
              ? 'bg-gradient-to-t from-[#D97706] to-[#F59E0B] dark:from-[#D97706] dark:to-[#FCD34D]'
              : day.isActive
                ? 'bg-[#4E9626] dark:bg-[#6CC24A]'
                : 'bg-[#DDD5BC] dark:bg-[#2F352B]';

            return (
              <button
                key={day.dateKey}
                type="button"
                data-testid={`weekly-streak-bar-${idx}`}
                aria-pressed={isSelected}
                aria-label={`${day.fullDateLabel}${day.isToday ? ' (Hari ini)' : ''}: ${day.verses} ayat, ${day.durationLabel}${day.isInCurrentStreak ? ', termasuk streak aktif' : ''}`}
                onClick={() => setSelectedIndex(idx)}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={`group flex cursor-pointer flex-col items-center rounded-lg px-0.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#C96B00] ${
                  isSelected
                    ? 'bg-[#F2E9CF]/90 dark:bg-[#2A2619]'
                    : 'hover:bg-[#F4ECD6]/60 dark:hover:bg-[#242117]'
                }`}
              >
                {/* Micro value above bar */}
                <span
                  className={`mb-1 h-3.5 text-[10px] leading-none font-bold tabular-nums ${
                    day.isInCurrentStreak
                      ? 'text-[#B45309] dark:text-[#FCD34D]'
                      : day.isActive
                        ? 'text-[#2D6A1A] dark:text-[#86DA68]'
                        : 'text-transparent'
                  }`}
                >
                  {day.verses > 0 ? day.verses : day.isActive ? '•' : '0'}
                </span>

                {/* Vertical Track + Filled Bar */}
                <div className="flex h-[52px] w-full max-w-[26px] items-end justify-center rounded-md bg-[#EFE8D4]/90 p-[2px] dark:bg-[#131510]">
                  <div
                    data-active={day.isActive ? 'true' : 'false'}
                    data-streak={day.isInCurrentStreak ? 'true' : 'false'}
                    className={`w-full rounded-[4px] transition-all duration-200 ${barClass}`}
                    style={{
                      height: day.isActive
                        ? `${day.barHeightPercent}%`
                        : '4px',
                    }}
                  />
                </div>

                {/* Day Label */}
                <span
                  className={`mt-1.5 text-[10px] leading-none tabular-nums ${
                    day.isToday
                      ? 'font-extrabold text-[#1A3321] dark:text-[#ECF3EC]'
                      : isSelected
                        ? 'font-bold text-[#3B4E3E] dark:text-[#D5DEC8]'
                        : 'font-medium text-[#69796A] dark:text-[#8F9E90]'
                  }`}
                >
                  {day.shortDayLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Selected Day Readout */}
      {selectedDay && (
        <div
          data-testid="weekly-streak-day-detail"
          className="mt-2 flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-white/75 px-2.5 py-1.5 text-[11px] tabular-nums dark:bg-[#141711]/90"
        >
          <span className="font-bold text-[#1A3321] dark:text-[#ECF3EC]">
            {selectedDay.fullDateLabel}
            {selectedDay.isToday ? ' (Hari ini)' : ''}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#4B614F] dark:text-[#AFC2B2]">
            {selectedDay.isActive ? (
              <>
                <span>
                  {selectedDay.verses} ayat
                  {selectedDay.seconds > 0
                    ? ` · ${selectedDay.durationLabel}`
                    : ''}
                </span>
                {selectedDay.isInCurrentStreak && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-[#FEF0C3] px-1.5 py-0.5 text-[10px] font-bold text-[#9A5B00] dark:bg-[#3A2B12] dark:text-[#FCD34D]">
                    <Flame className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                    Streak
                  </span>
                )}
              </>
            ) : (
              <span className="text-[#78887A] dark:text-[#849687]">
                Belum ada sesi
              </span>
            )}
          </span>
        </div>
      )}

      {/* Encouraging Consistency Message */}
      <p
        data-testid="weekly-streak-encouragement"
        className="mt-2 text-[11px] leading-snug font-medium text-[#5A6C58] dark:text-[#A5B4A3]"
      >
        {model.encouragementText}
      </p>
    </div>
  );
}
