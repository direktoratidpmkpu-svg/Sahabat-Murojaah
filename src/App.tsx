import { useCallback, useEffect, useRef, useState } from 'react';
import { ChoiceTray } from './components/ChoiceTray';
import { GameHud } from './components/GameHud';
import { OutcomeModal, PauseModal } from './components/GameModals';
import { HomeTitleScreen } from './components/HomeTitleScreen';
import { MeadowBackdrop } from './components/MeadowBackdrop';
import { MurottalQuizBoard } from './components/MurottalQuizBoard';
import { MushafBoard } from './components/MushafBoard';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ReflectivePausePanel } from './components/ReflectivePausePanel';
import {
  ALL_SURAH_META,
  BUNDLED_SURAHS,
  getDefaultFeaturedSurah,
  loadSurahData,
} from './data/surahRepository';
import {
  applyHint,
  calculateStars,
  createMushafGame,
  createReviewMistakesGame,
  evaluateGuess,
  getAccuracyPercent,
  getNextPageInSurah,
  getStartingPageForJuz,
  tickTimeAttack,
  type GameLevel,
  type GameMode,
  type MurottalScopeId,
  type MushafGameState,
  type ReviewPracticeMode,
  type SurahData,
} from './game/mushafEngine';
import {
  advanceMurottalQuestion,
  createTebakMurottalGame,
  evaluateMurottalGuess,
  MUROTTAL_SHORT_CLIP_SECONDS,
  revealMurottalClue,
  selectMurottalPoolSurahs,
} from './game/tebakMurottal';
import {
  getEffectivePreferences,
  getMsUntilNextThemeTransition,
  getThemeForLocalTime,
  loadPreferences,
  resolveGameModeForInterface,
  resolveJuzForInterface,
  resolveLevelForInterface,
  resolveMurottalScopeForInterface,
  resolveThemeMode,
  savePreferences,
  type DisplayPreferences,
  type InterfaceMode,
  type ResolvedTheme,
} from './utils/arabicDisplay';
import type { DailyTargetConfig } from './utils/dailyTarget';
import { haptics } from './utils/haptics';
import {
  buildKidsJuz30Summary,
  isJuz30SurahNumber,
} from './utils/kidsJuz30';
import { murottalPlayer } from './utils/murottalAudio';
import {
  clearReadingBookmark,
  dismissMistakeAyah,
  getSurahBestTimeSeconds,
  loadProgress,
  replaceProgressStore,
  saveAyahMasteryOutcome,
  saveCleanAyahMastery,
  saveDailyActivity,
  saveDailyTargetConfig,
  saveMistakeAyah,
  saveReadingBookmark,
  saveReviewMistakesCompletion,
  saveStudyPlanPreferences,
  saveSurahCompletion,
  type ProgressStore,
} from './utils/progressStorage';
import { makeAyahMasteryKey } from './utils/mushafOverview';
import type { StudyPlanPreferences } from './utils/weeklyStudyPlan';
import {
  createBookmarkFromGame,
  isCurrentPageBookmarked,
  type ReadingBookmark,
} from './utils/readingBookmark';
import {
  buildReviewMistakeVerses,
  extractMistakeSurahNumbers,
} from './utils/reviewMistakes';
import { soundFx } from './utils/soundFx';
import {
  buildVerseReflection,
  REFLECTIVE_PAUSE_MS,
  shouldTriggerReflectivePause,
  type VerseReflectionData,
} from './utils/verseReflection';

type ScreenState = 'title' | 'playing' | 'paused';

interface ReflectivePauseState {
  reflection: VerseReflectionData;
  remainingMs: number;
  isHeld: boolean;
}

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('title');
  const [mode, setMode] = useState<GameMode>('tebak-ayat');
  const [isReviewModeSelected, setIsReviewModeSelected] =
    useState<boolean>(false);
  const [reviewPracticeMode, setReviewPracticeMode] =
    useState<ReviewPracticeMode>('tebak-ayat');
  const [murottalScope, setMurottalScope] =
    useState<Exclude<MurottalScopeId, 'single-surah'>>('juz-30');
  const [murottalClipMode, setMurottalClipMode] = useState<'short' | 'full'>(
    'short'
  );
  const [murottalPlaybackRate, setMurottalPlaybackRate] = useState<0.85 | 1>(1);
  const [level, setLevel] = useState<GameLevel>(1);
  const [selectedJuz, setSelectedJuz] = useState<number>(30);
  const [game, setGame] = useState<MushafGameState | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [progress, setProgress] = useState<ProgressStore>(() => loadProgress());
  const [preferences, setPreferences] = useState<DisplayPreferences>(() =>
    loadPreferences()
  );
  const [loadingSurahNumber, setLoadingSurahNumber] = useState<number | null>(
    null
  );
  const [loadingReviewMistakes, setLoadingReviewMistakes] =
    useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isNewBestTime, setIsNewBestTime] = useState<boolean>(false);
  const [bookmarkNotice, setBookmarkNotice] = useState<string | null>(null);
  const [reflectivePause, setReflectivePause] =
    useState<ReflectivePauseState | null>(null);
  const [isOverviewOpen, setIsOverviewOpen] = useState<boolean>(false);
  const [sessionMistakeKeys, setSessionMistakeKeys] = useState<Set<string>>(
    () => new Set()
  );

  const seedRef = useRef<number>(104729);
  const savedVictoryRef = useRef<boolean>(false);
  const recordedAyahsRef = useRef<number>(0);
  const activePlayStartMsRef = useRef<number | null>(null);
  const ayahHadMistakeRef = useRef<boolean>(false);
  const bookmarkNoticeTimerRef = useRef<number | null>(null);
  const mutedRef = useRef<boolean>(muted);
  const autoPlayMurottalRef = useRef<boolean>(preferences.autoPlayMurottal);
  const reflectiveModeRef = useRef<boolean>(preferences.reflectiveMode);
  const murottalPoolRef = useRef<SurahData[]>([]);
  const murottalMetaRef = useRef(ALL_SURAH_META);
  const murottalFocusedSurahRef = useRef<SurahData | null>(null);
  const murottalClipModeRef = useRef<'short' | 'full'>(murottalClipMode);
  const murottalPlaybackRateRef = useRef<0.85 | 1>(murottalPlaybackRate);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    murottalClipModeRef.current = murottalClipMode;
  }, [murottalClipMode]);

  useEffect(() => {
    murottalPlaybackRateRef.current = murottalPlaybackRate;
  }, [murottalPlaybackRate]);

  useEffect(() => {
    autoPlayMurottalRef.current = preferences.autoPlayMurottal;
  }, [preferences.autoPlayMurottal]);

  const effectivePreferences = getEffectivePreferences(preferences);

  useEffect(() => {
    reflectiveModeRef.current = effectivePreferences.reflectiveMode;
    if (!effectivePreferences.reflectiveMode) {
      setReflectivePause(null);
    }
  }, [effectivePreferences.reflectiveMode]);

  const [autoTimeTheme, setAutoTimeTheme] = useState<ResolvedTheme>(() =>
    getThemeForLocalTime(new Date())
  );

  // Keep local-time theme synchronized at exact 06:00 / 18:00 boundaries and when returning to the tab
  useEffect(() => {
    if (preferences.theme !== 'auto') return;

    let timerId: number | null = null;

    const syncNowAndSchedule = () => {
      const now = new Date();
      setAutoTimeTheme(getThemeForLocalTime(now));
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      timerId = window.setTimeout(
        syncNowAndSchedule,
        getMsUntilNextThemeTransition(now)
      );
    };

    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        syncNowAndSchedule();
      }
    };

    syncNowAndSchedule();
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', syncNowAndSchedule);

    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', syncNowAndSchedule);
    };
  }, [preferences.theme]);

  const resolvedTheme: ResolvedTheme =
    preferences.theme === 'auto'
      ? autoTimeTheme
      : resolveThemeMode(preferences.theme);

  // Sync Tailwind v4 class-based dark mode, interface mode dataset, and mobile theme-color meta tag
  useEffect(() => {
    const isDark = resolvedTheme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.dataset.themeMode = preferences.theme;
    document.documentElement.dataset.resolvedTheme = resolvedTheme;
    document.documentElement.dataset.interfaceMode = preferences.interfaceMode;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0D1712' : '#3D7F22');
    }
  }, [preferences.theme, preferences.interfaceMode, resolvedTheme]);

  const applyInterfaceModeConstraints = useCallback(
    (interfaceMode: InterfaceMode) => {
      setMode((prev) => resolveGameModeForInterface(prev, interfaceMode));
      setLevel((prev) => resolveLevelForInterface(prev, interfaceMode));
      setSelectedJuz((prev) => resolveJuzForInterface(prev, interfaceMode));
      setMurottalScope((prev) =>
        resolveMurottalScopeForInterface(prev, interfaceMode)
      );
      if (interfaceMode === 'kids') {
        setIsReviewModeSelected(false);
      }
    },
    []
  );

  const handleChangePreferences = useCallback(
    (next: DisplayPreferences) => {
      const saved = savePreferences(next);
      setPreferences(saved);
      if (getEffectivePreferences(saved).zenMode) {
        setIsOverviewOpen(false);
      }
      applyInterfaceModeConstraints(saved.interfaceMode);
    },
    [applyInterfaceModeConstraints]
  );

  const handleToggleZenMode = useCallback(() => {
    setPreferences((prev) => {
      if (prev.interfaceMode === 'kids') return prev;
      const saved = savePreferences({
        ...prev,
        zenMode: !prev.zenMode,
      });
      if (saved.zenMode) {
        setIsOverviewOpen(false);
      }
      return saved;
    });
  }, []);

  const handleChangeInterfaceMode = useCallback(
    (interfaceMode: InterfaceMode) => {
      setPreferences((prev) => {
        const saved = savePreferences({ ...prev, interfaceMode });
        return saved;
      });
      applyInterfaceModeConstraints(interfaceMode);
    },
    [applyInterfaceModeConstraints]
  );

  const handleToggleTheme = useCallback(() => {
    setPreferences((prev) => {
      const currentResolved = resolveThemeMode(prev.theme, new Date());
      return savePreferences({
        ...prev,
        theme: currentResolved === 'dark' ? 'light' : 'dark',
      });
    });
  }, []);

  const flushActivePlaySeconds = useCallback((keepRunning: boolean) => {
    const startMs = activePlayStartMsRef.current;
    if (startMs === null) return;
    const now = Date.now();
    const elapsed = Math.floor((now - startMs) / 1000);
    if (elapsed > 0) {
      activePlayStartMsRef.current = keepRunning
        ? startMs + elapsed * 1000
        : null;
      const updated = saveDailyActivity({ seconds: elapsed });
      setProgress(updated);
    } else if (!keepRunning) {
      activePlayStartMsRef.current = null;
    }
  }, []);

  const launchSurahSession = useCallback(
    (
      surah: SurahData,
      targetMode: GameMode,
      targetLevel: GameLevel,
      targetPage: number | null = null,
      startAyahNumber: number | null = null
    ) => {
      murottalPlayer.stop();
      flushActivePlaySeconds(false);
      seedRef.current += 37;
      savedVictoryRef.current = false;
      ayahHadMistakeRef.current = false;
      setIsNewBestTime(false);
      setReflectivePause(null);
      setIsOverviewOpen(false);
      setSessionMistakeKeys(new Set());
      const nextGame = createMushafGame(
        surah,
        targetMode,
        targetLevel,
        targetPage,
        seedRef.current,
        startAyahNumber
      );
      recordedAyahsRef.current = nextGame.currentAyahIndex;
      setGame(nextGame);
      setElapsedSeconds(0);
      setErrorMessage(null);
      setScreen('playing');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [flushActivePlaySeconds]
  );

  const launchTebakMurottalSession = useCallback(
    (
      targetScope: Exclude<MurottalScopeId, 'single-surah'>,
      targetLevel: GameLevel,
      focusedSurah: SurahData | null = null
    ) => {
      murottalPlayer.stop();
      flushActivePlaySeconds(false);
      seedRef.current += 53;
      savedVictoryRef.current = false;
      ayahHadMistakeRef.current = false;
      setIsNewBestTime(false);
      setReflectivePause(null);
      setIsOverviewOpen(false);
      setSessionMistakeKeys(new Set());

      const effectiveScope: MurottalScopeId = focusedSurah
        ? 'single-surah'
        : resolveMurottalScopeForInterface(
            targetScope,
            preferences.interfaceMode
          );
      const effectiveLevel = resolveLevelForInterface(
        targetLevel,
        preferences.interfaceMode
      );
      const poolSurahs = selectMurottalPoolSurahs(
        BUNDLED_SURAHS,
        effectiveScope,
        focusedSurah
      );
      const activeMetaPool =
        preferences.interfaceMode === 'kids'
          ? ALL_SURAH_META.filter((m) => isJuz30SurahNumber(m.number))
          : ALL_SURAH_META;
      murottalPoolRef.current = poolSurahs;
      murottalMetaRef.current = activeMetaPool;
      murottalFocusedSurahRef.current = focusedSurah;

      const nextGame = createTebakMurottalGame({
        poolSurahs,
        allSurahMeta: activeMetaPool,
        scopeId: effectiveScope,
        level: effectiveLevel,
        focusedSurah,
        seed: seedRef.current,
      });
      recordedAyahsRef.current = 0;
      setGame(nextGame);
      setElapsedSeconds(0);
      setErrorMessage(null);
      setScreen('playing');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [flushActivePlaySeconds, preferences.interfaceMode]
  );

  const handleStartSurahByNumber = useCallback(
    async (
      surahNumber: number,
      preferredJuz?: number,
      startAyahNumber?: number
    ) => {
      setErrorMessage(null);
      setLoadingSurahNumber(surahNumber);
      try {
        const surah = await loadSurahData(surahNumber);
        const resolvedLevel = resolveLevelForInterface(
          level,
          preferences.interfaceMode
        );
        const resolvedScope = resolveMurottalScopeForInterface(
          murottalScope,
          preferences.interfaceMode
        );
        const resolvedMode = resolveGameModeForInterface(
          mode,
          preferences.interfaceMode
        );
        if (resolvedMode === 'tebak-murottal' && startAyahNumber === undefined) {
          launchTebakMurottalSession(resolvedScope, resolvedLevel, surah);
          return;
        }
        const effectiveMode: GameMode =
          resolvedMode === 'tebak-murottal' ? 'tebak-ayat' : resolvedMode;
        const startPage =
          startAyahNumber !== undefined
            ? null
            : getStartingPageForJuz(surah, preferredJuz);
        launchSurahSession(
          surah,
          effectiveMode,
          resolvedLevel,
          startPage,
          startAyahNumber ?? null
        );
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Gagal memuat surat. Silakan pilih surat Juz 30 yang tersedia offline.'
        );
      } finally {
        setLoadingSurahNumber(null);
      }
    },
    [
      launchSurahSession,
      launchTebakMurottalSession,
      level,
      mode,
      murottalScope,
      preferences.interfaceMode,
    ]
  );

  const handleStartReviewMistakes = useCallback(
    async (practiceMode: ReviewPracticeMode) => {
      const latestProgress = loadProgress();
      setProgress(latestProgress);
      const surahNumbers = extractMistakeSurahNumbers(latestProgress.mistakes);
      if (surahNumbers.length === 0) {
        setErrorMessage(
          'Belum ada ayat kesalahan yang tersimpan untuk diulang.'
        );
        return;
      }

      setErrorMessage(null);
      setLoadingReviewMistakes(true);
      try {
        const settled = await Promise.allSettled(
          surahNumbers.map((num) => loadSurahData(num))
        );
        const surahMap = new Map<number, SurahData>();
        settled.forEach((res) => {
          if (res.status === 'fulfilled') {
            surahMap.set(res.value.number, res.value);
          }
        });

        const verses = buildReviewMistakeVerses(
          latestProgress.mistakes,
          surahMap
        );
        if (verses.length === 0) {
          setErrorMessage(
            'Gagal memuat ayat kesalahan saat offline. Pastikan koneksi internet aktif untuk surat di luar Juz 30.'
          );
          return;
        }

        murottalPlayer.stop();
        flushActivePlaySeconds(false);
        seedRef.current += 37;
        savedVictoryRef.current = false;
        ayahHadMistakeRef.current = false;
        setIsNewBestTime(false);
        setReflectivePause(null);
        setIsOverviewOpen(false);
        setSessionMistakeKeys(new Set());
        const nextGame = createReviewMistakesGame(
          verses.map((v) => v.ayah),
          practiceMode,
          level,
          seedRef.current
        );
        recordedAyahsRef.current = 0;
        setGame(nextGame);
        setElapsedSeconds(0);
        setScreen('playing');
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Gagal menyiapkan sesi Ulangi Kesalahan. Silakan coba lagi.'
        );
      } finally {
        setLoadingReviewMistakes(false);
      }
    },
    [flushActivePlaySeconds, level]
  );

  // Support ?autostart=1 (Al-Balad) and ?autostart=murottal (Tebak Murottal)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart');
    if (autostart === '1') {
      const featured = getDefaultFeaturedSurah();
      launchSurahSession(featured, 'tebak-ayat', 1);
    } else if (autostart === 'murottal') {
      setMode('tebak-murottal');
      launchTebakMurottalSession('juz-30', 1);
    }
  }, [launchSurahSession, launchTebakMurottalSession]);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else if (screen === 'paused') {
      document.body.dataset.state = 'paused';
    } else if (game && game.status !== 'playing') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen, game]);

  // Persist victory record once when a session finishes cleanly
  useEffect(() => {
    if (game && game.status === 'victory' && !savedVictoryRef.current) {
      savedVictoryRef.current = true;
      const accuracy = getAccuracyPercent(game.correctCount, game.mistakeCount);
      const stars = calculateStars(accuracy, game.hearts, game.maxHearts);
      const seconds = Math.max(
        1,
        Math.round((Date.now() - game.startedAt) / 1000)
      );
      setElapsedSeconds(seconds);

      if (game.sessionKind === 'review-mistakes') {
        setIsNewBestTime(false);
        const updated = saveReviewMistakesCompletion();
        setProgress(updated);
      } else if (game.sessionKind === 'murottal-quiz') {
        setIsNewBestTime(false);
        const focusedNum = game.murottalMeta?.focusedSurahNumber ?? null;
        const updated = focusedNum
          ? saveSurahCompletion(
              focusedNum,
              'tebak-murottal',
              stars,
              game.score,
              accuracy,
              undefined,
              seconds
            )
          : saveReviewMistakesCompletion();
        setProgress(updated);
      } else {
        const previousBest = getSurahBestTimeSeconds(
          loadProgress(),
          game.surah.number,
          game.mode
        );
        setIsNewBestTime(
          game.mode === 'tantangan-waktu' &&
            (previousBest === null || seconds < previousBest)
        );

        const updated = saveSurahCompletion(
          game.surah.number,
          game.mode,
          stars,
          game.score,
          accuracy,
          undefined,
          seconds
        );
        setProgress(updated);
      }
      soundFx.playVictory();
      haptics.vibrateVictory();
    } else if (game && game.status === 'gameover' && !savedVictoryRef.current) {
      savedVictoryRef.current = true;
      const seconds = Math.max(
        1,
        Math.round((Date.now() - game.startedAt) / 1000)
      );
      setElapsedSeconds(seconds);
      soundFx.playGameOver();
      haptics.vibrateGameOver();
    }
  }, [game]);

  // Track newly completed verses in the current session toward the daily target
  useEffect(() => {
    if (!game) return;
    const completedAyahs =
      game.sessionKind === 'murottal-quiz'
        ? game.correctCount
        : game.status === 'victory'
          ? game.ayahs.length
          : game.currentAyahIndex;
    const delta = completedAyahs - recordedAyahsRef.current;
    if (delta > 0) {
      recordedAyahsRef.current = completedAyahs;
      const updated = saveDailyActivity({ verses: delta });
      setProgress(updated);
    }
  }, [game]);

  // Auto-play short audio clip whenever a new Tebak Murottal question begins
  const murottalAwaitingNext = Boolean(game?.murottalMeta?.awaitingNext);
  const currentMurottalAyah =
    game?.mode === 'tebak-murottal' ? game.ayahs[game.currentAyahIndex] : null;
  const activeMurottalSurahNum =
    currentMurottalAyah?.sourceSurahNumber ?? game?.surah.number ?? null;
  const activeMurottalAyahNum = currentMurottalAyah?.numberInSurah ?? null;

  useEffect(() => {
    if (
      screen !== 'playing' ||
      !game ||
      game.mode !== 'tebak-murottal' ||
      game.status !== 'playing' ||
      murottalAwaitingNext ||
      activeMurottalSurahNum === null ||
      activeMurottalAyahNum === null
    ) {
      return;
    }
    if (mutedRef.current) return;
    void murottalPlayer.playClip(activeMurottalSurahNum, activeMurottalAyahNum, {
      maxDurationSec:
        murottalClipModeRef.current === 'short'
          ? MUROTTAL_SHORT_CLIP_SECONDS
          : null,
      playbackRate: murottalPlaybackRateRef.current,
    });
  }, [
    screen,
    game?.mode,
    game?.status,
    game?.currentAyahIndex,
    game?.startedAt,
    murottalAwaitingNext,
    activeMurottalSurahNum,
    activeMurottalAyahNum,
  ]);

  // Track active play duration (excluding paused / reflective / overview / backgrounded time)
  const isActivelyPlaying =
    screen === 'playing' &&
    game?.status === 'playing' &&
    reflectivePause === null &&
    !isOverviewOpen;
  useEffect(() => {
    if (!isActivelyPlaying) {
      flushActivePlaySeconds(false);
      return;
    }

    activePlayStartMsRef.current = Date.now();
    const intervalId = window.setInterval(() => {
      if (!document.hidden) {
        flushActivePlaySeconds(true);
      }
    }, 10_000);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        flushActivePlaySeconds(false);
      } else {
        activePlayStartMsRef.current = Date.now();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      flushActivePlaySeconds(false);
    };
  }, [isActivelyPlaying, flushActivePlaySeconds]);

  // Speed Murojaah (Tantangan Waktu) live countdown ticker
  const isTimeAttackRunning =
    isActivelyPlaying && game?.mode === 'tantangan-waktu';
  useEffect(() => {
    if (!isTimeAttackRunning) return;
    const timerId = window.setInterval(() => {
      if (document.hidden) return;
      setGame((prev) => (prev ? tickTimeAttack(prev, 1) : prev));
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [isTimeAttackRunning]);

  // 5-second Reflective Mode countdown timer (pauses when held, paused, or tab hidden)
  const isReflectiveCountdownActive =
    screen === 'playing' &&
    reflectivePause !== null &&
    !reflectivePause.isHeld;
  useEffect(() => {
    if (!isReflectiveCountdownActive) return;
    let lastTickMs = Date.now();
    const timerId = window.setInterval(() => {
      const now = Date.now();
      const delta = now - lastTickMs;
      lastTickMs = now;
      if (document.hidden) return;
      setReflectivePause((prev) => {
        if (!prev || prev.isHeld) return prev;
        const nextRemaining = prev.remainingMs - delta;
        if (nextRemaining <= 0) {
          return null;
        }
        return { ...prev, remainingMs: nextRemaining };
      });
    }, 100);
    return () => window.clearInterval(timerId);
  }, [isReflectiveCountdownActive]);

  const handleUpdateDailyTarget = useCallback((config: DailyTargetConfig) => {
    setProgress(saveDailyTargetConfig(config));
  }, []);

  const handleUpdateStudyPlanPrefs = useCallback(
    (prefs: StudyPlanPreferences) => {
      setProgress(saveStudyPlanPreferences(prefs));
    },
    []
  );

  const handleImportBackup = useCallback(
    (nextProgress: ProgressStore, nextPreferences?: DisplayPreferences) => {
      const restored = replaceProgressStore(nextProgress);
      setProgress(restored);
      if (nextPreferences) {
        const savedPrefs = savePreferences(nextPreferences);
        setPreferences(savedPrefs);
        applyInterfaceModeConstraints(savedPrefs.interfaceMode);
      }
    },
    [applyInterfaceModeConstraints]
  );

  const handleDismissMistake = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      setProgress(dismissMistakeAyah(surahNumber, ayahNumber));
    },
    []
  );

  const showBookmarkNotice = useCallback((text: string) => {
    setBookmarkNotice(text);
    if (bookmarkNoticeTimerRef.current !== null) {
      window.clearTimeout(bookmarkNoticeTimerRef.current);
    }
    bookmarkNoticeTimerRef.current = window.setTimeout(() => {
      setBookmarkNotice(null);
      bookmarkNoticeTimerRef.current = null;
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (bookmarkNoticeTimerRef.current !== null) {
        window.clearTimeout(bookmarkNoticeTimerRef.current);
      }
    };
  }, []);

  const handleToggleBookmark = useCallback(() => {
    if (!game || game.sessionKind === 'review-mistakes') return;
    if (isCurrentPageBookmarked(progress.lastReadBookmark, game)) {
      setProgress(clearReadingBookmark());
      showBookmarkNotice('Penanda dihapus');
      return;
    }
    const bookmark = createBookmarkFromGame(game);
    setProgress(saveReadingBookmark(bookmark));
    haptics.vibrateCorrect();
    showBookmarkNotice(`Hal. ${bookmark.page} ditandai`);
  }, [game, progress.lastReadBookmark, showBookmarkNotice]);

  const handleClearBookmark = useCallback(() => {
    setProgress(clearReadingBookmark());
  }, []);

  const handleResumeBookmark = useCallback(
    async (bookmark: ReadingBookmark) => {
      setErrorMessage(null);
      setLoadingSurahNumber(bookmark.surahNumber);
      try {
        const surah = await loadSurahData(bookmark.surahNumber);
        const targetMode = resolveGameModeForInterface(
          bookmark.mode,
          preferences.interfaceMode
        );
        const targetLevel = resolveLevelForInterface(
          bookmark.level,
          preferences.interfaceMode
        );
        setMode(targetMode);
        setLevel(targetLevel);
        launchSurahSession(
          surah,
          targetMode,
          targetLevel,
          bookmark.page,
          bookmark.ayahNumber
        );
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Gagal membuka halaman yang ditandai. Silakan coba lagi.'
        );
      } finally {
        setLoadingSurahNumber(null);
      }
    },
    [launchSurahSession, preferences.interfaceMode]
  );

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.setMuted(next);
      if (next) murottalPlayer.stop();
      return next;
    });
  }, []);

  const handleSelectChoice = useCallback(
    (choiceId: string) => {
      if (reflectivePause !== null) return;
      setGame((prev) => {
        if (!prev || prev.status !== 'playing') return prev;
        const activeAyahBefore = prev.ayahs[prev.currentAyahIndex];
        const isMurottal = prev.mode === 'tebak-murottal';
        const next = isMurottal
          ? evaluateMurottalGuess(prev, choiceId)
          : evaluateGuess(prev, choiceId, seedRef.current);

        const activeSurahNumber =
          activeAyahBefore?.sourceSurahNumber ?? prev.surah.number;
        const activeSurahNameLatin =
          activeAyahBefore?.sourceSurahNameLatin ?? prev.surah.nameLatin;

        if (next.lastFeedback?.type === 'wrong') {
          soundFx.playWrong();
          if (next.status === 'playing') haptics.vibrateWrong();
          ayahHadMistakeRef.current = true;
          if (activeAyahBefore) {
            const masteryKey = makeAyahMasteryKey(
              activeSurahNumber,
              activeAyahBefore.numberInSurah
            );
            setSessionMistakeKeys((prevKeys) => {
              if (prevKeys.has(masteryKey)) return prevKeys;
              const copy = new Set(prevKeys);
              copy.add(masteryKey);
              return copy;
            });
            const updated = saveMistakeAyah({
              surahNumber: activeSurahNumber,
              surahNameLatin: activeSurahNameLatin,
              ayahNumber: activeAyahBefore.numberInSurah,
              arabicText: activeAyahBefore.text,
            });
            setProgress(updated);
          }
        } else if (next.lastFeedback?.type === 'ayah-complete') {
          if (next.status === 'playing') {
            soundFx.playAyahComplete();
            haptics.vibrateAyahComplete();
          }
          if (activeAyahBefore) {
            let updated = saveAyahMasteryOutcome(
              activeSurahNumber,
              activeAyahBefore.numberInSurah,
              ayahHadMistakeRef.current
            );
            if (!ayahHadMistakeRef.current) {
              updated = saveCleanAyahMastery(
                activeSurahNumber,
                activeAyahBefore.numberInSurah
              );
            }
            setProgress(updated);
          }
          ayahHadMistakeRef.current = false;

          if (
            !isMurottal &&
            activeAyahBefore &&
            autoPlayMurottalRef.current &&
            !mutedRef.current
          ) {
            void murottalPlayer.playAyah(
              activeSurahNumber,
              activeAyahBefore.numberInSurah
            );
          }

          if (
            !isMurottal &&
            activeAyahBefore &&
            shouldTriggerReflectivePause(
              reflectiveModeRef.current,
              next.lastFeedback?.type
            )
          ) {
            setReflectivePause({
              reflection: buildVerseReflection(
                activeSurahNumber,
                activeSurahNameLatin,
                activeAyahBefore
              ),
              remainingMs: REFLECTIVE_PAUSE_MS,
              isHeld: false,
            });
          }
        } else if (next.lastFeedback?.type === 'correct') {
          if (next.status === 'playing') {
            soundFx.playCorrect(next.streak);
            haptics.vibrateCorrect();
          }
        }
        return next;
      });
    },
    [reflectivePause]
  );

  const handleAdvanceMurottal = useCallback(() => {
    murottalPlayer.stop();
    ayahHadMistakeRef.current = false;
    setGame((prev) => {
      if (!prev || prev.mode !== 'tebak-murottal') return prev;
      return advanceMurottalQuestion(
        prev,
        murottalPoolRef.current,
        murottalMetaRef.current,
        seedRef.current
      );
    });
  }, []);

  const handleRevealMurottalClue = useCallback(() => {
    setGame((prev) => (prev ? revealMurottalClue(prev) : prev));
  }, []);

  const handleReplayMurottalAudio = useCallback(
    (forceFull = false) => {
      if (
        !game ||
        game.mode !== 'tebak-murottal' ||
        activeMurottalSurahNum === null ||
        activeMurottalAyahNum === null
      ) {
        return;
      }
      if (mutedRef.current) {
        setMuted(false);
        soundFx.setMuted(false);
      }
      void murottalPlayer.playClip(
        activeMurottalSurahNum,
        activeMurottalAyahNum,
        {
          maxDurationSec:
            forceFull || murottalClipModeRef.current === 'full'
              ? null
              : MUROTTAL_SHORT_CLIP_SECONDS,
          playbackRate: murottalPlaybackRateRef.current,
        }
      );
    },
    [game, activeMurottalSurahNum, activeMurottalAyahNum]
  );

  const handleUseHint = useCallback(() => {
    if (reflectivePause !== null || effectivePreferences.zenMode) return;
    setGame((prev) => {
      if (
        !prev ||
        prev.status !== 'playing' ||
        prev.hintsRemaining <= 0 ||
        prev.murottalMeta?.awaitingNext
      ) {
        return prev;
      }
      soundFx.playHint();
      haptics.vibrateHint();
      return applyHint(prev);
    });
  }, [effectivePreferences.zenMode, reflectivePause]);

  const handleSelectPage = useCallback(
    (page: number) => {
      if (!game) return;
      launchSurahSession(game.surah, game.mode, game.level, page);
    },
    [game, launchSurahSession]
  );

  const handleJumpToAyahFromOverview = useCallback(
    (ayahNumber: number) => {
      if (!game || game.sessionKind !== 'surah') return;
      setIsOverviewOpen(false);
      launchSurahSession(game.surah, game.mode, game.level, null, ayahNumber);
    },
    [game, launchSurahSession]
  );

  const handleRestartCurrent = useCallback(() => {
    if (!game) return;
    const resolvedLevel = resolveLevelForInterface(
      game.level,
      preferences.interfaceMode
    );
    if (game.sessionKind === 'murottal-quiz') {
      launchTebakMurottalSession(
        resolveMurottalScopeForInterface(
          murottalScope,
          preferences.interfaceMode
        ),
        resolvedLevel,
        murottalFocusedSurahRef.current
      );
      return;
    }
    if (game.sessionKind === 'review-mistakes') {
      void handleStartReviewMistakes(
        game.mode === 'tebak-arti' ? 'tebak-arti' : 'tebak-ayat'
      );
      return;
    }
    launchSurahSession(game.surah, game.mode, resolvedLevel, game.selectedPage);
  }, [
    game,
    handleStartReviewMistakes,
    launchSurahSession,
    launchTebakMurottalSession,
    murottalScope,
    preferences.interfaceMode,
  ]);

  const handleNextSurah = useCallback(() => {
    if (!game) return;
    if (preferences.interfaceMode === 'kids') {
      const nextKidsNumber =
        game.surah.number > 78 ? game.surah.number - 1 : 114;
      void handleStartSurahByNumber(nextKidsNumber, 30);
      return;
    }
    const nextNumber = game.surah.number < 114 ? game.surah.number + 1 : 1;
    void handleStartSurahByNumber(nextNumber);
  }, [game, handleStartSurahByNumber, preferences.interfaceMode]);

  const nextPageNumber = game
    ? getNextPageInSurah(game.availablePages, game.selectedPage)
    : null;

  const handleNextPage = useCallback(() => {
    if (!game || nextPageNumber === null) return;
    launchSurahSession(game.surah, game.mode, game.level, nextPageNumber);
  }, [game, launchSurahSession, nextPageNumber]);

  const handleBackHome = useCallback(() => {
    murottalPlayer.stop();
    setReflectivePause(null);
    setIsOverviewOpen(false);
    setScreen('title');
    setGame(null);
  }, []);

  // Keyboard shortcuts across title, playing, and paused states
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (isTyping) return;

      if (screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const isKids = preferences.interfaceMode === 'kids';
          const effectiveMode = resolveGameModeForInterface(
            mode,
            preferences.interfaceMode
          );
          if (
            !isKids &&
            isReviewModeSelected &&
            Object.keys(progress.mistakes).length > 0
          ) {
            void handleStartReviewMistakes(reviewPracticeMode);
          } else if (
            (isKids || !isReviewModeSelected) &&
            effectiveMode === 'tebak-murottal'
          ) {
            launchTebakMurottalSession(
              resolveMurottalScopeForInterface(
                murottalScope,
                preferences.interfaceMode
              ),
              resolveLevelForInterface(level, preferences.interfaceMode)
            );
          } else if (isKids) {
            const kidsNext =
              buildKidsJuz30Summary(ALL_SURAH_META, progress, effectiveMode)
                .nextRecommendedSurah?.number ?? 114;
            void handleStartSurahByNumber(kidsNext, 30);
          } else {
            void handleStartSurahByNumber(90);
          }
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (e.key === 'Escape' && screen === 'playing' && isOverviewOpen) {
        e.preventDefault();
        setIsOverviewOpen(false);
        return;
      }

      if (
        e.key === 'Escape' &&
        screen === 'playing' &&
        effectivePreferences.zenMode
      ) {
        e.preventDefault();
        handleToggleZenMode();
        return;
      }

      if (
        (e.key === 'z' || e.key === 'Z') &&
        screen === 'playing' &&
        preferences.interfaceMode !== 'kids' &&
        game &&
        game.status === 'playing' &&
        reflectivePause === null
      ) {
        e.preventDefault();
        handleToggleZenMode();
        return;
      }

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (game && game.status === 'playing') {
          e.preventDefault();
          setScreen((prev) => (prev === 'paused' ? 'playing' : 'paused'));
        }
        return;
      }

      if (screen === 'playing' && reflectivePause !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setReflectivePause(null);
        }
        return;
      }

      if (screen === 'playing' && game && game.status === 'playing') {
        if (game.mode === 'tebak-murottal') {
          if (game.murottalMeta?.awaitingNext) {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdvanceMurottal();
            } else if (e.key === 'r' || e.key === 'R') {
              e.preventDefault();
              handleReplayMurottalAudio(true);
            }
            return;
          }
          if (e.key === 'r' || e.key === 'R' || e.key === ' ') {
            e.preventDefault();
            handleReplayMurottalAudio(false);
            return;
          }
          if (e.key === 'h' || e.key === 'H') {
            if (effectivePreferences.zenMode) return;
            e.preventDefault();
            handleUseHint();
            return;
          }
          const num = Number(e.key);
          if (num >= 1 && num <= 6) {
            const choice = game.choices[num - 1];
            if (choice && !choice.eliminated) {
              e.preventDefault();
              handleSelectChoice(choice.id);
            }
          }
          return;
        }

        if (e.key === 'o' || e.key === 'O') {
          if (effectivePreferences.zenMode) return;
          e.preventDefault();
          setIsOverviewOpen((prev) => !prev);
          return;
        }
        if (isOverviewOpen) return;
        if (e.key === 'b' || e.key === 'B') {
          e.preventDefault();
          handleToggleBookmark();
          return;
        }
        if (e.key === 'h' || e.key === 'H') {
          if (effectivePreferences.zenMode) return;
          e.preventDefault();
          handleUseHint();
          return;
        }
        const num = Number(e.key);
        if (num >= 1 && num <= 6) {
          const choice = game.choices[num - 1];
          if (choice && !choice.eliminated) {
            e.preventDefault();
            handleSelectChoice(choice.id);
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    effectivePreferences.zenMode,
    game,
    handleAdvanceMurottal,
    handleReplayMurottalAudio,
    handleSelectChoice,
    handleStartReviewMistakes,
    handleStartSurahByNumber,
    handleToggleBookmark,
    handleToggleMute,
    handleToggleZenMode,
    handleUseHint,
    isOverviewOpen,
    isReviewModeSelected,
    launchTebakMurottalSession,
    level,
    mode,
    murottalScope,
    preferences.interfaceMode,
    progress,
    reflectivePause,
    reviewPracticeMode,
    screen,
  ]);

  const currentBestTime = game
    ? getSurahBestTimeSeconds(progress, game.surah.number, game.mode)
    : null;

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      <MeadowBackdrop />

      {screen === 'title' || !game ? (
        <HomeTitleScreen
          mode={mode}
          isReviewModeSelected={isReviewModeSelected}
          reviewPracticeMode={reviewPracticeMode}
          murottalScope={murottalScope}
          level={level}
          selectedJuz={selectedJuz}
          progress={progress}
          preferences={preferences}
          resolvedTheme={resolvedTheme}
          loadingSurahNumber={loadingSurahNumber}
          loadingReviewMistakes={loadingReviewMistakes}
          errorMessage={errorMessage}
          onChangeMode={(nextMode) => {
            setIsReviewModeSelected(false);
            setMode(nextMode);
          }}
          onSelectReviewMode={() => setIsReviewModeSelected(true)}
          onChangeReviewPracticeMode={setReviewPracticeMode}
          onStartReviewMistakes={(practiceMode) =>
            void handleStartReviewMistakes(practiceMode)
          }
          onChangeMurottalScope={setMurottalScope}
          onStartTebakMurottal={(scope) =>
            launchTebakMurottalSession(
              resolveMurottalScopeForInterface(scope, preferences.interfaceMode),
              resolveLevelForInterface(level, preferences.interfaceMode)
            )
          }
          onChangeLevel={(nextLevel) =>
            setLevel(
              resolveLevelForInterface(nextLevel, preferences.interfaceMode)
            )
          }
          onSelectJuz={(nextJuz) =>
            setSelectedJuz(
              resolveJuzForInterface(nextJuz, preferences.interfaceMode)
            )
          }
          onStartSurah={(num, prefJuz, startAyah) =>
            void handleStartSurahByNumber(num, prefJuz, startAyah)
          }
          onResumeBookmark={(bookmark) => void handleResumeBookmark(bookmark)}
          onClearBookmark={handleClearBookmark}
          onUpdateDailyTarget={handleUpdateDailyTarget}
          onUpdateStudyPlanPrefs={handleUpdateStudyPlanPrefs}
          onImportBackup={handleImportBackup}
          onChangePreferences={handleChangePreferences}
          onChangeInterfaceMode={handleChangeInterfaceMode}
          onToggleTheme={handleToggleTheme}
          onDismissMistake={handleDismissMistake}
          onDismissError={() => setErrorMessage(null)}
        />
      ) : (
        <main
          data-focus-mode={effectivePreferences.focusMode ? 'true' : 'false'}
          data-zen-mode={effectivePreferences.zenMode ? 'true' : 'false'}
          data-reflective-mode={
            effectivePreferences.reflectiveMode ? 'true' : 'false'
          }
          data-reflecting={reflectivePause !== null ? 'true' : 'false'}
          className="flex h-[100dvh] w-full flex-col overflow-hidden"
        >
          <GameHud
            game={game}
            muted={muted}
            preferences={preferences}
            resolvedTheme={resolvedTheme}
            isBookmarked={isCurrentPageBookmarked(
              progress.lastReadBookmark,
              game
            )}
            bookmarkNotice={bookmarkNotice}
            onToggleBookmark={handleToggleBookmark}
            onChangePreferences={handleChangePreferences}
            onToggleTheme={handleToggleTheme}
            onToggleZenMode={handleToggleZenMode}
            onToggleMute={handleToggleMute}
            onPause={() => setScreen('paused')}
            onBackHome={handleBackHome}
          />

          {game.mode === 'tebak-murottal' ? (
            <MurottalQuizBoard
              game={game}
              preferences={effectivePreferences}
              muted={muted}
              clipMode={murottalClipMode}
              playbackRate={murottalPlaybackRate}
              onChangeClipMode={setMurottalClipMode}
              onChangePlaybackRate={setMurottalPlaybackRate}
              onRevealClue={handleRevealMurottalClue}
              onReplayAudio={handleReplayMurottalAudio}
            />
          ) : (
            <MushafBoard
              game={game}
              progress={progress}
              sessionMistakeKeys={sessionMistakeKeys}
              preferences={effectivePreferences}
              isOverviewOpen={isOverviewOpen}
              onToggleOverview={() => setIsOverviewOpen((prev) => !prev)}
              onJumpToAyah={handleJumpToAyahFromOverview}
              onSelectPage={handleSelectPage}
            />
          )}

          {reflectivePause !== null ? (
            <ReflectivePausePanel
              reflection={reflectivePause.reflection}
              remainingMs={reflectivePause.remainingMs}
              isHeld={reflectivePause.isHeld}
              onToggleHold={() =>
                setReflectivePause((prev) =>
                  prev ? { ...prev, isHeld: !prev.isHeld } : prev
                )
              }
              onContinue={() => setReflectivePause(null)}
            />
          ) : (
            <ChoiceTray
              game={game}
              preferences={effectivePreferences}
              onSelectChoice={handleSelectChoice}
              onUseHint={handleUseHint}
              onAdvanceMurottal={handleAdvanceMurottal}
            />
          )}

          {screen === 'paused' && game.status === 'playing' && (
            <PauseModal
              surahName={game.surah.nameLatin}
              isReviewMistakes={game.sessionKind === 'review-mistakes'}
              isMurottalQuiz={game.sessionKind === 'murottal-quiz'}
              onResume={() => setScreen('playing')}
              onRestart={handleRestartCurrent}
              onBackHome={handleBackHome}
            />
          )}

          {game.status !== 'playing' && reflectivePause === null && (
            <OutcomeModal
              game={game}
              elapsedSeconds={elapsedSeconds}
              isNewBestTime={isNewBestTime}
              bestTimeSeconds={currentBestTime}
              isKidsMode={preferences.interfaceMode === 'kids'}
              focusMode={
                effectivePreferences.focusMode || effectivePreferences.zenMode
              }
              remainingMistakeCount={Object.keys(progress.mistakes).length}
              nextPageNumber={nextPageNumber}
              hasNextSurah={
                preferences.interfaceMode === 'kids'
                  ? game.surah.number > 78
                  : game.surah.number < 114
              }
              onPlayAgain={handleRestartCurrent}
              onNextPage={handleNextPage}
              onNextSurah={handleNextSurah}
              onBackHome={handleBackHome}
            />
          )}
        </main>
      )}

      <OfflineIndicator />
    </div>
  );
}
