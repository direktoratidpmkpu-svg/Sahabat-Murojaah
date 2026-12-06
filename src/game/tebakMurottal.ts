import {
  createRng,
  stripBasmalah,
  tokenizeAyah,
  type AyahData,
  type ChoiceOption,
  type GameLevel,
  type MurottalScopeId,
  type MushafGameState,
  type SurahData,
  type SurahMeta,
} from './mushafEngine';

export const MUROTTAL_SHORT_CLIP_SECONDS = 8;

export interface MurottalScopeOption {
  id: Exclude<MurottalScopeId, 'single-surah'>;
  label: string;
  shortLabel: string;
  description: string;
}

export const MUROTTAL_SCOPE_OPTIONS: readonly MurottalScopeOption[] = [
  {
    id: 'short-surahs',
    label: 'Surat Pendek',
    shortLabel: 'Ad-Duha – An-Nas',
    description: '22 surat pendek paling akrab di telinga',
  },
  {
    id: 'juz-30',
    label: 'Juz 30',
    shortLabel: 'An-Naba – An-Nas',
    description: 'Seluruh 37 surat Juz Amma',
  },
  {
    id: 'all-offline',
    label: 'Semua Offline',
    shortLabel: '39 Surat Siap',
    description: 'Juz 30 ditambah Al-Fatihah & Al-Mulk',
  },
] as const;

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getMurottalQuestionCount(
  level: GameLevel,
  maxAvailable: number
): number {
  const target = level === 1 ? 8 : 10;
  return Math.max(1, Math.min(target, maxAvailable));
}

export function selectMurottalPoolSurahs(
  bundledSurahs: SurahData[],
  scopeId: MurottalScopeId,
  focusedSurah?: SurahData | null
): SurahData[] {
  if (scopeId === 'single-surah' && focusedSurah) {
    return [focusedSurah];
  }
  if (scopeId === 'short-surahs') {
    const filtered = bundledSurahs.filter(
      (s) => s.number >= 93 && s.number <= 114
    );
    return filtered.length > 0 ? filtered : bundledSurahs;
  }
  if (scopeId === 'juz-30') {
    const filtered = bundledSurahs.filter((s) => s.number >= 78);
    return filtered.length > 0 ? filtered : bundledSurahs;
  }
  return bundledSurahs;
}

export function getMurottalScopeLabel(
  scopeId: MurottalScopeId,
  focusedSurah?: SurahData | null
): string {
  if (scopeId === 'single-surah' && focusedSurah) {
    return `Surah ${focusedSurah.nameLatin}`;
  }
  const found = MUROTTAL_SCOPE_OPTIONS.find((opt) => opt.id === scopeId);
  return found ? found.label : 'Juz 30';
}

export function formatMurottalChoiceLabel(
  surahNameLatin: string,
  ayahNumber: number
): string {
  return `QS. ${surahNameLatin} · Ayat ${ayahNumber}`;
}

export function extractVerseOpeningClue(
  arabicText: string,
  wordCount: number = 2
): string {
  const tokens = tokenizeAyah(arabicText);
  if (tokens.length === 0) return '';
  const limit = Math.max(1, Math.min(wordCount, Math.max(1, tokens.length - 1)));
  if (tokens.length <= 2) {
    return `${tokens[0]} ...`;
  }
  return `${tokens.slice(0, limit).join(' ')} ...`;
}

interface CandidateRef {
  surahNumber: number;
  surahNameLatin: string;
  surahNameArabic: string;
  ayahNumber: number;
  juz?: number;
}

function makeRefKey(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`;
}

/**
 * Generates realistic, unique (Surah, Ayah) multiple-choice distractors:
 * - Mixes nearby ayahs from the SAME Surah (tests exact ayah numbering)
 * - Mixes neighboring/pool Surahs with valid in-range ayah numbers (tests Surah recognition)
 */
export function buildMurottalChoices(
  targetAyah: AyahData,
  poolSurahs: SurahData[],
  allSurahMeta: SurahMeta[],
  level: GameLevel,
  seed: number,
  singleSurahFocus: boolean = false
): ChoiceOption[] {
  const targetSurahNumber = targetAyah.sourceSurahNumber ?? poolSurahs[0]?.number ?? 1;
  const metaMap = new Map<number, SurahMeta>(
    allSurahMeta.map((m) => [m.number, m])
  );
  const poolMap = new Map<number, SurahData>(
    poolSurahs.map((s) => [s.number, s])
  );

  const targetSurahData = poolMap.get(targetSurahNumber);
  const targetMeta = metaMap.get(targetSurahNumber);
  const targetNameLatin =
    targetAyah.sourceSurahNameLatin ??
    targetSurahData?.nameLatin ??
    targetMeta?.nameLatin ??
    `Surah ${targetSurahNumber}`;
  const targetNameArabic =
    targetAyah.sourceSurahNameArabic ??
    targetSurahData?.nameArabic ??
    targetMeta?.nameArabic ??
    '';
  const targetMaxAyahs =
    targetSurahData?.ayahs.length ?? targetMeta?.numberOfAyahs ?? targetAyah.numberInSurah;

  const choiceCount = level === 1 ? 4 : 6;
  const rng = createRng(
    seed + targetSurahNumber * 1009 + targetAyah.numberInSurah * 313 + level * 71
  );

  const seen = new Set<string>([
    makeRefKey(targetSurahNumber, targetAyah.numberInSurah),
  ]);
  const distractors: CandidateRef[] = [];

  // 1. Same-surah nearby ayahs so user genuinely recalls ayah numbers too
  const desiredSameSurah = singleSurahFocus
    ? level === 1
      ? 2
      : 3
    : level === 1
      ? 1
      : 2;

  const sameSurahOffsets = shuffleWithRng([-3, -2, -1, 1, 2, 3, -4, 4, 5, -5], rng);
  for (const offset of sameSurahOffsets) {
    if (distractors.length >= desiredSameSurah) break;
    const candidateAyah = targetAyah.numberInSurah + offset;
    if (candidateAyah < 1 || candidateAyah > targetMaxAyahs) continue;
    const key = makeRefKey(targetSurahNumber, candidateAyah);
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push({
      surahNumber: targetSurahNumber,
      surahNameLatin: targetNameLatin,
      surahNameArabic: targetNameArabic,
      ayahNumber: candidateAyah,
      juz: targetAyah.juz,
    });
  }

  // 2. Other Surahs from the active pool first (or neighboring Surahs from allSurahMeta)
  const otherPoolSurahs = shuffleWithRng(
    poolSurahs.filter((s) => s.number !== targetSurahNumber),
    rng
  );

  const neighborMeta = shuffleWithRng(
    allSurahMeta.filter(
      (m) =>
        m.number !== targetSurahNumber &&
        Math.abs(m.number - targetSurahNumber) <= 12
    ),
    rng
  );

  const fallbackMeta = shuffleWithRng(
    allSurahMeta.filter((m) => m.number !== targetSurahNumber),
    rng
  );

  const pickAyahNumberForSurah = (maxAyahs: number): number => {
    const safeMax = Math.max(1, maxAyahs);
    // Prefer a plausible ayah number near the target's ayah number when in range
    const preferredOffsets = shuffleWithRng([0, -1, 1, -2, 2, 3], rng);
    for (const off of preferredOffsets) {
      const candidate = targetAyah.numberInSurah + off;
      if (candidate >= 1 && candidate <= safeMax) {
        return candidate;
      }
    }
    return Math.max(1, Math.min(safeMax, Math.floor(rng() * safeMax) + 1));
  };

  for (const s of otherPoolSurahs) {
    if (distractors.length >= choiceCount - 1) break;
    const ayahNum = pickAyahNumberForSurah(s.ayahs.length);
    const key = makeRefKey(s.number, ayahNum);
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push({
      surahNumber: s.number,
      surahNameLatin: s.nameLatin,
      surahNameArabic: s.nameArabic,
      ayahNumber: ayahNum,
      juz: s.juz,
    });
  }

  for (const m of [...neighborMeta, ...fallbackMeta]) {
    if (distractors.length >= choiceCount - 1) break;
    const ayahNum = pickAyahNumberForSurah(m.numberOfAyahs);
    const key = makeRefKey(m.number, ayahNum);
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push({
      surahNumber: m.number,
      surahNameLatin: m.nameLatin,
      surahNameArabic: m.nameArabic,
      ayahNumber: ayahNum,
    });
  }

  // 3. Final safety fill from target Surah if catalog was minimal (e.g., tiny mock test)
  for (let a = 1; a <= targetMaxAyahs && distractors.length < choiceCount - 1; a++) {
    const key = makeRefKey(targetSurahNumber, a);
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push({
      surahNumber: targetSurahNumber,
      surahNameLatin: targetNameLatin,
      surahNameArabic: targetNameArabic,
      ayahNumber: a,
      juz: targetAyah.juz,
    });
  }

  const options: ChoiceOption[] = [
    {
      id: `murottal-correct-${targetSurahNumber}-${targetAyah.numberInSurah}`,
      text: formatMurottalChoiceLabel(targetNameLatin, targetAyah.numberInSurah),
      subText: targetNameArabic
        ? `${targetNameArabic} · Surat ke-${targetSurahNumber}`
        : `Surat ke-${targetSurahNumber}`,
      surahNumber: targetSurahNumber,
      ayahNumber: targetAyah.numberInSurah,
      isCorrect: true,
      eliminated: false,
    },
    ...distractors.slice(0, choiceCount - 1).map((d, idx) => ({
      id: `murottal-dist-${targetSurahNumber}-${targetAyah.numberInSurah}-${idx}`,
      text: formatMurottalChoiceLabel(d.surahNameLatin, d.ayahNumber),
      subText: d.surahNameArabic
        ? `${d.surahNameArabic} · Surat ke-${d.surahNumber}`
        : `Surat ke-${d.surahNumber}`,
      surahNumber: d.surahNumber,
      ayahNumber: d.ayahNumber,
      isCorrect: false,
      eliminated: false,
    })),
  ];

  return shuffleWithRng(options, rng);
}

export interface CreateTebakMurottalParams {
  poolSurahs: SurahData[];
  allSurahMeta: SurahMeta[];
  scopeId: MurottalScopeId;
  level: GameLevel;
  questionCount?: number;
  focusedSurah?: SurahData | null;
  seed?: number;
}

export function createTebakMurottalGame({
  poolSurahs,
  allSurahMeta,
  scopeId,
  level,
  questionCount,
  focusedSurah = null,
  seed = 104729,
}: CreateTebakMurottalParams): MushafGameState {
  const effectivePool =
    scopeId === 'single-surah' && focusedSurah
      ? [focusedSurah]
      : poolSurahs.length > 0
        ? poolSurahs
        : focusedSurah
          ? [focusedSurah]
          : [];

  if (effectivePool.length === 0) {
    throw new Error('Tidak ada surat yang tersedia untuk mode Tebak Murottal.');
  }

  const rng = createRng(seed + level * 997 + effectivePool.length * 37);

  // Build normalized candidate ayahs with explicit origin metadata
  const bySurah = effectivePool
    .map((surah) => ({
      surah,
      ayahs: shuffleWithRng(
        surah.ayahs
          .map((ayah) => ({
            ...ayah,
            text: stripBasmalah(ayah.text, surah.number, ayah.numberInSurah),
            sourceSurahNumber: surah.number,
            sourceSurahNameLatin: surah.nameLatin,
            sourceSurahNameArabic: surah.nameArabic,
          }))
          .filter((a) => a.text.length > 0),
        rng
      ),
    }))
    .filter((entry) => entry.ayahs.length > 0);

  const totalAvailable = bySurah.reduce((sum, entry) => sum + entry.ayahs.length, 0);
  if (totalAvailable === 0) {
    throw new Error('Tidak ada ayat yang tersedia untuk mode Tebak Murottal.');
  }

  const targetCount =
    questionCount !== undefined
      ? Math.max(1, Math.min(questionCount, totalAvailable))
      : getMurottalQuestionCount(level, totalAvailable);

  // Round-robin pick across shuffled surahs so multi-surah quizzes span diverse Surahs
  const shuffledSurahQueues = shuffleWithRng(bySurah, rng).map((entry) => ({
    ...entry,
    cursor: 0,
  }));

  const selectedAyahs: AyahData[] = [];
  let safety = 0;
  while (selectedAyahs.length < targetCount && safety < totalAvailable + 20) {
    safety++;
    let progressed = false;
    for (const queue of shuffledSurahQueues) {
      if (selectedAyahs.length >= targetCount) break;
      if (queue.cursor < queue.ayahs.length) {
        selectedAyahs.push(queue.ayahs[queue.cursor]);
        queue.cursor++;
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  const scopeLabel = getMurottalScopeLabel(scopeId, focusedSurah);
  const firstAyah = selectedAyahs[0];
  const lastAyah = selectedAyahs[selectedAyahs.length - 1];
  const singleSurahFocus = scopeId === 'single-surah' && focusedSurah !== null;

  const syntheticSurah: SurahData = singleSurahFocus && focusedSurah
    ? focusedSurah
    : {
        number: firstAyah.sourceSurahNumber ?? 90,
        nameArabic: 'تَخْمِينُ الْمُرَتَّلِ',
        nameLatin: `Tebak Murottal · ${scopeLabel}`,
        meaningId: `${selectedAyahs.length} klip audio ayat`,
        revelationType: scopeLabel,
        juz: firstAyah.juz,
        startPage: firstAyah.page,
        endPage: lastAyah.page,
        ayahs: selectedAyahs,
      };

  const maxHearts = level === 1 ? 5 : 3;
  const hintsRemaining = level === 1 ? 3 : 2;

  const initialChoices = buildMurottalChoices(
    selectedAyahs[0],
    effectivePool,
    allSurahMeta,
    level,
    seed,
    singleSurahFocus
  );

  return {
    sessionKind: 'murottal-quiz',
    mode: 'tebak-murottal',
    level,
    surah: syntheticSurah,
    selectedPage: null,
    availablePages: [],
    ayahs: selectedAyahs,
    tokens: [],
    currentTokenIndex: 0,
    currentAyahIndex: 0,
    choices: initialChoices,
    hearts: maxHearts,
    maxHearts,
    hintsRemaining,
    score: 0,
    streak: 0,
    bestStreak: 0,
    correctCount: 0,
    mistakeCount: 0,
    status: 'playing',
    gameOverReason: null,
    timeLimitSeconds: null,
    timeRemainingSeconds: null,
    lastFeedback: null,
    startedAt: Date.now(),
    murottalMeta: {
      scopeId,
      scopeLabel,
      awaitingNext: false,
      clueRevealed: false,
      focusedSurahNumber: singleSurahFocus && focusedSurah ? focusedSurah.number : null,
    },
  };
}

export function evaluateMurottalGuess(
  state: MushafGameState,
  choiceId: string
): MushafGameState {
  if (state.status !== 'playing' || state.mode !== 'tebak-murottal') {
    return state;
  }
  if (state.murottalMeta?.awaitingNext) {
    return state;
  }

  const selected = state.choices.find((c) => c.id === choiceId);
  if (!selected || selected.eliminated) return state;

  const nextNonce = (state.lastFeedback?.nonce ?? 0) + 1;
  const activeAyah = state.ayahs[state.currentAyahIndex];
  const surahLatin =
    activeAyah?.sourceSurahNameLatin ?? state.surah.nameLatin;

  if (selected.isCorrect) {
    const nextStreak = state.streak + 1;
    const nextBestStreak = Math.max(state.bestStreak, nextStreak);
    const streakBonus = Math.min(nextStreak * 10, 60);
    const basePoints = state.level === 1 ? 25 : 40;
    // Slight reduction only if clue was used (still rewarding!)
    const clueAdjustment = state.murottalMeta?.clueRevealed ? -5 : 0;
    const nextScore = Math.max(
      state.score + 10,
      state.score + basePoints + streakBonus + clueAdjustment
    );

    return {
      ...state,
      score: nextScore,
      streak: nextStreak,
      bestStreak: nextBestStreak,
      correctCount: state.correctCount + 1,
      murottalMeta: state.murottalMeta
        ? { ...state.murottalMeta, awaitingNext: true }
        : {
            scopeId: 'juz-30',
            scopeLabel: 'Juz 30',
            awaitingNext: true,
            clueRevealed: false,
            focusedSurahNumber: null,
          },
      lastFeedback: {
        type: 'ayah-complete',
        choiceId,
        message: `Tepat! QS. ${surahLatin} ayat ${activeAyah?.numberInSurah ?? 1}.`,
        nonce: nextNonce,
      },
    };
  }

  const nextHearts = Math.max(0, state.hearts - 1);
  const isGameOver = nextHearts <= 0;

  return {
    ...state,
    hearts: nextHearts,
    streak: 0,
    mistakeCount: state.mistakeCount + 1,
    status: isGameOver ? 'gameover' : 'playing',
    gameOverReason: isGameOver ? 'hearts' : null,
    choices: state.choices.map((c) =>
      c.id === choiceId ? { ...c, eliminated: true } : c
    ),
    lastFeedback: {
      type: 'wrong',
      choiceId,
      message: isGameOver
        ? 'Kesempatan habis. Silakan dengarkan kembali murottal agar hafalan semakin kuat.'
        : 'Belum tepat, silakan putar ulang klipnya dan perhatikan awal atau akhir ayat.',
      nonce: nextNonce,
    },
  };
}

export function advanceMurottalQuestion(
  state: MushafGameState,
  poolSurahs: SurahData[],
  allSurahMeta: SurahMeta[],
  seed: number = 104729
): MushafGameState {
  if (
    state.status !== 'playing' ||
    state.mode !== 'tebak-murottal' ||
    !state.murottalMeta?.awaitingNext
  ) {
    return state;
  }

  const nextIndex = state.currentAyahIndex + 1;
  const finished = nextIndex >= state.ayahs.length;

  if (finished) {
    return {
      ...state,
      currentAyahIndex: state.ayahs.length,
      choices: [],
      status: 'victory',
      murottalMeta: {
        ...state.murottalMeta,
        awaitingNext: false,
      },
      lastFeedback: {
        type: 'ayah-complete',
        message: 'Masyaallah! Semua klip murottal berhasil ditebak!',
        nonce: (state.lastFeedback?.nonce ?? 0) + 1,
      },
    };
  }

  const nextAyah = state.ayahs[nextIndex];
  const singleSurahFocus = state.murottalMeta.scopeId === 'single-surah';
  const nextChoices = buildMurottalChoices(
    nextAyah,
    poolSurahs,
    allSurahMeta,
    state.level,
    seed + nextIndex * 173,
    singleSurahFocus
  );

  return {
    ...state,
    currentAyahIndex: nextIndex,
    choices: nextChoices,
    murottalMeta: {
      ...state.murottalMeta,
      awaitingNext: false,
      clueRevealed: false,
    },
    lastFeedback: null,
  };
}

export function revealMurottalClue(state: MushafGameState): MushafGameState {
  if (
    state.status !== 'playing' ||
    state.mode !== 'tebak-murottal' ||
    !state.murottalMeta ||
    state.murottalMeta.awaitingNext ||
    state.murottalMeta.clueRevealed
  ) {
    return state;
  }

  return {
    ...state,
    murottalMeta: {
      ...state.murottalMeta,
      clueRevealed: true,
    },
  };
}
