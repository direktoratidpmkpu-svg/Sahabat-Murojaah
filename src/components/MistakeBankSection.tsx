import { useMemo } from 'react';
import { ArrowRight, Check, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  formatArabicForDisplay,
  type HarakatMode,
} from '../utils/arabicDisplay';
import {
  CLEAN_STREAK_TO_MASTER,
  getSortedMistakes,
  type MistakeBankMap,
} from '../utils/mistakeBank';
import { MurottalButton } from './MurottalButton';

interface MistakeBankSectionProps {
  mistakes: MistakeBankMap;
  harakatMode: HarakatMode;
  disabled?: boolean;
  onPracticeAllMistakes?: () => void;
  onPracticeAyah: (surahNumber: number, ayahNumber: number) => void;
  onMarkMastered: (surahNumber: number, ayahNumber: number) => void;
}

export function MistakeBankSection({
  mistakes,
  harakatMode,
  disabled = false,
  onPracticeAllMistakes,
  onPracticeAyah,
  onMarkMastered,
}: MistakeBankSectionProps) {
  const sorted = useMemo(() => getSortedMistakes(mistakes), [mistakes]);

  return (
    <section
      aria-label="Bank Ayat Rawan Tertukar"
      data-testid="mistake-bank-section"
      className="mt-6 rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2]/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.3)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCE8E6] text-[#B91C1C] dark:bg-[#3A1E1E] dark:text-[#FCA5A5]"
          >
            <RotateCcw className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="font-display text-lg font-bold text-[#1A3321] sm:text-xl dark:text-[#ECF3EC]">
                Ayat Perlu Diulang
              </h2>
              <span
                data-testid="mistake-bank-count"
                className="text-xs font-bold text-[#6A7F6E] tabular-nums dark:text-[#9AB29E]"
              >
                {sorted.length === 0
                  ? 'Semua lancar'
                  : `${sorted.length} ayat rawan tertukar`}
              </span>
            </div>
            <p className="text-xs text-[#556D5B] dark:text-[#96AE9A]">
              Ayat yang pernah salah dijawab tersimpan otomatis di sini. Jawab
              lancar {CLEAN_STREAK_TO_MASTER}x berturut-turut untuk menandainya
              hafal.
            </p>
          </div>
        </div>

        {sorted.length > 0 && onPracticeAllMistakes && (
          <button
            type="button"
            disabled={disabled}
            data-testid="mistake-bank-review-all-btn"
            onClick={onPracticeAllMistakes}
            className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#B91C1C] px-4 py-2 text-xs font-bold whitespace-nowrap text-white shadow-[0_2px_0_#7F1D1D] transition-colors hover:bg-[#991B1B] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#991B1B]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Latih Semua ({sorted.length} Ayat)</span>
          </button>
        )}
      </div>

      {sorted.length === 0 ? (
        <div
          data-testid="mistake-bank-empty"
          className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-[#CBE0CC] bg-[#F6FAF4] px-4 py-4 dark:border-[#2A4133] dark:bg-[#121F17]"
        >
          <ShieldCheck
            className="h-5 w-5 shrink-0 text-[#3D7F22] dark:text-[#7AD458]"
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed text-[#425E47] dark:text-[#A9C0AD]">
            Belum ada catatan ayat yang tertukar. Apabila terdapat kekeliruan saat
            murojaah, ayat tersebut akan tercatat otomatis di sini agar dapat Anda latih
            kembali secara khusus.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {sorted.slice(0, 6).map((item) => (
            <article
              key={item.key}
              data-testid={`mistake-item-${item.surahNumber}-${item.ayahNumber}`}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#E6DAC2] bg-[#FFFDF8] p-3.5 dark:border-[#2C4234] dark:bg-[#121E17]"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-[#1A3321] dark:text-[#ECF3EC]">
                    QS. {item.surahNameLatin} [{item.surahNumber}]:{' '}
                    {item.ayahNumber}
                  </span>
                  <span className="font-semibold text-[#B91C1C] tabular-nums dark:text-[#FCA5A5]">
                    {item.mistakeCount}x keliru
                    {item.masteredStreak > 0
                      ? ` · ${item.masteredStreak}/${CLEAN_STREAK_TO_MASTER} lancar`
                      : ''}
                  </span>
                </div>

                {item.arabicPreview && (
                  <p
                    dir="rtl"
                    lang="ar"
                    className="mt-2 truncate font-quran text-xl leading-relaxed text-[#223526] dark:text-[#EFEBD9]"
                  >
                    {formatArabicForDisplay(item.arabicPreview, harakatMode)}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE4CE] pt-2.5 dark:border-[#23372B]">
                <div className="flex items-center gap-1.5">
                  <MurottalButton
                    surahNumber={item.surahNumber}
                    ayahNumber={item.ayahNumber}
                    label="Dengar"
                    compact
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onMarkMastered(item.surahNumber, item.ayahNumber)
                    }
                    aria-label={`Tandai hafal QS. ${item.surahNameLatin} ayat ${item.ayahNumber}`}
                    className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[#D4E2D3] bg-white px-2.5 py-1 text-[11px] font-bold text-[#48634E] transition-colors hover:border-[#4E9626] hover:text-[#2D6A1A] dark:border-[#2B4234] dark:bg-[#19281F] dark:text-[#A9C0AD] dark:hover:border-[#6CC24A] dark:hover:text-[#9BE382]"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hafal</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  data-testid={`practice-mistake-${item.surahNumber}-${item.ayahNumber}`}
                  onClick={() =>
                    onPracticeAyah(item.surahNumber, item.ayahNumber)
                  }
                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-[#3D7F22] px-3 py-1 text-[11px] font-bold text-white shadow-[0_2px_0_#295915] transition-colors hover:bg-[#336D1B] disabled:opacity-60"
                >
                  <span>Latih Ayat</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
