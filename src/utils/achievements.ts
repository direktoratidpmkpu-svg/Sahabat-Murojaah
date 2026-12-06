export type AchievementCategory =
  | 'streak'
  | 'juz'
  | 'mastery'
  | 'consistency';

export type AchievementIconKey =
  | 'sparkles'
  | 'flame'
  | 'crown'
  | 'star'
  | 'compass'
  | 'languages'
  | 'scroll'
  | 'trophy';

export interface AchievementProgressInput {
  records: Record<
    string,
    {
      stars: 1 | 2 | 3;
      bestScore: number;
      bestAccuracy: number;
      completedAt: number;
    }
  >;
  totalSessionsCompleted: number;
  longestDailyStreak: number;
  totalVersesCompleted: number;
  unlockedAchievements: Record<string, number>;
}

export interface AchievementStatus {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: AchievementCategory;
  iconKey: AchievementIconKey;
  unlocked: boolean;
  unlockedAt: number | null;
  current: number;
  target: number;
  progressPercent: number;
  progressLabel: string;
}

export interface AchievementSummary {
  unlockedCount: number;
  totalCount: number;
}

interface AchievementDefinition {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: AchievementCategory;
  iconKey: AchievementIconKey;
  target: number;
  measure: (stats: DerivedStats) => {
    current: number;
    progressLabel: string;
  };
}

interface DerivedStats {
  totalSessionsCompleted: number;
  longestDailyStreak: number;
  totalVersesCompleted: number;
  uniqueCompletedSurahsCount: number;
  juz30CompletedSurahsCount: number;
  hasPerfectThreeStars: boolean;
  hasTebakAyatCompletion: boolean;
  hasTebakArtiCompletion: boolean;
}

function computeDerivedStats(input: AchievementProgressInput): DerivedStats {
  const uniqueSurahs = new Set<number>();
  const juz30Surahs = new Set<number>();
  let hasPerfectThreeStars = false;
  let hasTebakAyatCompletion = false;
  let hasTebakArtiCompletion = false;

  for (const [key, rec] of Object.entries(input.records)) {
    if (!rec || rec.stars <= 0) continue;
    if (rec.stars >= 3) hasPerfectThreeStars = true;

    const [surahPart, modePart] = key.split(':');
    const surahNum = Number(surahPart);
    if (Number.isInteger(surahNum) && surahNum >= 1 && surahNum <= 114) {
      uniqueSurahs.add(surahNum);
      if (surahNum >= 78 && surahNum <= 114) {
        juz30Surahs.add(surahNum);
      }
    }

    if (modePart === 'tebak-ayat') hasTebakAyatCompletion = true;
    if (modePart === 'tebak-arti') hasTebakArtiCompletion = true;
  }

  return {
    totalSessionsCompleted: Math.max(0, Math.floor(input.totalSessionsCompleted)),
    longestDailyStreak: Math.max(0, Math.floor(input.longestDailyStreak)),
    totalVersesCompleted: Math.max(0, Math.floor(input.totalVersesCompleted)),
    uniqueCompletedSurahsCount: uniqueSurahs.size,
    juz30CompletedSurahsCount: juz30Surahs.size,
    hasPerfectThreeStars,
    hasTebakAyatCompletion,
    hasTebakArtiCompletion,
  };
}

export const ACHIEVEMENT_DEFINITIONS: readonly AchievementDefinition[] = [
  {
    id: 'first-step',
    title: 'Langkah Pertama',
    subtitle: 'Sesi Perdana',
    description: 'Selesaikan 1 sesi murojaah surat pertama kali.',
    category: 'consistency',
    iconKey: 'sparkles',
    target: 1,
    measure: (s) => ({
      current: Math.min(1, s.totalSessionsCompleted),
      progressLabel: `${Math.min(1, s.totalSessionsCompleted)}/1 sesi`,
    }),
  },
  {
    id: 'three-day-streak',
    title: 'Istiqamah 3 Hari',
    subtitle: 'Streak 3 Hari',
    description: 'Murojaah minimal 1 surat selama 3 hari berturut-turut.',
    category: 'streak',
    iconKey: 'flame',
    target: 3,
    measure: (s) => ({
      current: Math.min(3, s.longestDailyStreak),
      progressLabel: `${Math.min(3, s.longestDailyStreak)}/3 hari`,
    }),
  },
  {
    id: 'ten-day-streak',
    title: 'Streak 10 Hari',
    subtitle: '10 Days Streak',
    description: 'Jaga konsistensi murojaah selama 10 hari berturut-turut.',
    category: 'streak',
    iconKey: 'crown',
    target: 10,
    measure: (s) => ({
      current: Math.min(10, s.longestDailyStreak),
      progressLabel: `${Math.min(10, s.longestDailyStreak)}/10 hari`,
    }),
  },
  {
    id: 'perfect-reciter',
    title: 'Hafalan Presisi',
    subtitle: '3 Bintang Sempurna',
    description: 'Raih penilaian 3 bintang penuh pada satu sesi surat.',
    category: 'mastery',
    iconKey: 'star',
    target: 1,
    measure: (s) => ({
      current: s.hasPerfectThreeStars ? 1 : 0,
      progressLabel: s.hasPerfectThreeStars ? '1/1 sempurna' : '0/1 sempurna',
    }),
  },
  {
    id: 'five-surahs',
    title: 'Penjelajah 5 Surat',
    subtitle: '5 Surat Tuntas',
    description: 'Tuntaskan 5 surat berbeda di halaman Mushaf.',
    category: 'juz',
    iconKey: 'compass',
    target: 5,
    measure: (s) => ({
      current: Math.min(5, s.uniqueCompletedSurahsCount),
      progressLabel: `${Math.min(5, s.uniqueCompletedSurahsCount)}/5 surat`,
    }),
  },
  {
    id: 'bilingual-master',
    title: 'Paham Lafadz & Arti',
    subtitle: '2 Mode Dikuasai',
    description: 'Selesaikan sesi di Mode Tebak Ayat dan Mode Tebak Arti.',
    category: 'mastery',
    iconKey: 'languages',
    target: 2,
    measure: (s) => {
      const count =
        (s.hasTebakAyatCompletion ? 1 : 0) + (s.hasTebakArtiCompletion ? 1 : 0);
      return {
        current: count,
        progressLabel: `${count}/2 mode`,
      };
    },
  },
  {
    id: 'hundred-verses',
    title: '100 Ayat Murojaah',
    subtitle: 'Ratusan Ayat',
    description: 'Kumpulkan total 100 ayat selesai dalam latihan murojaah.',
    category: 'consistency',
    iconKey: 'scroll',
    target: 100,
    measure: (s) => ({
      current: Math.min(100, s.totalVersesCompleted),
      progressLabel: `${Math.min(100, s.totalVersesCompleted)}/100 ayat`,
    }),
  },
  {
    id: 'juz-30-completed',
    title: 'Tuntas Juz 30',
    subtitle: 'Juz 30 Completed',
    description: "Selesaikan seluruh 37 surat Juz 'Amma (An-Naba s.d. An-Naas).",
    category: 'juz',
    iconKey: 'trophy',
    target: 37,
    measure: (s) => ({
      current: Math.min(37, s.juz30CompletedSurahsCount),
      progressLabel: `${Math.min(37, s.juz30CompletedSurahsCount)}/37 surat`,
    }),
  },
];

export function evaluateAchievements(
  input: AchievementProgressInput
): AchievementStatus[] {
  const stats = computeDerivedStats(input);

  return ACHIEVEMENT_DEFINITIONS.map((def) => {
    const measured = def.measure(stats);
    const savedAt = input.unlockedAchievements[def.id];
    const isNowSatisfied = measured.current >= def.target;
    const unlocked = typeof savedAt === 'number' || isNowSatisfied;
    const current = unlocked ? def.target : measured.current;
    const progressPercent = unlocked
      ? 100
      : Math.min(100, Math.max(0, Math.round((current / def.target) * 100)));

    return {
      id: def.id,
      title: def.title,
      subtitle: def.subtitle,
      description: def.description,
      category: def.category,
      iconKey: def.iconKey,
      unlocked,
      unlockedAt: typeof savedAt === 'number' ? savedAt : null,
      current,
      target: def.target,
      progressPercent,
      progressLabel: unlocked
        ? `${def.target}/${def.target} ${measured.progressLabel.split(' ').slice(1).join(' ')}`
        : measured.progressLabel,
    };
  });
}

export function syncUnlockedAchievements(
  input: AchievementProgressInput,
  nowMs: number = Date.now()
): Record<string, number> {
  const next: Record<string, number> = {};
  for (const [id, ts] of Object.entries(input.unlockedAchievements)) {
    if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
      next[id] = ts;
    }
  }

  const statuses = evaluateAchievements({
    ...input,
    unlockedAchievements: next,
  });

  for (const item of statuses) {
    if (item.unlocked && next[item.id] === undefined) {
      next[item.id] = nowMs;
    }
  }

  return next;
}

export function getAchievementSummary(
  statuses: AchievementStatus[]
): AchievementSummary {
  const unlockedCount = statuses.filter((a) => a.unlocked).length;
  return {
    unlockedCount,
    totalCount: statuses.length,
  };
}
