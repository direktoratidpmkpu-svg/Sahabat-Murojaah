import { ArrowRight, Check, Lightbulb } from 'lucide-react';
import {
  isWordBasedMode,
  type MushafGameState,
} from '../game/mushafEngine';
import {
  formatArabicForDisplay,
  getArabicFontScale,
  getMushafStyleConfig,
  getSessionVisibility,
  type DisplayPreferences,
} from '../utils/arabicDisplay';
import { MurottalButton } from './MurottalButton';

interface ChoiceTrayProps {
  game: MushafGameState;
  preferences: DisplayPreferences;
  onSelectChoice: (choiceId: string) => void;
  onUseHint: () => void;
  onAdvanceMurottal?: () => void;
}

export function ChoiceTray({
  game,
  preferences,
  onSelectChoice,
  onUseHint,
  onAdvanceMurottal,
}: ChoiceTrayProps) {
  const currentAyah = game.ayahs[game.currentAyahIndex];
  const isReviewMistakes = game.sessionKind === 'review-mistakes';
  const isMurottalMode = game.mode === 'tebak-murottal';
  const isMurottalRevealed =
    isMurottalMode && Boolean(game.murottalMeta?.awaitingNext);
  const isLastMurottalQuestion =
    isMurottalMode && game.currentAyahIndex + 1 >= game.ayahs.length;

  const activeSurahNumber = currentAyah?.sourceSurahNumber ?? game.surah.number;
  const activeSurahLabel =
    currentAyah?.sourceSurahNameLatin ?? game.surah.nameLatin;
  const isWrongLast = game.lastFeedback?.type === 'wrong';
  const wordBased = isWordBasedMode(game.mode);
  const mushafStyleConfig = getMushafStyleConfig(preferences.mushafStyle);
  const scale = getArabicFontScale(
    preferences.arabicFontSize,
    preferences.mushafStyle
  );
  const sessionVis = getSessionVisibility(
    preferences.focusMode,
    preferences.zenMode
  );
  const showFeedback =
    game.lastFeedback !== null &&
    (sessionVis.showGamifiedFeedback || game.lastFeedback.type === 'wrong');

  return (
    <section
      aria-label="Pilihan Jawaban"
      className={`mx-auto w-full shrink-0 px-3 pt-1.5 pb-3 sm:px-4 sm:pt-2 sm:pb-4 ${
        sessionVis.isZenMode ? 'max-w-4xl' : 'max-w-3xl'
      }`}
    >
      <div
        className={`rounded-2xl border bg-white/95 shadow-[0_8px_24px_rgba(32,68,38,0.09)] dark:bg-[#16241C]/95 dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)] ${
          sessionVis.isZenMode
            ? 'border-[#D7E4D3]/85 p-2.5 sm:p-3.5 dark:border-[#24392C]'
            : 'border-[#C9DEC6] p-3 sm:p-4 dark:border-[#2A4133]'
        }`}
      >
        {/* Top prompt strip + Murottal + Hint button (hidden in Zen Mode for deep immersion) */}
        {sessionVis.showChoiceHeaderStrip ? (
          <div data-testid="choice-header-strip" className="mb-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <span className="text-xs font-bold text-[#1D3523] sm:text-sm dark:text-[#ECF3EC]">
                    {game.status === 'victory'
                      ? isMurottalMode
                        ? 'Tebak Murottal selesai!'
                        : isReviewMistakes
                          ? 'Sesi ulang selesai!'
                          : 'Halaman selesai!'
                      : game.status === 'gameover'
                        ? game.gameOverReason === 'timeout'
                          ? 'Waktu habis!'
                          : 'Permainan berakhir'
                        : isMurottalMode
                          ? isMurottalRevealed
                            ? 'Jawaban benar! Lanjutkan ke klip berikutnya'
                            : 'Pilih Surat & Nomor Ayat'
                          : wordBased
                            ? isReviewMistakes && currentAyah
                              ? `QS. ${activeSurahLabel}: ${currentAyah.numberInSurah}`
                              : 'Pilih kata berikutnya'
                            : isReviewMistakes && currentAyah
                              ? `Arti QS. ${activeSurahLabel}: ${currentAyah.numberInSurah}`
                              : `Pilih arti Ayat ${currentAyah?.numberInSurah ?? 1}`}
                  </span>
                  {showFeedback && game.lastFeedback && (
                    <span
                      role="status"
                      aria-live="polite"
                      className={`text-xs font-semibold ${
                        game.lastFeedback.type === 'wrong'
                          ? 'text-[#C62828] dark:text-[#FCA5A5]'
                          : game.lastFeedback.type === 'hint'
                            ? 'text-[#B26A00] dark:text-[#FCD34D]'
                            : 'text-[#2D6A1A] dark:text-[#86DA68]'
                      }`}
                    >
                      ·{' '}
                      {!sessionVis.showGamifiedFeedback &&
                      game.lastFeedback.type === 'wrong'
                        ? 'Belum tepat, silakan ulangi'
                        : game.lastFeedback.message}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {currentAyah && !isMurottalMode && (
                  <MurottalButton
                    surahNumber={activeSurahNumber}
                    ayahNumber={currentAyah.numberInSurah}
                    label={`Ayat ${currentAyah.numberInSurah}`}
                    compact
                    testId="game-murottal-btn"
                  />
                )}

                {!isMurottalRevealed && sessionVis.showHintButton && (
                  <button
                    type="button"
                    data-testid="hint-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUseHint();
                    }}
                    disabled={game.hintsRemaining <= 0 || game.status !== 'playing'}
                    aria-label={`Gunakan bantuan, tersisa ${game.hintsRemaining}`}
                    className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#EBC97A] bg-[#FFF8E1] px-2 py-1 text-xs font-bold whitespace-nowrap text-[#8A5600] transition-colors hover:bg-[#FFEFBA] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9820B] sm:gap-1.5 sm:px-2.5 dark:border-[#5C4519] dark:bg-[#2E2311] dark:text-[#FCD34D] dark:hover:bg-[#3A2C15]"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-[#D9820B] dark:text-[#F5B74B]" />
                    <span>Bantuan</span>
                    <span className="tabular-nums">({game.hintsRemaining})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Level 1 gentle translation cue spanning full card width for comfortable reading on phones */}
            {wordBased && game.level === 1 && currentAyah?.translationId && (
              <p
                data-testid="ayah-translation-cue"
                className="line-clamp-2 text-[11px] leading-snug text-[#546B5A] sm:text-xs dark:text-[#96AE9A]"
              >
                Arti ayat {currentAyah.numberInSurah}:{' '}
                <span className="italic">"{currentAyah.translationId}"</span>
              </p>
            )}
          </div>
        ) : (
          isWrongLast && (
            <div
              role="status"
              aria-live="polite"
              className="mb-2 text-center text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]"
            >
              Belum tepat, silakan perhatikan kembali.
            </div>
          )
        )}

        {/* Choice Buttons */}
        {isMurottalMode ? (
          isMurottalRevealed && onAdvanceMurottal ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs font-medium text-[#45614B] dark:text-[#9AB29E]">
                Tekan <strong className="text-[#1D3523] dark:text-[#ECF3EC]">Enter</strong> untuk lanjut ke soal berikutnya.
              </div>
              <button
                type="button"
                data-testid="murottal-next-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onAdvanceMurottal();
                }}
                className="flex min-h-[46px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#3D7F22] px-5 py-2.5 text-sm font-bold whitespace-nowrap text-white shadow-[0_3px_0_#295915] transition-all duration-150 hover:bg-[#336D1B] active:translate-y-0.5 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#295915] sm:w-auto"
              >
                <span>
                  {isLastMurottalQuestion
                    ? 'Lihat Hasil Sesi'
                    : 'Soal Berikutnya'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div
              className={`grid gap-1.5 sm:gap-2.5 ${
                game.choices.length <= 4
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {game.choices.map((choice, idx) => {
                const justFailed =
                  isWrongLast && game.lastFeedback?.choiceId === choice.id;
                const isRevealedCorrect = isMurottalRevealed && choice.isCorrect;
                const subParts = choice.subText
                  ? choice.subText.split(' · ')
                  : [];
                const arabicSurahPart =
                  subParts.length >= 2 ? subParts[0] : '';
                const latinMetaPart =
                  subParts.length >= 2
                    ? subParts.slice(1).join(' · ')
                    : choice.subText ?? '';

                return (
                  <button
                    key={choice.id}
                    type="button"
                    data-testid={`murottal-choice-${idx}`}
                    disabled={
                      choice.eliminated ||
                      isMurottalRevealed ||
                      game.status !== 'playing'
                    }
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectChoice(choice.id);
                    }}
                    data-correct={choice.isCorrect ? 'true' : 'false'}
                    className={`relative flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 px-3 py-1.5 text-left transition-all duration-150 sm:min-h-[58px] sm:gap-2.5 sm:px-3.5 sm:py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] ${
                      isRevealedCorrect
                        ? 'border-[#3D7F22] bg-[#EFF8EA] text-[#1D4B12] dark:border-[#6CC24A] dark:bg-[#1B3321] dark:text-[#9BE382]'
                        : choice.eliminated
                          ? 'cursor-not-allowed border-[#E4E7E1] bg-[#F5F7F4] text-[#9EA89F] line-through opacity-55 dark:border-[#243429] dark:bg-[#101A14] dark:text-[#5B6E60]'
                          : 'cursor-pointer border-[#D7E4D5] bg-[#FCFDFB] text-[#1D3122] shadow-[0_3px_0_#D7E4D5] hover:-translate-y-0.5 hover:border-[#529B29] hover:bg-[#F3FAF0] hover:shadow-[0_4px_0_#92C872] active:translate-y-0.5 active:shadow-none dark:border-[#344E3D] dark:bg-[#1B2C22] dark:text-[#E7F0E8] dark:shadow-[0_3px_0_#0D1610] dark:hover:border-[#6CC24A] dark:hover:bg-[#23392C]'
                    } ${justFailed ? 'animate-shake-wrong border-[#E53935] bg-[#FFEBEE] dark:border-[#EF5350] dark:bg-[#3A1919]' : ''}`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {(sessionVis.showChoiceHotkeys || isRevealedCorrect) && (
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EAF3E7] text-xs font-bold text-[#2D6A1A] tabular-nums dark:bg-[#233D29] dark:text-[#9BE382]">
                          {isRevealedCorrect ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            idx + 1
                          )}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="truncate font-display text-sm font-bold tabular-nums">
                          {choice.text}
                        </div>
                        {latinMetaPart && (
                          <div className="truncate text-[11px] font-medium text-[#5A725E] tabular-nums dark:text-[#94AD98]">
                            {latinMetaPart}
                          </div>
                        )}
                      </div>
                    </div>
                    {arabicSurahPart && (
                      <span
                        dir="rtl"
                        className={`shrink-0 text-base leading-none text-[#2B5825] sm:text-lg dark:text-[#98D985] ${mushafStyleConfig.fontClass}`}
                      >
                        {formatArabicForDisplay(
                          arabicSurahPart,
                          'full',
                          preferences.mushafStyle
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )
        ) : wordBased ? (
          <div
            dir="rtl"
            className={`grid gap-2 sm:gap-2.5 ${
              game.choices.length <= 4
                ? 'grid-cols-2 sm:grid-cols-4'
                : 'grid-cols-2 sm:grid-cols-3'
            }`}
          >
            {game.choices.map((choice, idx) => {
              const justFailed =
                isWrongLast && game.lastFeedback?.choiceId === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={choice.eliminated || game.status !== 'playing'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectChoice(choice.id);
                  }}
                  data-correct={choice.isCorrect ? 'true' : 'false'}
                  className={`group relative flex min-h-[54px] items-center justify-center rounded-xl border-2 px-3 py-2 leading-[1.8] transition-all duration-150 sm:min-h-[60px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] ${mushafStyleConfig.fontClass} ${scale.choiceText} ${
                    choice.eliminated
                      ? 'cursor-not-allowed border-[#EAE4D7] bg-[#F6F3EC] text-[#B8B0A0] line-through opacity-50 dark:border-[#243429] dark:bg-[#101A14] dark:text-[#5B6E60]'
                      : 'cursor-pointer border-[#E8C5B8] bg-[#FFFDF9] text-[#1A281E] shadow-[0_3px_0_#E8C5B8] hover:-translate-y-0.5 hover:border-[#529B29] hover:bg-[#F5FBF1] hover:shadow-[0_4px_0_#92C872] active:translate-y-0.5 active:shadow-none dark:border-[#344E3D] dark:bg-[#1B2C22] dark:text-[#F3EFE2] dark:shadow-[0_3px_0_#0D1610] dark:hover:border-[#6CC24A] dark:hover:bg-[#23392C]'
                  } ${justFailed ? 'animate-shake-wrong border-[#E53935] bg-[#FFEBEE] dark:border-[#EF5350] dark:bg-[#3A1919]' : ''}`}
                >
                  {sessionVis.showChoiceHotkeys && (
                    <span
                      dir="ltr"
                      aria-hidden="true"
                      className="absolute top-1 left-2 hidden font-sans text-[11px] font-semibold text-[#8A948B] tabular-nums sm:inline [@media(pointer:coarse)]:hidden dark:text-[#7D9583]"
                    >
                      {idx + 1}
                    </span>
                  )}
                  <span>
                    {formatArabicForDisplay(
                      choice.text,
                      preferences.harakatMode,
                      preferences.mushafStyle
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2.5">
            {game.choices.map((choice, idx) => {
              const justFailed =
                isWrongLast && game.lastFeedback?.choiceId === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={choice.eliminated || game.status !== 'playing'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectChoice(choice.id);
                  }}
                  data-correct={choice.isCorrect ? 'true' : 'false'}
                  className={`relative flex min-h-[50px] items-start gap-2.5 rounded-xl border-2 px-3 py-2 text-left text-xs leading-snug font-medium transition-all duration-150 sm:min-h-[56px] sm:px-3.5 sm:py-2.5 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] ${
                    choice.eliminated
                      ? 'cursor-not-allowed border-[#E4E7E1] bg-[#F5F7F4] text-[#9EA89F] line-through opacity-55 dark:border-[#243429] dark:bg-[#101A14] dark:text-[#5B6E60]'
                      : 'cursor-pointer border-[#D7E4D5] bg-[#FCFDFB] text-[#1D3122] shadow-[0_3px_0_#D7E4D5] hover:-translate-y-0.5 hover:border-[#529B29] hover:bg-[#F3FAF0] hover:shadow-[0_4px_0_#92C872] active:translate-y-0.5 active:shadow-none dark:border-[#344E3D] dark:bg-[#1B2C22] dark:text-[#E7F0E8] dark:shadow-[0_3px_0_#0D1610] dark:hover:border-[#6CC24A] dark:hover:bg-[#23392C]'
                  } ${justFailed ? 'animate-shake-wrong border-[#E53935] bg-[#FFEBEE] dark:border-[#EF5350] dark:bg-[#3A1919]' : ''}`}
                >
                  {sessionVis.showChoiceHotkeys && (
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#EAF3E7] text-xs font-bold text-[#2D6A1A] tabular-nums dark:bg-[#233D29] dark:text-[#9BE382]">
                      {idx + 1}
                    </span>
                  )}
                  <span>{choice.text}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
