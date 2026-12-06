import { useEffect, useState } from 'react';
import { Loader2, Square, Volume2 } from 'lucide-react';
import {
  isAyahAudioCached,
  makeAyahAudioKey,
  murottalPlayer,
  type MurottalStateSnapshot,
} from '../utils/murottalAudio';

interface MurottalButtonProps {
  surahNumber: number;
  ayahNumber: number;
  label?: string;
  compact?: boolean;
  testId?: string;
}

export function MurottalButton({
  surahNumber,
  ayahNumber,
  label,
  compact = false,
  testId,
}: MurottalButtonProps) {
  const [snapshot, setSnapshot] = useState<MurottalStateSnapshot>(() =>
    murottalPlayer.getSnapshot()
  );
  const [cached, setCached] = useState<boolean>(false);

  const key = makeAyahAudioKey(surahNumber, ayahNumber);
  const isThisAyah = snapshot.activeKey === key;
  const isPlaying = isThisAyah && snapshot.status === 'playing';
  const isLoading = isThisAyah && snapshot.status === 'loading';
  const isError = isThisAyah && snapshot.status === 'error';

  useEffect(() => {
    return murottalPlayer.subscribe(setSnapshot);
  }, []);

  useEffect(() => {
    let mounted = true;
    void isAyahAudioCached(surahNumber, ayahNumber).then((found) => {
      if (mounted) setCached(found);
    });
    return () => {
      mounted = false;
    };
  }, [surahNumber, ayahNumber, isPlaying]);

  const defaultLabel = isPlaying
    ? 'Hentikan'
    : isLoading
      ? 'Memuat...'
      : label ?? `Dengar Ayat ${ayahNumber}`;

  return (
    <button
      type="button"
      data-testid={testId ?? `murottal-btn-${surahNumber}-${ayahNumber}`}
      data-audio-status={isThisAyah ? snapshot.status : 'idle'}
      onClick={(e) => {
        e.currentTarget.blur();
        void murottalPlayer.togglePlayAyah(surahNumber, ayahNumber);
      }}
      title={
        isError && snapshot.errorMessage
          ? snapshot.errorMessage
          : cached
            ? `Putar murottal QS. ${surahNumber}:${ayahNumber} (tersimpan offline)`
            : `Putar murottal QS. ${surahNumber}:${ayahNumber} (streaming & auto-cache)`
      }
      aria-label={
        isPlaying
          ? `Hentikan murottal ayat ${ayahNumber}`
          : `Putar murottal ayat ${ayahNumber}`
      }
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border font-bold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22] ${
        compact ? 'min-h-[34px] px-2.5 py-1 text-[11px]' : 'min-h-[38px] px-3 py-1.5 text-xs'
      } ${
        isPlaying
          ? 'border-[#3D7F22] bg-[#3D7F22] text-white dark:border-[#6CC24A] dark:bg-[#3D7F22]'
          : isError
            ? 'border-[#E6B8B8] bg-[#FFF4F4] text-[#A61E1E] dark:border-[#6E3535] dark:bg-[#2E1717] dark:text-[#FCA5A5]'
            : 'border-[#C9DEC6] bg-white/90 text-[#2D6A1A] hover:border-[#4E9626] hover:bg-[#EFF8EA] dark:border-[#2C4535] dark:bg-[#1B2C22] dark:text-[#9BE382] dark:hover:border-[#539E35] dark:hover:bg-[#22372A]'
      }`}
    >
      {isLoading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : isPlaying ? (
        <Square className="h-3 w-3 fill-current" aria-hidden="true" />
      ) : (
        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{defaultLabel}</span>
      {cached && !isPlaying && !isLoading && (
        <span
          className="text-[10px] font-semibold opacity-75"
          aria-label="tersimpan di cache"
        >
          · Offline
        </span>
      )}
    </button>
  );
}
