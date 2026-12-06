import { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Compass,
  Crown,
  Flame,
  Languages,
  Lock,
  ScrollText,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import {
  evaluateAchievements,
  getAchievementSummary,
  type AchievementCategory,
  type AchievementIconKey,
  type AchievementStatus,
} from '../utils/achievements';
import type { ProgressStore } from '../utils/progressStorage';

interface AchievementsSectionProps {
  progress: ProgressStore;
}

type BadgeFilter = 'all' | 'unlocked' | 'locked';

const CATEGORY_STYLES: Record<
  AchievementCategory,
  {
    outerFill: string;
    innerStroke: string;
    iconClass: string;
    cardBg: string;
    cardBorder: string;
    barClass: string;
    tagClass: string;
  }
> = {
  streak: {
    outerFill: '#D97706',
    innerStroke: '#FDE68A',
    iconClass: 'text-white',
    cardBg:
      'bg-gradient-to-br from-[#FFFBF0] to-[#FEF3D6]/75 dark:from-[#262014] dark:to-[#1F1A11]',
    cardBorder: 'border-[#EED296] dark:border-[#5C4822]',
    barClass: 'bg-[#D97706] dark:bg-[#F5B74B]',
    tagClass:
      'bg-[#FEF0C3] text-[#9A4D00] dark:bg-[#3A2B12] dark:text-[#FCD34D]',
  },
  juz: {
    outerFill: '#2E7D1B',
    innerStroke: '#B6E6A2',
    iconClass: 'text-white',
    cardBg:
      'bg-gradient-to-br from-[#F7FCF4] to-[#E6F5DE]/80 dark:from-[#16281B] dark:to-[#122016]',
    cardBorder: 'border-[#B9DCAC] dark:border-[#2E5434]',
    barClass: 'bg-[#2E7D1B] dark:bg-[#7AD458]',
    tagClass:
      'bg-[#DCF2D1] text-[#225B14] dark:bg-[#1E3B22] dark:text-[#9BE382]',
  },
  mastery: {
    outerFill: '#B45309',
    innerStroke: '#FCD34D',
    iconClass: 'text-[#FFFBEB]',
    cardBg:
      'bg-gradient-to-br from-[#FDFBF2] to-[#F8EED3]/80 dark:from-[#241E14] dark:to-[#1C1810]',
    cardBorder: 'border-[#E6D19C] dark:border-[#544424]',
    barClass: 'bg-[#B45309] dark:bg-[#F5B74B]',
    tagClass:
      'bg-[#FDECC2] text-[#8C4507] dark:bg-[#3A2A14] dark:text-[#FCD34D]',
  },
  consistency: {
    outerFill: '#2B6E57',
    innerStroke: '#A7E3CE',
    iconClass: 'text-white',
    cardBg:
      'bg-gradient-to-br from-[#F4FBF8] to-[#E2F3EC]/80 dark:from-[#132620] dark:to-[#101F1A]',
    cardBorder: 'border-[#B8DDD0] dark:border-[#274B3E]',
    barClass: 'bg-[#2B6E57] dark:bg-[#52C49A]',
    tagClass:
      'bg-[#D8F0E6] text-[#1D5542] dark:bg-[#1A3B30] dark:text-[#8FE6C6]',
  },
};

function BadgeIcon({
  iconKey,
  className,
}: {
  iconKey: AchievementIconKey;
  className: string;
}) {
  switch (iconKey) {
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'flame':
      return <Flame className={className} aria-hidden="true" />;
    case 'crown':
      return <Crown className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} aria-hidden="true" />;
    case 'compass':
      return <Compass className={className} aria-hidden="true" />;
    case 'languages':
      return <Languages className={className} aria-hidden="true" />;
    case 'scroll':
      return <ScrollText className={className} aria-hidden="true" />;
    case 'trophy':
      return <Trophy className={className} aria-hidden="true" />;
  }
}

function DigitalMedallion({ badge }: { badge: AchievementStatus }) {
  const palette = CATEGORY_STYLES[badge.category];
  const outerFill = badge.unlocked ? palette.outerFill : '#CFD6CB';
  const innerStroke = badge.unlocked ? palette.innerStroke : '#B2BEB0';

  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
      <svg
        viewBox="0 0 64 64"
        className={`h-12 w-12 drop-shadow-2xs ${!badge.unlocked ? 'dark:opacity-40' : ''}`}
        aria-hidden="true"
      >
        <g transform="translate(32 32)">
          <rect
            x="-20"
            y="-20"
            width="40"
            height="40"
            rx="6"
            fill={outerFill}
          />
          <rect
            x="-20"
            y="-20"
            width="40"
            height="40"
            rx="6"
            transform="rotate(45)"
            fill={outerFill}
          />
          <circle
            cx="0"
            cy="0"
            r="17"
            fill="none"
            stroke={innerStroke}
            strokeWidth="1.8"
            strokeOpacity="0.85"
          />
        </g>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">
        <BadgeIcon
          iconKey={badge.iconKey}
          className={`h-5 w-5 ${
            badge.unlocked
              ? palette.iconClass
              : 'text-[#6D7B6D] dark:text-[#96AE9A]'
          }`}
        />
      </span>
    </div>
  );
}

export function AchievementsSection({ progress }: AchievementsSectionProps) {
  const [filter, setFilter] = useState<BadgeFilter>('all');

  const badges = useMemo(() => evaluateAchievements(progress), [progress]);
  const summary = useMemo(() => getAchievementSummary(badges), [badges]);

  const visibleBadges = useMemo(() => {
    if (filter === 'unlocked') return badges.filter((b) => b.unlocked);
    if (filter === 'locked') return badges.filter((b) => !b.unlocked);
    return badges;
  }, [badges, filter]);

  return (
    <section
      aria-label="Lencana Pencapaian"
      data-testid="achievements-section"
      className="mt-6 rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2]/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.3)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF0C3] text-[#B45309] dark:bg-[#342913] dark:text-[#F5C563]"
          >
            <Award className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="font-display text-lg font-bold text-[#1A3321] sm:text-xl dark:text-[#ECF3EC]">
                Lencana Pencapaian
              </h2>
              <span
                data-testid="achievements-count"
                className="text-xs font-extrabold text-[#2D6A1A] tabular-nums dark:text-[#86DA68]"
              >
                {summary.unlockedCount}/{summary.totalCount} Terbuka
              </span>
            </div>
            <p className="text-xs text-[#556D5B] dark:text-[#96AE9A]">
              Kumpulkan lencana digital dari setiap target istiqamah dan pencapaian hafalan surat Anda.
            </p>
          </div>
        </div>

        {/* Filter Controls */}
        <div
          role="tablist"
          aria-label="Filter lencana pencapaian"
          className="inline-flex rounded-xl bg-[#EEF3E8] p-1 text-xs font-bold dark:bg-[#0F1B14]"
        >
          {(
            [
              { id: 'all', label: `Semua (${summary.totalCount})` },
              { id: 'unlocked', label: `Terbuka (${summary.unlockedCount})` },
              {
                id: 'locked',
                label: `Terkunci (${summary.totalCount - summary.unlockedCount})`,
              },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[34px] cursor-pointer rounded-lg px-2.5 py-1 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                    : 'text-[#556E59] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Badges Grid */}
      {visibleBadges.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-[#D3E0D2] bg-[#F9FCF8] px-4 py-6 text-center dark:border-[#2B4133] dark:bg-[#121E17]">
          <p className="text-sm font-semibold text-[#2E4834] dark:text-[#DCEADB]">
            {filter === 'unlocked'
              ? 'Belum ada lencana terbuka'
              : 'Masyaallah, semua lencana sudah terbuka!'}
          </p>
          <p className="mt-0.5 text-xs text-[#647B68] dark:text-[#8FA894]">
            {filter === 'unlocked'
              ? 'Selesaikan 1 surat hari ini untuk meraih lencana Langkah Pertama.'
              : 'Pertahankan murojaah harian Anda agar hafalan senantiasa terjaga.'}
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {visibleBadges.map((badge) => {
            const palette = CATEGORY_STYLES[badge.category];
            return (
              <article
                key={badge.id}
                data-testid={`achievement-card-${badge.id}`}
                data-unlocked={badge.unlocked ? 'true' : 'false'}
                className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                  badge.unlocked
                    ? `${palette.cardBg} ${palette.cardBorder} shadow-2xs`
                    : 'border-[#E2E8DF] bg-[#F9FAF6] dark:border-[#24382C] dark:bg-[#121E17]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2.5">
                    <DigitalMedallion badge={badge} />
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        badge.unlocked
                          ? palette.tagClass
                          : 'bg-[#ECEFE9] text-[#6A7B6D] dark:bg-[#1C2D23] dark:text-[#8FA894]'
                      }`}
                    >
                      {badge.unlocked ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Terbuka
                        </>
                      ) : (
                        <>
                          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                          Terkunci
                        </>
                      )}
                    </span>
                  </div>

                  <h3
                    className={`mt-2.5 font-display text-sm font-extrabold leading-snug ${
                      badge.unlocked
                        ? 'text-[#1A3321] dark:text-[#ECF3EC]'
                        : 'text-[#495C4D] dark:text-[#C5D8C8]'
                    }`}
                  >
                    {badge.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5B705E] dark:text-[#96AE9A]">
                    {badge.description}
                  </p>
                </div>

                {/* Progress Bar & Milestone Counter */}
                <div className="mt-3 border-t border-black/5 pt-2 dark:border-white/8">
                  <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums">
                    <span
                      className={
                        badge.unlocked
                          ? 'text-[#2D6A1A] dark:text-[#86DA68]'
                          : 'text-[#657968] dark:text-[#96AE9A]'
                      }
                    >
                      {badge.progressLabel}
                    </span>
                    <span className="text-[#6B806E] dark:text-[#89A28E]">
                      {badge.progressPercent}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`Progres lencana ${badge.title}`}
                    aria-valuenow={badge.progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E3E9DE] dark:bg-[#223529]"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        badge.unlocked
                          ? palette.barClass
                          : 'bg-[#9CB996] dark:bg-[#496A52]'
                      }`}
                      style={{ width: `${badge.progressPercent}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
