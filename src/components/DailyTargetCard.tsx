import { useState, type FormEvent } from 'react';
import { CheckCircle2, Settings2, Target } from 'lucide-react';
import {
  DAILY_TARGET_LIMITS,
  DAILY_TARGET_PRESETS,
  getDailyTargetProgress,
  validateDailyTargetValue,
  type DailyActivityState,
  type DailyTargetConfig,
  type DailyTargetMetric,
} from '../utils/dailyTarget';

interface DailyTargetCardProps {
  config: DailyTargetConfig;
  activity: DailyActivityState;
  onSaveTarget: (config: DailyTargetConfig) => void;
}

export function DailyTargetCard({
  config,
  activity,
  onSaveTarget,
}: DailyTargetCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftMetric, setDraftMetric] = useState<DailyTargetMetric>(
    config.metric
  );
  const [draftValue, setDraftValue] = useState<string>(
    String(config.targetValue)
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const progress = getDailyTargetProgress(config, activity);

  const openEditor = () => {
    setDraftMetric(config.metric);
    setDraftValue(String(config.targetValue));
    setValidationError(null);
    setIsEditing(true);
  };

  const handleSelectMetric = (nextMetric: DailyTargetMetric) => {
    setDraftMetric(nextMetric);
    setValidationError(null);
    if (nextMetric === config.metric) {
      setDraftValue(String(config.targetValue));
    } else {
      setDraftValue('10');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateDailyTargetValue(draftMetric, draftValue);
    if (!result.valid) {
      setValidationError(result.error);
      return;
    }
    onSaveTarget({ metric: draftMetric, targetValue: result.value });
    setValidationError(null);
    setIsEditing(false);
  };

  const unitLabel = progress.metric === 'verses' ? 'ayat' : 'menit';
  const currentDisplay =
    progress.metric === 'minutes' &&
    progress.secondsToday > 0 &&
    progress.currentValue === 0
      ? '< 1'
      : String(progress.currentValue);

  const statusText = progress.isAchieved
    ? 'Target tercapai!'
    : progress.percent === 0 && progress.secondsToday === 0
      ? 'Belum dimulai'
      : `Sisa ${progress.remainingValue} ${unitLabel}`;

  const presets = DAILY_TARGET_PRESETS[draftMetric];
  const limits = DAILY_TARGET_LIMITS[draftMetric];

  return (
    <div
      data-testid="daily-target-card"
      className="mb-2.5 rounded-xl border border-[#DCE5C8] bg-[#F5F9EE] px-3.5 py-2.5 dark:border-[#283E30] dark:bg-[#121F17]"
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              progress.isAchieved
                ? 'bg-[#DCF2D1] text-[#2B6A17] dark:bg-[#1F3E22] dark:text-[#86DA68]'
                : 'bg-[#E8F1E2] text-[#3D7F22] dark:bg-[#1C3223] dark:text-[#7AD458]'
            }`}
          >
            {progress.isAchieved ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <Target className="h-5 w-5" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                Target Harian
              </span>
              <span className="text-[#78887A] dark:text-[#5E7866]" aria-hidden="true">
                ·
              </span>
              <span
                data-testid="daily-target-status"
                className={`font-semibold ${
                  progress.isAchieved
                    ? 'text-[#2D6A1A] dark:text-[#86DA68]'
                    : 'text-[#5A725E] dark:text-[#98B19D]'
                }`}
              >
                {statusText}
              </span>
            </div>
            <p
              data-testid="daily-target-summary"
              className="mt-0.5 text-[11px] font-medium text-[#526B56] tabular-nums dark:text-[#96AE9A]"
            >
              <strong className="text-[#1A3321] dark:text-[#ECF3EC]">
                {currentDisplay}
              </strong>{' '}
              / {progress.targetValue} {unitLabel} ({progress.percent}%)
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-expanded={isEditing}
          aria-label="Atur target harian"
          onClick={() => (isEditing ? setIsEditing(false) : openEditor())}
          className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#C9DEC6] bg-white px-2.5 py-1 text-[11px] font-bold text-[#2D6A1A] transition-colors hover:border-[#4E9626] hover:bg-[#F3FAF0] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] dark:border-[#2C4535] dark:bg-[#1B2C22] dark:text-[#9BE382] dark:hover:border-[#539E35] dark:hover:bg-[#23372A]"
        >
          <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isEditing ? 'Tutup' : 'Atur'}</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div
        role="progressbar"
        aria-label="Progres target harian"
        aria-valuenow={progress.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#DCE9D6] dark:bg-[#223529]"
      >
        <div
          data-testid="daily-target-bar"
          className={`h-full rounded-full transition-all duration-300 ${
            progress.isAchieved
              ? 'bg-[#2E7D1B] dark:bg-[#6CC24A]'
              : 'bg-[#4E9626] dark:bg-[#57AE34]'
          }`}
          style={{ width: `${progress.percent}%` }}
        />
      </div>

      {/* Inline Editor */}
      {isEditing && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-3 rounded-xl border border-[#D4E3D1] bg-white p-3 dark:border-[#2A4133] dark:bg-[#16241C]"
        >
          <div
            className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#EEF3E8] p-1 dark:bg-[#0F1B14]"
            role="group"
            aria-label="Pilih satuan target harian"
          >
            <button
              type="button"
              aria-pressed={draftMetric === 'verses'}
              onClick={() => handleSelectMetric('verses')}
              className={`min-h-[36px] cursor-pointer rounded-md px-2 py-1 text-xs font-bold transition-colors ${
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
              className={`min-h-[36px] cursor-pointer rounded-md px-2 py-1 text-xs font-bold transition-colors ${
                draftMetric === 'minutes'
                  ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                  : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
              }`}
            >
              Durasi Menit
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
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
                  className={`min-h-[32px] flex-1 cursor-pointer rounded-lg border px-2 py-1 text-xs font-bold tabular-nums transition-colors ${
                    selected
                      ? 'border-[#3D7F22] bg-[#3D7F22] text-white'
                      : 'border-[#D4E2D3] bg-[#F8FBF7] text-[#2C4633] hover:border-[#6BB242] dark:border-[#2A4133] dark:bg-[#121E17] dark:text-[#C5D8C8] dark:hover:border-[#539E35]'
                  }`}
                >
                  {preset} {draftMetric === 'verses' ? 'ayat' : 'mnt'}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5">
            <label
              htmlFor="daily-target-input"
              className="block text-[11px] font-bold text-[#3D5742] dark:text-[#B9CEBC]"
            >
              Target khusus ({limits.min}–{limits.max}{' '}
              {draftMetric === 'verses' ? 'ayat' : 'menit'})
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                id="daily-target-input"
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
                className="h-9 w-full rounded-lg border border-[#D4E2D3] bg-[#F8FBF7] px-3 text-xs font-bold text-[#1A3321] tabular-nums focus:border-[#4E9626] focus:bg-white focus:outline-none dark:border-[#2D4536] dark:bg-[#111D16] dark:text-[#ECF3EC] dark:focus:border-[#6CC24A]"
              />
              <button
                type="submit"
                className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#3D7F22] px-3.5 text-xs font-bold text-white shadow-[0_2px_0_#295915] hover:bg-[#336D1B]"
              >
                Simpan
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
          </div>
        </form>
      )}
    </div>
  );
}
