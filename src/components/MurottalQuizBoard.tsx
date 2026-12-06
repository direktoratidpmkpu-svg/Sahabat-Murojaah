import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Headphones,
  Loader2,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { toArabicDigits, type MushafGameState } from '../game/mushafEngine';
import {
  extractVerseOpeningClue,
  MUROTTAL_SHORT_CLIP_SECONDS,
} from '../game/tebakMurottal';
import {
  formatArabicForDisplay,
  getArabicFontScale,
  getMushafStyleConfig,
  getSessionVisibility,
  type DisplayPreferences,
} from '../utils/arabicDisplay';
import {
  makeAyahAudioKey,
  MUROTTAL_RECITER_NAME,
  murottalPlayer,
  type MurottalStateSnapshot,
} from '../utils/murottalAudio';
import { AyahRosette } from './HudIcons';

interface MurottalQuizBoardProps {
  game: MushafGameState;
  preferences: DisplayPreferences;
  muted: boolean;
  clipMode: 'short' | 'full';
  playbackRate: 0.85 | 1;
  onChangeClipMode: (mode: 'short' | 'full') => void;
  onChangePlaybackRate: (rate: 0.85 | 1) => void;
  onRevealClue: () => void;
  onReplayAudio: (forceFull?: boolean) => void;
}

const WAVEFORM_WEIGHTS = [
  0.28, 0.48, 0.72, 0.42, 0.88, 0.64, 0.96, 0.54, 0.82, 1.0,
  0.76, 0.52, 0.92, 0.66, 0.84, 0.46, 0.7, 0.44, 0.3,
];

function formatSecondsCompact(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MurottalQuizBoard({
  game,
  preferences,
  muted,
  clipMode,
  playbackRate,
  onChangeClipMode,
  onChangePlaybackRate,
  onRevealClue,
  onReplayAudio,
}: MurottalQuizBoardProps) {
  const [audioSnap, setAudioSnap] = useState<MurottalStateSnapshot>(() =>
    murottalPlayer.getSnapshot()
  );

  useEffect(() => {
    return murottalPlayer.subscribe(setAudioSnap);
  }, []);

  const currentAyah =
    game.ayahs[Math.min(game.currentAyahIndex, Math.max(0, game.ayahs.length - 1))];
  const surahNumber = currentAyah?.sourceSurahNumber ?? game.surah.number;
  const surahNameLatin =
    currentAyah?.sourceSurahNameLatin ?? game.surah.nameLatin;
  const surahNameArabic =
    currentAyah?.sourceSurahNameArabic ?? game.surah.nameArabic;
  const ayahNumber = currentAyah?.numberInSurah ?? 1;

  const activeAudioKey = makeAyahAudioKey(surahNumber, ayahNumber);
  const isThisAudio = audioSnap.activeKey === activeAudioKey;
  const isPlaying = isThisAudio && audioSnap.status === 'playing';
  const isLoading = isThisAudio && audioSnap.status === 'loading';
  const isError = isThisAudio && audioSnap.status === 'error';

  const awaitingNext = Boolean(game.murottalMeta?.awaitingNext);
  const clueRevealed = Boolean(game.murottalMeta?.clueRevealed);
  const scopeLabel = game.murottalMeta?.scopeLabel ?? 'Juz 30';
  const questionDisplayNum = Math.min(game.currentAyahIndex + 1, game.ayahs.length);

  const mushafStyleConfig = getMushafStyleConfig(preferences.mushafStyle);
  const scale = getArabicFontScale(
    preferences.arabicFontSize,
    preferences.mushafStyle
  );
  const sessionVis = getSessionVisibility(
    preferences.focusMode,
    preferences.zenMode
  );

  const effectiveDuration =
    audioSnap.duration > 0
      ? audioSnap.duration
      : clipMode === 'short'
        ? MUROTTAL_SHORT_CLIP_SECONDS
        : 0;
  const progressRatio =
    isPlaying && effectiveDuration > 0
      ? Math.min(1, Math.max(0.04, audioSnap.currentTime / effectiveDuration))
      : 0;

  const openingClueText = currentAyah
    ? extractVerseOpeningClue(currentAyah.text, 2)
    : '';

  const handleTogglePlay = () => {
    if (isPlaying || isLoading) {
      murottalPlayer.stop();
      return;
    }
    onReplayAudio(awaitingNext);
  };

  return (
    <section
      aria-label="Tebak Murottal"
      data-testid="murottal-quiz-board"
      className={`mx-auto flex min-h-0 w-full flex-1 flex-col px-3 py-1 sm:px-4 sm:py-1.5 ${
        sessionVis.isZenMode ? 'max-w-4xl' : 'max-w-3xl'
      }`}
    >
      {/* Top Utility Bar: Scope Progress + Clip Duration & Speed Controls */}
      {sessionVis.showMushafUtilityBar && (
      <div
        data-testid="murottal-utility-bar"
        className="mb-1.5 flex shrink-0 flex-wrap items-center justify-between gap-2"
      >
        <div className="min-w-0 truncate text-xs font-semibold text-[#3C5640] tabular-nums dark:text-[#A9C0AD]">
          <span className="font-bold text-[#1D3523] dark:text-[#ECF3EC]">
            Tebak Murottal
          </span>
          <span className="mx-1.5 opacity-60" aria-hidden="true">
            ·
          </span>
          <span>{scopeLabel}</span>
          <span className="mx-1.5 opacity-60" aria-hidden="true">
            ·
          </span>
          <span>
            Soal {questionDisplayNum}/{game.ayahs.length}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Clip length segmented control */}
          <div
            role="group"
            aria-label="Durasi klip audio"
            className="inline-flex rounded-lg border border-[#C9DEC9] bg-white/95 p-0.5 dark:border-[#2C4535] dark:bg-[#19281F]"
          >
            <button
              type="button"
              data-testid="murottal-clip-short"
              aria-pressed={clipMode === 'short'}
              onClick={() => onChangeClipMode('short')}
              className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                clipMode === 'short'
                  ? 'bg-[#3D7F22] text-white dark:bg-[#4E9626]'
                  : 'text-[#48634E] hover:text-[#1A3321] dark:text-[#9AB29E] dark:hover:text-white'
              }`}
            >
              Klip {MUROTTAL_SHORT_CLIP_SECONDS} dtk
            </button>
            <button
              type="button"
              data-testid="murottal-clip-full"
              aria-pressed={clipMode === 'full'}
              onClick={() => onChangeClipMode('full')}
              className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                clipMode === 'full'
                  ? 'bg-[#3D7F22] text-white dark:bg-[#4E9626]'
                  : 'text-[#48634E] hover:text-[#1A3321] dark:text-[#9AB29E] dark:hover:text-white'
              }`}
            >
              Ayat Penuh
            </button>
          </div>

          {/* Playback speed toggle */}
          <button
            type="button"
            data-testid="murottal-speed-toggle"
            onClick={() => onChangePlaybackRate(playbackRate === 1 ? 0.85 : 1)}
            aria-label={`Kecepatan bacaan ${playbackRate === 1 ? 'normal 1x' : 'pelan 0.85x'}, klik untuk ubah`}
            className="inline-flex h-[30px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#C9DEC9] bg-white/95 px-2 text-[11px] font-bold whitespace-nowrap text-[#27472C] tabular-nums transition-colors hover:bg-[#F2FAF0] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#D9EAD8] dark:hover:bg-[#22362A]"
          >
            {playbackRate === 1 ? '1.0x' : '0.85x'}
          </button>
        </div>
      </div>
      )}

      {/* Main Warm Parchment / Night Mushaf Sheet */}
      <div
        data-testid="murottal-sheet"
        data-phase={awaitingNext ? 'revealed' : 'listening'}
        className={`relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border shadow-[0_14px_34px_rgba(32,68,38,0.12)] transition-colors dark:shadow-[0_14px_34px_rgba(0,0,0,0.4)] ${mushafStyleConfig.sheetFrameClass}`}
      >
        <div className="flex min-h-0 flex-1 flex-col p-2.5 sm:p-5">
          {/* Header Ribbon matching MushafBoard */}
          <div
            className={`relative mb-2 flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-white shadow-xs transition-colors sm:mb-3 sm:px-4 sm:py-3 ${mushafStyleConfig.surahBannerClass} ${
              sessionVis.showSurahMetaBadges ? 'justify-between' : 'justify-center'
            }`}
          >
            {sessionVis.showSurahMetaBadges && (
              <span className="text-[11px] font-semibold whitespace-nowrap text-white/90 tabular-nums sm:text-xs">
                Soal {questionDisplayNum} / {game.ayahs.length}
              </span>
            )}
            <h1
              className={`py-0.5 text-[20px] leading-[1.4] font-normal tracking-normal text-white sm:text-[26px] sm:leading-[1.45] ${mushafStyleConfig.fontClass}`}
              dir="rtl"
            >
              {awaitingNext && surahNameArabic
                ? formatArabicForDisplay(
                    surahNameArabic,
                    'full',
                    preferences.mushafStyle
                  )
                : 'تَخْمِينُ الْمُرَتَّلِ'}
            </h1>
            {sessionVis.showSurahMetaBadges && (
              <span className="text-[11px] font-semibold whitespace-nowrap text-white/90 tabular-nums sm:text-xs">
                {awaitingNext && currentAyah
                  ? `Juz ${currentAyah.juz} · Hal. ${currentAyah.page}`
                  : `Level ${game.level}`}
              </span>
            )}
          </div>

          {/* Center Auditory Listening OR Post-Answer Verse Reveal Body */}
          <div
            className={`flex min-h-0 flex-1 flex-col items-center overflow-y-auto rounded-xl px-3.5 py-3 transition-colors sm:px-7 sm:py-5 ${mushafStyleConfig.bodyBorderClass} bg-[#FCF9EE]/85 dark:bg-[#111E17]/85`}
          >
            {awaitingNext && currentAyah ? (
              /* Post-Answer Revealed Verse Card */
              <div
                data-testid="murottal-revealed-verse"
                className="my-auto flex w-full max-w-2xl flex-col items-center text-center"
              >
                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-bold text-[#2D6A1A] dark:text-[#86DA68]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      QS. {surahNameLatin} [{surahNumber}]: {ayahNumber}
                    </span>
                  </span>
                  <span className="opacity-60" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-semibold text-[#546B5A] tabular-nums dark:text-[#96AE9A]">
                    Juz {currentAyah.juz} · Hal. {currentAyah.page}
                  </span>
                </div>

                <p
                  dir="rtl"
                  data-testid="murottal-revealed-arabic"
                  className={`mt-2.5 w-full text-center text-[#1A281E] sm:mt-3 dark:text-[#F3EFE2] ${mushafStyleConfig.fontClass} ${scale.mushafText}`}
                >
                  {formatArabicForDisplay(
                    currentAyah.text,
                    preferences.harakatMode,
                    preferences.mushafStyle
                  )}
                  <AyahRosette number={ayahNumber} completed active={false} />
                </p>

                {currentAyah.translationId && (
                  <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-[#455F4A] sm:mt-3 sm:text-sm dark:text-[#A9C0AD]">
                    "{currentAyah.translationId}"
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 sm:mt-4">
                  <button
                    type="button"
                    data-testid="murottal-replay-revealed-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleTogglePlay();
                    }}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-[#C9DEC6] bg-white px-4 py-2 text-xs font-bold whitespace-nowrap text-[#2D6A1A] transition-colors hover:border-[#4E9626] hover:bg-[#EFF8EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] sm:min-h-[40px] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#9BE382] dark:hover:bg-[#22372A]"
                  >
                    {isPlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>Hentikan Audio</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        <span>Dengar Ayat Penuh</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              /* Active Auditory Listening Console */
              <div className="my-auto flex w-full max-w-lg flex-col items-center text-center">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#546B5A] sm:text-xs dark:text-[#96AE9A]">
                  <Headphones className="h-3.5 w-3.5 text-[#3D7F22] dark:text-[#86DA68]" aria-hidden="true" />
                  <span>{MUROTTAL_RECITER_NAME}</span>
                  {audioSnap.fromCache && isPlaying && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#2D6A1A] dark:text-[#86DA68]">
                        Offline
                      </span>
                    </>
                  )}
                </div>

                {/* Primary Play / Stop Button + Acoustic Waveform */}
                <div className="mt-2.5 flex flex-col items-center gap-2.5 sm:mt-5 sm:gap-3.5">
                  <button
                    type="button"
                    data-testid="murottal-quiz-play-btn"
                    data-audio-status={isThisAudio ? audioSnap.status : 'idle'}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleTogglePlay();
                    }}
                    aria-label={
                      isPlaying
                        ? 'Hentikan klip murottal'
                        : 'Putar klip murottal ayat ini'
                    }
                    className={`flex h-13 w-13 cursor-pointer items-center justify-center rounded-2xl transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915] sm:h-[72px] sm:w-[72px] ${
                      isPlaying
                        ? 'bg-[#C67B0C] text-white shadow-[0_4px_0_#925806] hover:bg-[#B26D09] active:translate-y-0.5 active:shadow-none dark:bg-[#D99116] dark:shadow-[0_4px_0_#8B5A09]'
                        : 'bg-[#3D7F22] text-white shadow-[0_4px_0_#295915] hover:bg-[#336D1B] active:translate-y-0.5 active:shadow-none dark:bg-[#4E9626] dark:shadow-[0_4px_0_#285515]'
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="h-6 w-6 animate-spin sm:h-7 sm:w-7" aria-hidden="true" />
                    ) : isPlaying ? (
                      <Square className="h-5 w-5 fill-current sm:h-6 sm:w-6" aria-hidden="true" />
                    ) : (
                      <Play className="ml-0.5 h-6 w-6 fill-current sm:h-7 sm:w-7" aria-hidden="true" />
                    )}
                  </button>

                  {/* 19-Bar Acoustic Waveform */}
                  <div
                    data-testid="murottal-waveform"
                    aria-hidden="true"
                    className="flex h-7 items-center justify-center gap-1 sm:h-12 sm:gap-1.5"
                  >
                    {WAVEFORM_WEIGHTS.map((weight, idx) => {
                      const heightPct = Math.round(weight * 100);
                      return (
                        <span
                          key={idx}
                          className={`w-1.5 rounded-full transition-colors duration-200 sm:w-2 ${
                            isPlaying
                              ? 'bg-[#3D7F22] motion-safe:animate-pulse dark:bg-[#7AD458]'
                              : isError
                                ? 'bg-[#D9A7A7] dark:bg-[#5E3535]'
                                : 'bg-[#CDDDC7] dark:bg-[#2C4535]'
                          }`}
                          style={{
                            height: `${Math.max(22, heightPct)}%`,
                            animationDelay: isPlaying ? `${(idx % 5) * 90}ms` : undefined,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Progress Track & Tabular Timing */}
                <div className="mt-2.5 w-full max-w-xs sm:mt-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DFECD8] dark:bg-[#213428]">
                    <div
                      className="h-full origin-left rounded-full bg-[#3D7F22] transition-transform duration-150 dark:bg-[#7AD458]"
                      style={{
                        transform: `scaleX(${progressRatio})`,
                      }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] font-semibold text-[#546B5A] tabular-nums sm:mt-1.5 dark:text-[#96AE9A]">
                    <span>
                      {isLoading
                        ? 'Memuat audio...'
                        : isPlaying
                          ? formatSecondsCompact(audioSnap.currentTime)
                          : muted
                            ? 'Audio dibisukan (M)'
                            : 'Tekan Putar / Spasi'}
                    </span>
                    <span>
                      {effectiveDuration > 0
                        ? formatSecondsCompact(effectiveDuration)
                        : clipMode === 'short'
                          ? `Maks. ${MUROTTAL_SHORT_CLIP_SECONDS} dtk`
                          : 'Penuh'}
                    </span>
                  </div>
                </div>

                {/* Audio Error Notice (Graceful Fallback) */}
                {isError && audioSnap.errorMessage && (
                  <div
                    role="status"
                    data-testid="murottal-audio-error"
                    className="mt-2.5 rounded-xl border border-[#EBC7C5] bg-[#FFF5F5] px-3 py-2 text-xs font-medium text-[#991B1B] sm:mt-3 dark:border-[#5C2B2B] dark:bg-[#2B1515] dark:text-[#FCA5A5]"
                  >
                    {audioSnap.errorMessage} Anda tetap dapat menggunakan{' '}
                    <strong>Intip 2 Kata Awal</strong> di bawah.
                  </div>
                )}

                {/* Opening Words Clue / Spoiler-Protected Cue */}
                <div className="mt-2.5 w-full border-t border-dashed border-[#DFD6BC] pt-2.5 sm:mt-4 sm:pt-3.5 dark:border-[#273C2F]">
                  {clueRevealed && openingClueText ? (
                    <div
                      data-testid="murottal-clue-text"
                      className="flex flex-col items-center"
                    >
                      <span className="text-[11px] font-semibold text-[#607665] dark:text-[#8FA894]">
                        Petunjuk awal ayat
                      </span>
                      <p
                        dir="rtl"
                        className={`mt-1 text-center text-[#1A281E] dark:text-[#F3EFE2] ${mushafStyleConfig.fontClass} ${scale.basmalahText}`}
                      >
                        {formatArabicForDisplay(
                          openingClueText,
                          preferences.harakatMode,
                          preferences.mushafStyle
                        )}
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        data-testid="murottal-replay-btn"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onReplayAudio(false);
                        }}
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#C9DEC6] bg-white px-2.5 py-1 text-xs font-bold whitespace-nowrap text-[#27472C] transition-colors hover:bg-[#F2FAF0] sm:min-h-[36px] sm:px-3 sm:py-1.5 dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#D9EAD8] dark:hover:bg-[#22362A]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Putar Ulang (R)</span>
                      </button>

                      {sessionVis.showHintButton && (
                        <button
                          type="button"
                          data-testid="murottal-clue-btn"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onRevealClue();
                          }}
                          className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DFD5B7] bg-[#FAF6E8] px-2.5 py-1 text-xs font-bold whitespace-nowrap text-[#6B531B] transition-colors hover:bg-[#F3ECD2] sm:min-h-[36px] sm:px-3 sm:py-1.5 dark:border-[#3E3520] dark:bg-[#1E1C14] dark:text-[#E8C56E] dark:hover:bg-[#29251A]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Intip 2 Kata Awal</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Footer Bar matching MushafBoard */}
          <div
            className={`mt-2.5 flex items-center gap-2 text-xs font-medium text-[#7A7157] dark:text-[#96AE9A] ${
              sessionVis.showSurahMetaBadges ? 'justify-between' : 'justify-center'
            }`}
          >
            {sessionVis.showSurahMetaBadges && (
              <span className="min-w-0 truncate">
                Mode Tebak Murottal · L{game.level} · {scopeLabel}
              </span>
            )}
            <span
              className={`shrink-0 text-base text-[#5C533D] dark:text-[#D5CEB8] ${mushafStyleConfig.fontClass}`}
              dir="rtl"
            >
              {toArabicDigits(questionDisplayNum)} /{' '}
              {toArabicDigits(game.ayahs.length)}
            </span>
            {sessionVis.showSurahMetaBadges && (
              <span className="shrink-0 whitespace-nowrap tabular-nums">
                {clipMode === 'short'
                  ? `Klip ${MUROTTAL_SHORT_CLIP_SECONDS} dtk`
                  : 'Ayat Penuh'}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
