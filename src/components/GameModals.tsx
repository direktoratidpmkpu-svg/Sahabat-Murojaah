import { ArrowRight, Home, Play, RotateCcw, Trophy } from 'lucide-react';
import {
  calculateStars,
  getAccuracyPercent,
  isWordBasedMode,
  type MushafGameState,
} from '../game/mushafEngine';
import { getSessionVisibility } from '../utils/arabicDisplay';
import { StarIcon } from './HudIcons';

interface PauseModalProps {
  surahName: string;
  isReviewMistakes?: boolean;
  isMurottalQuiz?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onBackHome: () => void;
}

export function PauseModal({
  surahName,
  isReviewMistakes = false,
  isMurottalQuiz = false,
  onResume,
  onRestart,
  onBackHome,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#15281B]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#DFD5B7] bg-[#FDFBF2] p-6 text-center shadow-2xl dark:border-[#2C4535] dark:bg-[#16241C]">
        <h2
          id="pause-modal-title"
          className="font-display text-2xl font-extrabold text-[#1A3321] dark:text-[#ECF3EC]"
        >
          Permainan Dijeda
        </h2>
        <p className="mt-1 text-sm text-[#4F6854] dark:text-[#9CB3A1]">
          {isMurottalQuiz ? (
            <>
              Sedang sesi <strong>{surahName}</strong>
            </>
          ) : isReviewMistakes ? (
            <>
              Sedang sesi <strong>Ulangi Kesalahan</strong>
            </>
          ) : (
            <>
              Sedang murojaah <strong>{surahName}</strong>
            </>
          )}
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#3D7F22] px-4 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_#295915] hover:bg-[#336D1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Lanjutkan</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#CFDDC8] bg-white px-4 py-2.5 text-sm font-bold text-[#224129] hover:bg-[#F3FAF0] dark:border-[#2E4737] dark:bg-[#1B2C22] dark:text-[#DCEADB] dark:hover:bg-[#23372B]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>
              {isMurottalQuiz
                ? 'Sesi Baru (Acak)'
                : isReviewMistakes
                  ? 'Ulangi Sesi'
                  : 'Ulangi Halaman'}
            </span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E2DEC9] bg-transparent px-4 py-2.5 text-sm font-semibold text-[#516856] hover:bg-[#F3EFE0] dark:border-[#293E30] dark:text-[#A3B9A7] dark:hover:bg-[#1D2E23]"
          >
            <Home className="h-4 w-4" />
            <span>
              {isReviewMistakes || isMurottalQuiz
                ? 'Kembali ke Beranda'
                : 'Pilih Surat Lain'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface OutcomeModalProps {
  game: MushafGameState;
  elapsedSeconds: number;
  isNewBestTime?: boolean;
  bestTimeSeconds?: number | null;
  isKidsMode?: boolean;
  focusMode?: boolean;
  remainingMistakeCount?: number;
  nextPageNumber: number | null;
  hasNextSurah: boolean;
  onPlayAgain: () => void;
  onNextPage: () => void;
  onNextSurah: () => void;
  onBackHome: () => void;
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function OutcomeModal({
  game,
  elapsedSeconds,
  isNewBestTime = false,
  bestTimeSeconds = null,
  isKidsMode = false,
  focusMode = false,
  remainingMistakeCount = 0,
  nextPageNumber,
  hasNextSurah,
  onPlayAgain,
  onNextPage,
  onNextSurah,
  onBackHome,
}: OutcomeModalProps) {
  const isVictory = game.status === 'victory';
  const isReviewMistakes = game.sessionKind === 'review-mistakes';
  const isMurottalQuiz = game.sessionKind === 'murottal-quiz';
  const wordBased = isWordBasedMode(game.mode);
  const accuracy = getAccuracyPercent(game.correctCount, game.mistakeCount);
  const stars = isVictory
    ? calculateStars(accuracy, game.hearts, game.maxHearts)
    : 0;
  const sessionVis = getSessionVisibility(focusMode);
  const totalSteps = wordBased ? game.tokens.length : game.ayahs.length;
  const reachedSteps = wordBased
    ? game.currentTokenIndex
    : isMurottalQuiz
      ? game.correctCount
      : game.currentAyahIndex;
  const hasPrimaryAdvance =
    !isReviewMistakes &&
    !isMurottalQuiz &&
    isVictory &&
    (nextPageNumber !== null || hasNextSurah);
  const canRepeatReview = !isReviewMistakes || remainingMistakeCount > 0;

  const headingText = isVictory
    ? isMurottalQuiz
      ? 'Tebak Murottal Tuntas!'
      : isReviewMistakes
        ? 'Sesi Ulang Tuntas!'
        : 'Masyaallah, Selesai!'
    : game.gameOverReason === 'timeout'
      ? 'Waktu Habis'
      : 'Kesempatan Habis';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#15281B]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="outcome-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#DFD5B7] bg-[#FDFBF2] p-6 text-center shadow-2xl dark:border-[#2C4535] dark:bg-[#16241C]">
        {/* Stars row for Victory */}
        {isVictory && sessionVis.showOutcomeAwards ? (
          <div
            data-testid="outcome-stars"
            className="mb-3 flex items-center justify-center gap-2"
            aria-label={`Meraih ${stars} dari 3 bintang`}
          >
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={s === 2 ? '-translate-y-1.5 scale-110' : ''}
              >
                <StarIcon filled={s <= stars} size={36} />
              </div>
            ))}
          </div>
        ) : null}

        <h2
          id="outcome-modal-title"
          className="font-display text-2xl font-extrabold text-[#1A3321] dark:text-[#ECF3EC]"
        >
          {headingText}
        </h2>
        <p className="mt-1 text-sm text-[#4D6652] dark:text-[#9CB3A1]">
          {isMurottalQuiz
            ? isVictory
              ? `Ketepatan hafalan audio pada cakupan ${game.murottalMeta?.scopeLabel ?? 'Juz 30'} (${game.ayahs.length} klip) semakin kuat.`
              : `Anda berhasil menebak ${reachedSteps} dari ${totalSteps} klip audio pada ${game.murottalMeta?.scopeLabel ?? 'Juz 30'}.`
            : isReviewMistakes
              ? isVictory
                ? remainingMistakeCount === 0
                  ? `Seluruh ${game.ayahs.length} ayat rawan telah diulang dan seluruh daftar kesalahan kini telah dikuasai.`
                  : `Seluruh ${game.ayahs.length} ayat kesalahan telah selesai diulang. Tersisa ${remainingMistakeCount} ayat dalam daftar ulang.`
                : `Anda telah mencapai ${reachedSteps} dari ${totalSteps} ${wordBased ? 'kata' : 'ayat'} dalam sesi Ulangi Kesalahan.`
              : isVictory
                ? `Hafalan ${game.surah.nameLatin} (hal. ${game.selectedPage ?? game.surah.startPage}) semakin kuat.`
                : `Anda telah mencapai ${reachedSteps} dari ${totalSteps} ${wordBased ? 'kata' : 'ayat'} pada ${game.surah.nameLatin}.`}
        </p>

        {isVictory &&
          sessionVis.showOutcomeAwards &&
          isNewBestTime &&
          game.mode === 'tantangan-waktu' && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#FEF0C3] px-3 py-1 text-xs font-extrabold text-[#9A4D00] dark:bg-[#3A2B12] dark:text-[#FCD34D]">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Rekor Waktu Tercepat Baru!</span>
            </div>
          )}

        {/* Clean Tabular Stat Tiles (Score hidden in Focus Mode) */}
        <div
          className={`mt-5 grid gap-2.5 ${
            sessionVis.showOutcomeAwards ? 'grid-cols-3' : 'grid-cols-2'
          }`}
        >
          {sessionVis.showOutcomeAwards && (
            <div className="rounded-xl border border-[#E5DEC6] bg-white px-2.5 py-3 dark:border-[#2A4133] dark:bg-[#111D16]">
              <div className="text-[11px] font-semibold text-[#5E7463] dark:text-[#8FA894]">
                Skor
              </div>
              <div className="mt-0.5 font-display text-xl font-extrabold text-[#2D6A1A] tabular-nums dark:text-[#86DA68]">
                {game.score}
              </div>
            </div>
          )}
          <div className="rounded-xl border border-[#E5DEC6] bg-white px-2.5 py-3 dark:border-[#2A4133] dark:bg-[#111D16]">
            <div className="text-[11px] font-semibold text-[#5E7463] dark:text-[#8FA894]">
              Akurasi
            </div>
            <div className="mt-0.5 font-display text-xl font-extrabold text-[#1A3321] tabular-nums dark:text-[#ECF3EC]">
              {accuracy}%
            </div>
          </div>
          <div className="rounded-xl border border-[#E5DEC6] bg-white px-2.5 py-3 dark:border-[#2A4133] dark:bg-[#111D16]">
            <div className="text-[11px] font-semibold text-[#5E7463] dark:text-[#8FA894]">
              Waktu
            </div>
            <div className="mt-0.5 font-display text-xl font-extrabold text-[#1A3321] tabular-nums dark:text-[#ECF3EC]">
              {formatDuration(elapsedSeconds)}
            </div>
          </div>
        </div>

        {sessionVis.showOutcomeAwards &&
          bestTimeSeconds !== null &&
          game.mode === 'tantangan-waktu' && (
            <p className="mt-2 text-xs font-semibold text-[#566D5B] tabular-nums dark:text-[#96AE9A]">
              Rekor terbaik surat ini: {formatDuration(bestTimeSeconds)}
            </p>
          )}

        <div className="mt-6 flex flex-col gap-2.5">
          {!isReviewMistakes && !isMurottalQuiz && isVictory && nextPageNumber !== null ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextPage}
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#3D7F22] px-4 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_#295915] hover:bg-[#336D1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915]"
            >
              <span>Halaman Berikutnya (Hal. {nextPageNumber})</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : !isReviewMistakes && !isMurottalQuiz && isVictory && hasNextSurah ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextSurah}
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#3D7F22] px-4 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_#295915] hover:bg-[#336D1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915]"
            >
              <span>Surat Berikutnya</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : null}

          {canRepeatReview && (
            <button
              type="button"
              data-start={!hasPrimaryAdvance ? 'true' : undefined}
              onClick={onPlayAgain}
              className={`flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915] ${
                hasPrimaryAdvance
                  ? 'border border-[#CFDDC8] bg-white text-[#224129] hover:bg-[#F3FAF0] dark:border-[#2E4737] dark:bg-[#1B2C22] dark:text-[#DCEADB] dark:hover:bg-[#23372B]'
                  : 'bg-[#3D7F22] text-white shadow-[0_3px_0_#295915] hover:bg-[#336D1B]'
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              <span>
                {isMurottalQuiz
                  ? isVictory
                    ? 'Sesi Baru (Acak)'
                    : 'Coba Lagi'
                  : isReviewMistakes
                    ? isVictory
                      ? 'Ulangi Sesi Kesalahan'
                      : 'Coba Lagi'
                    : isVictory
                      ? 'Main Lagi'
                      : 'Coba Lagi'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onBackHome}
            className={`flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915] ${
              !canRepeatReview
                ? 'bg-[#3D7F22] font-bold text-white shadow-[0_3px_0_#295915] hover:bg-[#336D1B]'
                : 'border border-[#E2DEC9] bg-transparent text-[#516856] hover:bg-[#F3EFE0] dark:border-[#293E30] dark:text-[#A3B9A7] dark:hover:bg-[#1D2E23]'
            }`}
          >
            <Home className="h-4 w-4" />
            <span>
              {isReviewMistakes || isMurottalQuiz
                ? 'Kembali ke Beranda'
                : isKidsMode
                  ? 'Kembali ke Juz 30'
                  : 'Kembali ke 30 Juz'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
