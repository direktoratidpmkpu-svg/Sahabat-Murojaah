import { toArabicDigits } from '../game/mushafEngine';

export function HeartPip({
  filled,
  cracked = false,
}: {
  filled: boolean;
  cracked?: boolean;
}) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`transition-transform duration-200 ${cracked ? 'scale-90' : 'scale-100'}`}
    >
      <path
        d="M12 20.6C11.6 20.6 11.2 20.4 10.9 20.2C6.4 16.5 3 13.4 3 9.2C3 6.2 5.3 4 8.2 4C9.8 4 11.2 4.7 12 5.9C12.8 4.7 14.2 4 15.8 4C18.7 4 21 6.2 21 9.2C21 13.4 17.6 16.5 13.1 20.2C12.8 20.4 12.4 20.6 12 20.6Z"
        className={
          filled
            ? 'fill-[#E53935] stroke-[#B71C1C]'
            : 'fill-[#E5ECE6] stroke-[#B6C7B9] dark:fill-[#223529] dark:stroke-[#3A5442]'
        }
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M6.8 8.7C7 7.4 8 6.5 9.3 6.4"
          stroke="#FFCDD2"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      {!filled && cracked && (
        <path
          d="M12 6.8L10.7 11.1L13.3 13.2L11.7 17.5"
          className="stroke-[#9CAFA0] dark:stroke-[#5F7B66]"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function StarIcon({
  filled,
  size = 18,
}: {
  filled: boolean;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 2.8L14.85 8.58L21.22 9.51L16.61 14L17.7 20.34L12 17.34L6.3 20.34L7.39 14L2.78 9.51L9.15 8.58L12 2.8Z"
        className={
          filled
            ? 'fill-[#F5A623] stroke-[#C97B07]'
            : 'fill-[#E6E9E2] stroke-[#C5CFC4] dark:fill-[#223529] dark:stroke-[#395240]'
        }
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AyahRosette({
  number,
  completed,
  active = false,
}: {
  number: number;
  completed: boolean;
  active?: boolean;
}) {
  return (
    <span
      className={`mx-1.5 inline-flex h-8 w-8 select-none items-center justify-center align-middle transition-transform duration-200 ${
        active ? 'scale-110' : ''
      }`}
      aria-label={`Ayat ${number}`}
    >
      <span className="relative inline-flex h-8 w-8 items-center justify-center">
        <svg
          width="30"
          height="30"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        >
          <circle
            cx="16"
            cy="16"
            r="12.5"
            className={
              active
                ? 'fill-[#FEF3C7] stroke-[#D9820B] dark:fill-[#3A2B12] dark:stroke-[#F5B74B]'
                : completed
                  ? 'fill-[#E7F4DC] stroke-[#5CA62E] dark:fill-[#1D3922] dark:stroke-[#6CC24A]'
                  : 'fill-[#F3EFE0] stroke-[#8EB573] dark:fill-[#1A2B20] dark:stroke-[#45684C]'
            }
            strokeWidth="1.6"
          />
          <circle
            cx="16"
            cy="16"
            r="9.6"
            className={
              active
                ? 'stroke-[#F5A623] dark:stroke-[#F5C563]'
                : completed
                  ? 'stroke-[#7AC143] dark:stroke-[#86DA68]'
                  : 'stroke-[#B5CCA2] dark:stroke-[#38543F]'
            }
            strokeWidth="1"
            strokeDasharray="2.2 2"
          />
        </svg>
        <span
          className={`relative z-10 -translate-y-[1.5px] font-quran text-[13px] font-bold leading-none ${
            active
              ? 'text-[#9A5B04] dark:text-[#FCD34D]'
              : completed
                ? 'text-[#2D6214] dark:text-[#9BE382]'
                : 'text-[#628550] dark:text-[#A5BFA9]'
          }`}
        >
          {toArabicDigits(number)}
        </span>
      </span>
    </span>
  );
}
