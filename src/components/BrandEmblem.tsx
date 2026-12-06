export function BrandEmblem({ size = 48 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Soft rounded emblem base */}
      <rect x="4" y="4" width="56" height="56" rx="16" fill="#3D7F22" />
      <rect
        x="6.5"
        y="6.5"
        width="51"
        height="51"
        rx="13.5"
        stroke="#A4DE74"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
      {/* Open Mushaf pages */}
      <path
        d="M15 24.5C15 22.8 16.4 21.5 18.1 21.7C22.8 22.2 28.1 24 32 27.2C35.9 24 41.2 22.2 45.9 21.7C47.6 21.5 49 22.8 49 24.5V43.8C49 45.3 47.9 46.5 46.4 46.7C41.8 47.2 36.4 48.6 32 51.5C27.6 48.6 22.2 47.2 17.6 46.7C16.1 46.5 15 45.3 15 43.8V24.5Z"
        fill="#FDFBF2"
      />
      {/* Center book spine */}
      <path d="M32 27.2V51.2" stroke="#D2C7A4" strokeWidth="1.6" />
      {/* Subtle Mushaf script lines */}
      <path
        d="M20 29.5H27.5M20 34.5H27.5M20 39.5H26M36.5 29.5H44M36.5 34.5H44M38 39.5H44"
        stroke="#8BB375"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Golden star / Rub el Hizb sparkle above book */}
      <path
        d="M32 10.5L34.3 15.2L39.2 16L35.4 19.3L36.4 24.1L32 21.7L27.6 24.1L28.6 19.3L24.8 16L29.7 15.2L32 10.5Z"
        fill="#F7B82C"
        stroke="#FFF7D6"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
