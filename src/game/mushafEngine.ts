export interface AyahData {
  numberInSurah: number;
  text: string;
  translationId: string;
  page: number;
  juz: number;
  /** Optional per-ayah origin metadata used in cross-surah sessions such as Review Mistakes */
  sourceSurahNumber?: number;
  sourceSurahNameLatin?: string;
  sourceSurahNameArabic?: string;
  mistakeCount?: number;
  masteredStreak?: number;
}

export interface SurahData {
  number: number;
  nameArabic: string;
  nameLatin: string;
  meaningId: string;
  revelationType: string;
  juz: number;
  startPage: number;
  endPage: number;
  ayahs: AyahData[];
}

export interface SurahMeta {
  number: number;
  nameArabic: string;
  nameLatin: string;
  revelationType: string;
  numberOfAyahs: number;
}

export type GameMode =
  | 'tebak-ayat'
  | 'tebak-arti'
  | 'tantangan-waktu'
  | 'tebak-murottal';
export type ReviewPracticeMode = 'tebak-ayat' | 'tebak-arti';
export type SessionKind = 'surah' | 'review-mistakes' | 'murottal-quiz';
export type GameLevel = 1 | 2;
export type MurottalScopeId =
  | 'short-surahs'
  | 'juz-30'
  | 'all-offline'
  | 'single-surah';

export const TIME_ATTACK_AYAH_BONUS_SEC = 3;
export const TIME_ATTACK_MISTAKE_PENALTY_SEC = 3;

export function isWordBasedMode(mode: GameMode): boolean {
  return mode === 'tebak-ayat' || mode === 'tantangan-waktu';
}

export function calculateTimeAttackLimitSeconds(
  remainingTokensCount: number,
  level: GameLevel
): number {
  const safeCount = Math.max(1, Math.floor(remainingTokensCount));
  const secondsPerWord = level === 1 ? 4 : 3;
  const minSeconds = level === 1 ? 30 : 22;
  return Math.max(minSeconds, safeCount * secondsPerWord);
}

export interface WordToken {
  id: string;
  ayahIndex: number;
  ayahNumber: number;
  wordIndexInAyah: number;
  globalIndex: number;
  text: string;
  page: number;
}

export interface ChoiceOption {
  id: string;
  text: string;
  subText?: string;
  surahNumber?: number;
  ayahNumber?: number;
  isCorrect: boolean;
  eliminated: boolean;
}

export interface MurottalQuizMeta {
  scopeId: MurottalScopeId;
  scopeLabel: string;
  awaitingNext: boolean;
  clueRevealed: boolean;
  focusedSurahNumber: number | null;
}

export interface FeedbackEvent {
  type: 'correct' | 'wrong' | 'hint' | 'ayah-complete';
  choiceId?: string;
  message: string;
  nonce: number;
}

export interface MushafGameState {
  sessionKind: SessionKind;
  mode: GameMode;
  level: GameLevel;
  surah: SurahData;
  selectedPage: number | null;
  availablePages: number[];
  ayahs: AyahData[];
  tokens: WordToken[];
  currentTokenIndex: number;
  currentAyahIndex: number;
  choices: ChoiceOption[];
  hearts: number;
  maxHearts: number;
  hintsRemaining: number;
  score: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  mistakeCount: number;
  status: 'playing' | 'victory' | 'gameover';
  gameOverReason: 'hearts' | 'timeout' | null;
  timeLimitSeconds: number | null;
  timeRemainingSeconds: number | null;
  lastFeedback: FeedbackEvent | null;
  startedAt: number;
  murottalMeta?: MurottalQuizMeta;
}

export const BASMALAH_TEXT = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(num: number): string {
  return String(Math.max(0, Math.floor(num)))
    .split('')
    .map((ch) => {
      const idx = Number(ch);
      return Number.isNaN(idx) ? ch : ARABIC_DIGITS[idx];
    })
    .join('');
}

export function cleanArabicText(text: string): string {
  return text.replace(/^\uFEFF/, '').replace(/\s+/g, ' ').trim();
}

export function stripBasmalah(
  text: string,
  surahNumber: number,
  ayahNumber: number
): string {
  const cleaned = cleanArabicText(text);
  if (surahNumber === 1 || surahNumber === 9 || ayahNumber !== 1) {
    return cleaned;
  }
  if (cleaned.startsWith(BASMALAH_TEXT)) {
    return cleaned.slice(BASMALAH_TEXT.length).trim();
  }
  // Fallback: handle alternate Uthmani basmalah spelling if loaded from API
  const words = cleaned.split(' ');
  if (
    words.length > 4 &&
    words[0].includes('بِسْم') &&
    words[3].includes('رَّحِيم')
  ) {
    return words.slice(4).join(' ').trim();
  }
  return cleaned;
}

/**
 * Splits an Arabic Quran verse into clean clickable word tokens.
 * Keeps standalone waqf/pause marks attached to the preceding word so players
 * never have to select isolated punctuation symbols.
 */
export function tokenizeAyah(text: string): string[] {
  const cleaned = cleanArabicText(text);
  if (!cleaned) return [];
  const rawParts = cleaned.split(' ').filter(Boolean);
  const tokens: string[] = [];
  const waqfOnlyRegex = /^[\u06D6-\u06ED\u0615-\u061A\u06DE\u06E9]+$/;

  for (const part of rawParts) {
    if (waqfOnlyRegex.test(part) && tokens.length > 0) {
      tokens[tokens.length - 1] = `${tokens[tokens.length - 1]} ${part}`;
    } else {
      tokens.push(part);
    }
  }
  return tokens;
}

/** Deterministic PRNG (Mulberry32) so tests and rounds are reproducible */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const FALLBACK_ARABIC_DISTRACTORS = [
  'اللَّهِ',
  'رَبِّ',
  'النَّاسِ',
  'الْحَقِّ',
  'الْأَرْضِ',
  'يَوْمِ',
  'الْعَالَمِينَ',
  'مِنْ',
  'فِي',
  'عَلَىٰ',
];

const FALLBACK_INDONESIAN_DISTRACTORS = [
  'Katakanlah: Dialah Allah, Yang Maha Esa.',
  'Dengan menyebut nama Allah Yang Maha Pemurah lagi Maha Penyayang.',
  'Demi masa, sesungguhnya manusia benar-benar dalam kerugian.',
  'Maka nikmat Tuhan kamu yang manakah yang kamu dustakan?',
  'Sesungguhnya bersama kesulitan ada kemudahan.',
  'Hanya kepada Engkaulah kami menyembah dan hanya kepada Engkaulah kami mohon pertolongan.',
  'Tunjukilah kami jalan yang lurus.',
  'Sesungguhnya Kami telah memberikan kepadamu nikmat yang banyak.',
];

export function buildWordChoices(
  tokens: WordToken[],
  currentIndex: number,
  level: GameLevel,
  seed: number
): ChoiceOption[] {
  const target = tokens[currentIndex];
  if (!target) return [];

  const choiceCount = level === 1 ? 4 : 6;
  const rng = createRng(seed + currentIndex * 7919 + level * 131);

  // Prioritize words from nearby verses in the same surah ("benerin ayat yang suka ketuker")
  const candidateTexts: string[] = [];
  const seen = new Set<string>([target.text]);

  // First add nearby upcoming words (indices +1..+12) and recent words (-8..-1)
  const nearbyIndices: number[] = [];
  for (let offset = 1; offset <= 14; offset++) {
    if (currentIndex + offset < tokens.length) nearbyIndices.push(currentIndex + offset);
    if (currentIndex - offset >= 0) nearbyIndices.push(currentIndex - offset);
  }
  const restIndices: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (Math.abs(i - currentIndex) > 14) restIndices.push(i);
  }

  const orderedPool = [
    ...shuffleWithRng(nearbyIndices, rng),
    ...shuffleWithRng(restIndices, rng),
  ];

  for (const idx of orderedPool) {
    const word = tokens[idx].text;
    if (!seen.has(word)) {
      seen.add(word);
      candidateTexts.push(word);
      if (candidateTexts.length >= choiceCount - 1) break;
    }
  }

  if (candidateTexts.length < choiceCount - 1) {
    for (const fallback of shuffleWithRng(FALLBACK_ARABIC_DISTRACTORS, rng)) {
      if (!seen.has(fallback)) {
        seen.add(fallback);
        candidateTexts.push(fallback);
        if (candidateTexts.length >= choiceCount - 1) break;
      }
    }
  }

  const options: ChoiceOption[] = [
    {
      id: `opt-correct-${currentIndex}`,
      text: target.text,
      isCorrect: true,
      eliminated: false,
    },
    ...candidateTexts.slice(0, choiceCount - 1).map((text, idx) => ({
      id: `opt-dist-${currentIndex}-${idx}`,
      text,
      isCorrect: false,
      eliminated: false,
    })),
  ];

  return shuffleWithRng(options, rng);
}

export function buildMeaningChoices(
  ayahs: AyahData[],
  currentAyahIndex: number,
  level: GameLevel,
  seed: number
): ChoiceOption[] {
  const target = ayahs[currentAyahIndex];
  if (!target) return [];

  const choiceCount = level === 1 ? 3 : 4;
  const rng = createRng(seed + currentAyahIndex * 4099 + level * 97);
  const seen = new Set<string>([target.translationId.trim()]);
  const distractors: string[] = [];

  const otherAyahs = ayahs.filter((_, idx) => idx !== currentAyahIndex);
  for (const a of shuffleWithRng(otherAyahs, rng)) {
    const t = a.translationId.trim();
    if (t && !seen.has(t)) {
      seen.add(t);
      distractors.push(t);
      if (distractors.length >= choiceCount - 1) break;
    }
  }

  if (distractors.length < choiceCount - 1) {
    for (const fb of shuffleWithRng(FALLBACK_INDONESIAN_DISTRACTORS, rng)) {
      if (!seen.has(fb)) {
        seen.add(fb);
        distractors.push(fb);
        if (distractors.length >= choiceCount - 1) break;
      }
    }
  }

  const options: ChoiceOption[] = [
    {
      id: `meaning-correct-${currentAyahIndex}`,
      text: target.translationId.trim(),
      isCorrect: true,
      eliminated: false,
    },
    ...distractors.slice(0, choiceCount - 1).map((text, idx) => ({
      id: `meaning-dist-${currentAyahIndex}-${idx}`,
      text,
      isCorrect: false,
      eliminated: false,
    })),
  ];

  return shuffleWithRng(options, rng);
}

export function getAvailablePages(surah: SurahData): number[] {
  const pages = Array.from(new Set(surah.ayahs.map((a) => a.page))).sort(
    (a, b) => a - b
  );
  return pages;
}

export function getStartingPageForJuz(
  surah: SurahData,
  preferredJuz?: number | null
): number | null {
  const pages = getAvailablePages(surah);
  if (pages.length <= 1) return null;
  if (preferredJuz) {
    const matchAyah = surah.ayahs.find((a) => a.juz === preferredJuz);
    if (matchAyah) return matchAyah.page;
  }
  return pages[0];
}

export function getNextPageInSurah(
  availablePages: number[],
  currentPage: number | null
): number | null {
  if (currentPage === null || availablePages.length <= 1) return null;
  const idx = availablePages.indexOf(currentPage);
  if (idx === -1 || idx + 1 >= availablePages.length) return null;
  return availablePages[idx + 1];
}

export function createMushafGame(
  surah: SurahData,
  mode: GameMode,
  level: GameLevel,
  selectedPage: number | null = null,
  seed: number = 104729,
  startAyahNumber: number | null = null
): MushafGameState {
  const availablePages = getAvailablePages(surah);
  const requestedAyah =
    startAyahNumber !== null
      ? surah.ayahs.find((a) => a.numberInSurah === startAyahNumber) ?? null
      : null;

  const activePage =
    requestedAyah !== null && availablePages.length > 1
      ? requestedAyah.page
      : selectedPage !== null && availablePages.includes(selectedPage)
        ? selectedPage
        : availablePages.length > 1
          ? availablePages[0]
          : null;

  const filteredAyahs = (
    activePage !== null
      ? surah.ayahs.filter((a) => a.page === activePage)
      : surah.ayahs
  ).map((a) => ({
    ...a,
    text: stripBasmalah(a.text, surah.number, a.numberInSurah),
  }));

  const tokens: WordToken[] = [];
  let globalIndex = 0;
  filteredAyahs.forEach((ayah, ayahIndex) => {
    const words = tokenizeAyah(ayah.text);
    words.forEach((word, wordIndexInAyah) => {
      tokens.push({
        id: `${surah.number}-${ayahIndex}-${ayah.numberInSurah}-${wordIndexInAyah}`,
        ayahIndex,
        ayahNumber: ayah.numberInSurah,
        wordIndexInAyah,
        globalIndex,
        text: word,
        page: ayah.page,
      });
      globalIndex++;
    });
  });

  const matchedAyahIndex =
    requestedAyah !== null
      ? filteredAyahs.findIndex(
          (a) => a.numberInSurah === requestedAyah.numberInSurah
        )
      : -1;
  const startAyahIndex = matchedAyahIndex >= 0 ? matchedAyahIndex : 0;

  const matchedTokenIndex =
    requestedAyah !== null
      ? tokens.findIndex((t) => t.ayahIndex === startAyahIndex)
      : -1;
  const startTokenIndex = matchedTokenIndex >= 0 ? matchedTokenIndex : 0;

  const maxHearts = level === 1 ? 5 : 3;
  const hintsRemaining = level === 1 ? 3 : 2;

  const wordBased = isWordBasedMode(mode);
  const choices = wordBased
    ? buildWordChoices(tokens, startTokenIndex, level, seed)
    : buildMeaningChoices(filteredAyahs, startAyahIndex, level, seed);

  const remainingTokenCount = Math.max(1, tokens.length - startTokenIndex);
  const timeLimitSeconds =
    mode === 'tantangan-waktu'
      ? calculateTimeAttackLimitSeconds(remainingTokenCount, level)
      : null;

  return {
    sessionKind: 'surah',
    mode,
    level,
    surah,
    selectedPage: activePage,
    availablePages,
    ayahs: filteredAyahs,
    tokens,
    currentTokenIndex: wordBased ? startTokenIndex : 0,
    currentAyahIndex: startAyahIndex,
    choices,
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
    timeLimitSeconds,
    timeRemainingSeconds: timeLimitSeconds,
    lastFeedback: null,
    startedAt: Date.now(),
  };
}

/**
 * Creates a dedicated practice session containing ONLY the previously missed verses
 * (potentially spanning multiple Surahs), keeping every verse's origin metadata intact.
 */
export function createReviewMistakesGame(
  mistakeAyahs: AyahData[],
  practiceMode: ReviewPracticeMode,
  level: GameLevel,
  seed: number = 104729
): MushafGameState {
  if (mistakeAyahs.length === 0) {
    throw new Error('Tidak ada ayat kesalahan untuk dilatihkan.');
  }

  const normalizedAyahs: AyahData[] = mistakeAyahs.map((ayah) => ({
    ...ayah,
    text: stripBasmalah(
      ayah.text,
      ayah.sourceSurahNumber ?? 0,
      ayah.numberInSurah
    ),
  }));

  const uniqueSurahNumbers = new Set(
    normalizedAyahs.map((a) => a.sourceSurahNumber ?? 0).filter((n) => n > 0)
  );
  const surahCount = Math.max(1, uniqueSurahNumbers.size);
  const firstAyah = normalizedAyahs[0];
  const lastAyah = normalizedAyahs[normalizedAyahs.length - 1];

  const syntheticSurah: SurahData = {
    number: firstAyah.sourceSurahNumber ?? 1,
    nameArabic: 'مُرَاجَعَةُ الْأَخْطَاءِ',
    nameLatin: 'Ulangi Kesalahan',
    meaningId: `${normalizedAyahs.length} ayat dari ${surahCount} surat`,
    revelationType: `${surahCount} Surat`,
    juz: firstAyah.juz,
    startPage: firstAyah.page,
    endPage: lastAyah.page,
    ayahs: normalizedAyahs,
  };

  const tokens: WordToken[] = [];
  let globalIndex = 0;
  normalizedAyahs.forEach((ayah, ayahIndex) => {
    const surahTag = ayah.sourceSurahNumber ?? 0;
    const words = tokenizeAyah(ayah.text);
    words.forEach((word, wordIndexInAyah) => {
      tokens.push({
        id: `review-${surahTag}-${ayahIndex}-${ayah.numberInSurah}-${wordIndexInAyah}`,
        ayahIndex,
        ayahNumber: ayah.numberInSurah,
        wordIndexInAyah,
        globalIndex,
        text: word,
        page: ayah.page,
      });
      globalIndex++;
    });
  });

  const maxHearts = level === 1 ? 5 : 3;
  const hintsRemaining = level === 1 ? 3 : 2;
  const wordBased = isWordBasedMode(practiceMode);
  const choices = wordBased
    ? buildWordChoices(tokens, 0, level, seed)
    : buildMeaningChoices(normalizedAyahs, 0, level, seed);

  return {
    sessionKind: 'review-mistakes',
    mode: practiceMode,
    level,
    surah: syntheticSurah,
    selectedPage: null,
    availablePages: [],
    ayahs: normalizedAyahs,
    tokens,
    currentTokenIndex: 0,
    currentAyahIndex: 0,
    choices,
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
  };
}

export function evaluateGuess(
  state: MushafGameState,
  choiceId: string,
  seed: number = 104729
): MushafGameState {
  if (state.status !== 'playing') return state;
  const selected = state.choices.find((c) => c.id === choiceId);
  if (!selected || selected.eliminated) return state;

  const nextNonce = (state.lastFeedback?.nonce ?? 0) + 1;

  if (selected.isCorrect) {
    const nextStreak = state.streak + 1;
    const nextBestStreak = Math.max(state.bestStreak, nextStreak);
    const streakBonus = Math.min(nextStreak * 5, 50);
    const basePoints = state.level === 1 ? 15 : 25;
    const nextScore = state.score + basePoints + streakBonus;
    const nextCorrect = state.correctCount + 1;

    if (isWordBasedMode(state.mode)) {
      const prevToken = state.tokens[state.currentTokenIndex];
      const nextIndex = state.currentTokenIndex + 1;
      const finished = nextIndex >= state.tokens.length;
      const nextToken = state.tokens[nextIndex];
      const completedAyah =
        finished ||
        (prevToken && nextToken && nextToken.ayahIndex !== prevToken.ayahIndex);

      const nextTimeRemaining =
        state.mode === 'tantangan-waktu' && state.timeRemainingSeconds !== null
          ? completedAyah && !finished
            ? Math.min(
                (state.timeLimitSeconds ?? state.timeRemainingSeconds) + 30,
                state.timeRemainingSeconds + TIME_ATTACK_AYAH_BONUS_SEC
              )
            : state.timeRemainingSeconds
          : state.timeRemainingSeconds;

      const ayahCompleteMsg =
        state.mode === 'tantangan-waktu'
          ? `Ayat ${prevToken.ayahNumber} selesai! +${TIME_ATTACK_AYAH_BONUS_SEC} detik`
          : `Ayat ${prevToken.ayahNumber} selesai!`;

      return {
        ...state,
        currentTokenIndex: nextIndex,
        currentAyahIndex: finished
          ? state.ayahs.length - 1
          : nextToken.ayahIndex,
        choices: finished
          ? []
          : buildWordChoices(state.tokens, nextIndex, state.level, seed + nextNonce),
        score: nextScore,
        streak: nextStreak,
        bestStreak: nextBestStreak,
        correctCount: nextCorrect,
        status: finished ? 'victory' : 'playing',
        timeRemainingSeconds: nextTimeRemaining,
        lastFeedback: {
          type: completedAyah ? 'ayah-complete' : 'correct',
          choiceId,
          message: finished
            ? state.sessionKind === 'review-mistakes'
              ? 'Masyaallah! Semua ayat kesalahan berhasil diulang!'
              : 'Masyaallah! Halaman selesai sempurna!'
            : completedAyah
              ? ayahCompleteMsg
              : 'Tepat! Lanjutkan ke kata berikutnya.',
          nonce: nextNonce,
        },
      };
    } else {
      const nextAyahIndex = state.currentAyahIndex + 1;
      const finished = nextAyahIndex >= state.ayahs.length;

      return {
        ...state,
        currentAyahIndex: nextAyahIndex,
        choices: finished
          ? []
          : buildMeaningChoices(state.ayahs, nextAyahIndex, state.level, seed + nextNonce),
        score: nextScore,
        streak: nextStreak,
        bestStreak: nextBestStreak,
        correctCount: nextCorrect,
        status: finished ? 'victory' : 'playing',
        lastFeedback: {
          type: 'ayah-complete',
          choiceId,
          message: finished
            ? 'Masyaallah! Semua arti ayat berhasil dijawab!'
            : `Tepat! Arti ayat ${state.ayahs[state.currentAyahIndex].numberInSurah} benar.`,
          nonce: nextNonce,
        },
      };
    }
  }

  // Wrong answer
  const nextHearts = Math.max(0, state.hearts - 1);
  const nextTimeRemaining =
    state.mode === 'tantangan-waktu' && state.timeRemainingSeconds !== null
      ? Math.max(0, state.timeRemainingSeconds - TIME_ATTACK_MISTAKE_PENALTY_SEC)
      : state.timeRemainingSeconds;
  const timedOut =
    state.mode === 'tantangan-waktu' &&
    nextTimeRemaining !== null &&
    nextTimeRemaining <= 0;
  const isGameOver = nextHearts <= 0 || timedOut;
  const gameOverReason: 'hearts' | 'timeout' | null = isGameOver
    ? timedOut && nextHearts > 0
      ? 'timeout'
      : 'hearts'
    : null;

  return {
    ...state,
    hearts: nextHearts,
    streak: 0,
    mistakeCount: state.mistakeCount + 1,
    status: isGameOver ? 'gameover' : 'playing',
    gameOverReason,
    timeRemainingSeconds: nextTimeRemaining,
    choices: state.choices.map((c) =>
      c.id === choiceId ? { ...c, eliminated: true } : c
    ),
    lastFeedback: {
      type: 'wrong',
      choiceId,
      message: timedOut
        ? 'Waktu habis. Silakan berlatih kembali agar hafalan semakin lancar.'
        : isGameOver
          ? 'Kesempatan habis. Silakan ulangi latihan agar hafalan semakin kuat.'
          : state.mode === 'tantangan-waktu'
            ? `Belum tepat (-${TIME_ATTACK_MISTAKE_PENALTY_SEC} dtk), silakan perhatikan urutan ayatnya.`
            : 'Belum tepat, silakan perhatikan urutan ayatnya kembali.',
      nonce: nextNonce,
    },
  };
}

export function tickTimeAttack(
  state: MushafGameState,
  deltaSeconds: number = 1
): MushafGameState {
  if (
    state.status !== 'playing' ||
    state.mode !== 'tantangan-waktu' ||
    state.timeRemainingSeconds === null
  ) {
    return state;
  }

  const nextRemaining = Math.max(0, state.timeRemainingSeconds - deltaSeconds);
  if (nextRemaining <= 0) {
    const nextNonce = (state.lastFeedback?.nonce ?? 0) + 1;
    return {
      ...state,
      timeRemainingSeconds: 0,
      status: 'gameover',
      gameOverReason: 'timeout',
      lastFeedback: {
        type: 'wrong',
        message: 'Waktu habis. Silakan berlatih kembali agar bacaan semakin lancar dan tepat.',
        nonce: nextNonce,
      },
    };
  }

  return {
    ...state,
    timeRemainingSeconds: nextRemaining,
  };
}

/**
 * Hint system: eliminates half of remaining wrong options; if only 1 wrong
 * option remains, reveals the correct answer directly by eliminating the last distractor.
 */
export function applyHint(state: MushafGameState): MushafGameState {
  if (state.status !== 'playing' || state.hintsRemaining <= 0) return state;

  const activeDistractors = state.choices.filter((c) => !c.isCorrect && !c.eliminated);
  if (activeDistractors.length === 0) return state;

  const removeCount = Math.max(1, Math.ceil(activeDistractors.length / 2));
  const idsToEliminate = new Set(
    activeDistractors.slice(0, removeCount).map((c) => c.id)
  );
  const nextNonce = (state.lastFeedback?.nonce ?? 0) + 1;

  return {
    ...state,
    hintsRemaining: state.hintsRemaining - 1,
    choices: state.choices.map((c) =>
      idsToEliminate.has(c.id) ? { ...c, eliminated: true } : c
    ),
    lastFeedback: {
      type: 'hint',
      message:
        activeDistractors.length === removeCount
          ? 'Bantuan dipakai: tinggal jawaban yang benar!'
          : `Bantuan dipakai: ${removeCount} pilihan pengecoh disingkirkan.`,
      nonce: nextNonce,
    },
  };
}

export function getAccuracyPercent(correctCount: number, mistakeCount: number): number {
  const total = correctCount + mistakeCount;
  if (total === 0) return 100;
  return Math.round((correctCount / total) * 100);
}

export function calculateStars(
  accuracyPercent: number,
  heartsRemaining: number,
  maxHearts: number
): 1 | 2 | 3 {
  if (heartsRemaining === maxHearts && accuracyPercent >= 95) return 3;
  if (accuracyPercent >= 80 && heartsRemaining >= Math.ceil(maxHearts / 2)) return 2;
  return 1;
}
