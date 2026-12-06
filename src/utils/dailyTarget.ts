import { getLocalDateKey } from './dailyStreak';

export type DailyTargetMetric = 'verses' | 'minutes';

export interface DailyTargetConfig {
  metric: DailyTargetMetric;
  targetValue: number;
}

export interface DailyActivityState {
  activityDate: string | null;
  versesToday: number;
  secondsToday: number;
}

export interface DailyTargetProgress {
  metric: DailyTargetMetric;
  currentValue: number;
  targetValue: number;
  versesToday: number;
  secondsToday: number;
  percent: number;
  isAchieved: boolean;
  remainingValue: number;
}

export const DEFAULT_DAILY_TARGET: DailyTargetConfig = {
  metric: 'verses',
  targetValue: 10,
};

export const DEFAULT_DAILY_ACTIVITY: DailyActivityState = {
  activityDate: null,
  versesToday: 0,
  secondsToday: 0,
};

export const DAILY_TARGET_LIMITS: Record<
  DailyTargetMetric,
  { min: number; max: number }
> = {
  verses: { min: 1, max: 500 },
  minutes: { min: 1, max: 240 },
};

export const DAILY_TARGET_PRESETS: Record<DailyTargetMetric, readonly number[]> =
  {
    verses: [5, 10, 20, 30],
    minutes: [5, 10, 15, 30],
  };

export function validateDailyTargetValue(
  metric: DailyTargetMetric,
  rawValue: string
): { valid: true; value: number } | { valid: false; error: string } {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { valid: false, error: 'Masukkan angka target harian.' };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, error: 'Target harus berupa bilangan bulat positif.' };
  }
  const parsed = Number(trimmed);
  const { min, max } = DAILY_TARGET_LIMITS[metric];
  const unitLabel = metric === 'verses' ? 'ayat' : 'menit';
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    return {
      valid: false,
      error: `Target harus antara ${min} sampai ${max} ${unitLabel}.`,
    };
  }
  return { valid: true, value: parsed };
}

export function normalizeDailyTargetConfig(
  input: Partial<DailyTargetConfig> | undefined | null
): DailyTargetConfig {
  const metric: DailyTargetMetric =
    input?.metric === 'minutes' ? 'minutes' : 'verses';
  const { min, max } = DAILY_TARGET_LIMITS[metric];
  const fallback =
    metric === 'minutes' ? 10 : DEFAULT_DAILY_TARGET.targetValue;
  const rawVal =
    typeof input?.targetValue === 'number' && Number.isFinite(input.targetValue)
      ? Math.round(input.targetValue)
      : fallback;
  const targetValue = Math.min(max, Math.max(min, rawVal));
  return { metric, targetValue };
}

export function normalizeDailyActivityState(
  input: Partial<DailyActivityState> | undefined | null
): DailyActivityState {
  return {
    activityDate:
      typeof input?.activityDate === 'string' ? input.activityDate : null,
    versesToday:
      typeof input?.versesToday === 'number' &&
      Number.isFinite(input.versesToday) &&
      input.versesToday > 0
        ? Math.floor(input.versesToday)
        : 0,
    secondsToday:
      typeof input?.secondsToday === 'number' &&
      Number.isFinite(input.secondsToday) &&
      input.secondsToday > 0
        ? Math.floor(input.secondsToday)
        : 0,
  };
}

export function getEffectiveDailyActivity(
  state: DailyActivityState,
  todayKey: string = getLocalDateKey()
): DailyActivityState {
  if (state.activityDate !== todayKey) {
    return {
      activityDate: todayKey,
      versesToday: 0,
      secondsToday: 0,
    };
  }
  return {
    activityDate: todayKey,
    versesToday: Math.max(0, Math.floor(state.versesToday)),
    secondsToday: Math.max(0, Math.floor(state.secondsToday)),
  };
}

export function recordDailyActivity(
  state: DailyActivityState,
  delta: { verses?: number; seconds?: number },
  todayKey: string = getLocalDateKey()
): DailyActivityState {
  const base = getEffectiveDailyActivity(state, todayKey);
  const addVerses =
    typeof delta.verses === 'number' &&
    Number.isFinite(delta.verses) &&
    delta.verses > 0
      ? Math.floor(delta.verses)
      : 0;
  const addSeconds =
    typeof delta.seconds === 'number' &&
    Number.isFinite(delta.seconds) &&
    delta.seconds > 0
      ? Math.floor(delta.seconds)
      : 0;

  return {
    activityDate: todayKey,
    versesToday: base.versesToday + addVerses,
    secondsToday: base.secondsToday + addSeconds,
  };
}

export function getDailyTargetProgress(
  config: DailyTargetConfig,
  activity: DailyActivityState,
  todayKey: string = getLocalDateKey()
): DailyTargetProgress {
  const safeConfig = normalizeDailyTargetConfig(config);
  const effective = getEffectiveDailyActivity(activity, todayKey);

  if (safeConfig.metric === 'verses') {
    const currentValue = effective.versesToday;
    const targetValue = safeConfig.targetValue;
    const ratio = targetValue > 0 ? currentValue / targetValue : 0;
    const percent = Math.min(100, Math.max(0, Math.round(ratio * 100)));
    const isAchieved = currentValue >= targetValue;
    const remainingValue = Math.max(0, targetValue - currentValue);

    return {
      metric: 'verses',
      currentValue,
      targetValue,
      versesToday: effective.versesToday,
      secondsToday: effective.secondsToday,
      percent,
      isAchieved,
      remainingValue,
    };
  }

  const targetSeconds = safeConfig.targetValue * 60;
  const currentMinutes = Math.floor(effective.secondsToday / 60);
  const ratio = targetSeconds > 0 ? effective.secondsToday / targetSeconds : 0;
  const percent = Math.min(100, Math.max(0, Math.round(ratio * 100)));
  const isAchieved = effective.secondsToday >= targetSeconds;
  const remainingSeconds = Math.max(0, targetSeconds - effective.secondsToday);
  const remainingMinutes = isAchieved
    ? 0
    : Math.max(1, Math.ceil(remainingSeconds / 60));

  return {
    metric: 'minutes',
    currentValue: currentMinutes,
    targetValue: safeConfig.targetValue,
    versesToday: effective.versesToday,
    secondsToday: effective.secondsToday,
    percent,
    isAchieved,
    remainingValue: remainingMinutes,
  };
}
