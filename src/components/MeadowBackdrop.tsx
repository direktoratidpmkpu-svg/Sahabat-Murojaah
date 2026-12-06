export function MeadowBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-b from-[#DCEEF8] via-[#EAF5F2] to-[#E6F3E2] dark:from-[#0A1410] dark:via-[#0E1B15] dark:to-[#112219]"
    >
      {/* Soft clouds (light) / subtle serene stars (dark) */}
      <svg
        className="absolute left-0 top-0 h-56 w-full opacity-75 dark:hidden"
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M90 104c0-20 17-36 38-36 7 0 14 2 20 5 8-19 28-33 52-33 30 0 54 22 57 50 18 3 31 18 31 36 0 20-17 36-38 36H128c-21 0-38-16-38-36z"
          fill="#FFFFFF"
          fillOpacity="0.62"
        />
        <path
          d="M1080 86c0-17 15-31 33-31 6 0 12 2 17 4 7-16 24-28 45-28 26 0 47 19 50 43 15 3 27 16 27 31 0 17-15 31-33 31h-106c-18 0-33-14-33-31z"
          fill="#FFFFFF"
          fillOpacity="0.55"
        />
      </svg>

      {/* Quiet starlight canopy in Night Mushaf Mode */}
      <svg
        className="absolute left-0 top-0 hidden h-56 w-full dark:block"
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        fill="none"
      >
        <circle cx="140" cy="48" r="1.6" fill="#D4E8CE" fillOpacity="0.35" />
        <circle cx="310" cy="84" r="1.2" fill="#F5D78E" fillOpacity="0.3" />
        <circle cx="520" cy="36" r="1.5" fill="#D4E8CE" fillOpacity="0.28" />
        <circle cx="780" cy="64" r="1.3" fill="#D4E8CE" fillOpacity="0.24" />
        <circle cx="1020" cy="42" r="1.8" fill="#F5D78E" fillOpacity="0.35" />
        <circle cx="1260" cy="78" r="1.4" fill="#D4E8CE" fillOpacity="0.3" />
      </svg>

      {/* Rolling serene meadow hills at the bottom */}
      <svg
        className="absolute bottom-0 left-0 h-[36vh] min-h-[200px] w-full dark:opacity-35"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M0 176C220 112 460 118 720 176C980 234 1220 218 1440 156V320H0V176Z"
          fill="#9BD372"
          fillOpacity="0.52"
          className="dark:fill-[#1D4029]"
        />
        <path
          d="M0 228C260 168 540 246 860 210C1120 180 1300 188 1440 218V320H0V228Z"
          fill="#6BB242"
          fillOpacity="0.62"
          className="dark:fill-[#163320]"
        />
        <path
          d="M0 264C340 232 640 286 1020 262C1220 250 1350 256 1440 270V320H0V264Z"
          fill="#4F962B"
          fillOpacity="0.72"
          className="dark:fill-[#0F2618]"
        />
      </svg>
    </div>
  );
}
