import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Clock,
  EyeOff,
  LayoutGrid,
  Maximize2,
  Moon,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  formatArabicForDisplay,
  formatAutoThemeStatus,
  getArabicFontScale,
  getEffectivePreferences,
  getInterfaceVisibility,
  getMushafStyleConfig,
  INTERFACE_MODE_CONFIGS,
  INTERFACE_MODE_LIST,
  resolveThemeMode,
  type ArabicFontSize,
  type DisplayPreferences,
  type HarakatMode,
  type MushafStyle,
  type ResolvedTheme,
} from '../utils/arabicDisplay';
import {
  clearMurottalCache,
  getCachedMurottalCount,
  MUROTTAL_RECITER_NAME,
} from '../utils/murottalAudio';
import type { ProgressStore } from '../utils/progressStorage';
import { ProgressBackupCard } from './ProgressBackupCard';

interface DisplaySettingsPopoverProps {
  preferences: DisplayPreferences;
  resolvedTheme?: ResolvedTheme;
  onChange: (next: DisplayPreferences) => void;
  progress?: ProgressStore;
  onImportBackup?: (
    nextProgress: ProgressStore,
    nextPreferences?: DisplayPreferences
  ) => void;
  openBackupSignal?: number;
  compactTrigger?: boolean;
}

const SAMPLE_ARABIC = 'لَا أُقْسِمُ بِهَٰذَا ٱلۡبَلَدِ';

export function DisplaySettingsPopover({
  preferences,
  resolvedTheme,
  onChange,
  progress,
  onImportBackup,
  openBackupSignal = 0,
  compactTrigger = false,
}: DisplaySettingsPopoverProps) {
  const effectiveTheme =
    resolvedTheme ?? resolveThemeMode(preferences.theme);
  const [open, setOpen] = useState(false);
  const [cachedCount, setCachedCount] = useState<number>(0);
  const backupAnchorRef = useRef<HTMLDivElement | null>(null);
  const handledBackupSignalRef = useRef<number>(openBackupSignal);

  useEffect(() => {
    if (openBackupSignal > handledBackupSignalRef.current) {
      handledBackupSignalRef.current = openBackupSignal;
      setOpen(true);
      window.setTimeout(() => {
        backupAnchorRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }, 60);
    }
  }, [openBackupSignal]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void getCachedMurottalCount().then((count) => {
      if (active) setCachedCount(count);
    });
    return () => {
      active = false;
    };
  }, [open]);

  const handleClearCache = async () => {
    await clearMurottalCache();
    setCachedCount(0);
  };

  const effectivePrefs = getEffectivePreferences(preferences);
  const isKidsMode = preferences.interfaceMode === 'kids';
  const visibility = getInterfaceVisibility(
    preferences.interfaceMode,
    effectivePrefs.focusMode
  );
  const mushafStyleConfig = getMushafStyleConfig(effectivePrefs.mushafStyle);
  const scale = getArabicFontScale(
    effectivePrefs.arabicFontSize,
    effectivePrefs.mushafStyle
  );

  return (
    <>
      <button
        type="button"
        data-testid="display-settings-trigger"
        onClick={(e) => {
          e.currentTarget.blur();
          setOpen(true);
        }}
        aria-label="Pengaturan tampilan Mushaf, audio, dan cadangan data"
        title="Pengaturan huruf Arab, harakat, murottal & cadangan data"
        className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#CBE0CC] bg-white/95 text-[#27472C] shadow-2xs transition-colors hover:bg-[#F2FAF0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#D9EAD8] dark:hover:bg-[#22362A] ${
          compactTrigger ? 'h-9 w-9 sm:h-10 sm:w-10' : 'min-h-[38px] px-3 py-1.5 text-xs font-bold'
        }`}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        {!compactTrigger && <span>Pengaturan</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="display-settings-title"
          data-testid="display-settings-dialog"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1A12]/55 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#DFD5B7] bg-[#FDFBF2] p-5 shadow-2xl dark:border-[#2C4535] dark:bg-[#16241C]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="display-settings-title"
                  className="font-display text-lg font-extrabold text-[#1A3321] dark:text-[#ECF3EC]"
                >
                  {isKidsMode
                    ? 'Pengaturan Tampilan Anak'
                    : 'Pengaturan & Cadangan'}
                </h2>
                <p className="mt-0.5 text-xs text-[#546E58] dark:text-[#9AB29E]">
                  {isKidsMode
                    ? 'Sesuaikan ukuran huruf, gaya Mushaf, tema, dan murottal khusus Juz 30.'
                    : 'Sesuaikan tampilan Mushaf, murottal, dan cadangkan progres Anda.'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup pengaturan tampilan"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#4E6954] hover:bg-[#EEF3E8] hover:text-[#1A3321] dark:text-[#A3B9A7] dark:hover:bg-[#23372B] dark:hover:text-white"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            {/* Live Arabic Preview */}
            <div
              data-testid="arabic-preview-box"
              data-mushaf-style={effectivePrefs.mushafStyle}
              className={`mt-4 rounded-xl px-4 py-3 text-center transition-colors ${mushafStyleConfig.bodyBorderClass} ${
                effectivePrefs.mushafStyle === 'indopak'
                  ? 'bg-[#FFFEFA] dark:bg-[#101E16]'
                  : 'bg-[#F8F4E6] dark:bg-[#111D16]'
              }`}
            >
              <span className="block text-[11px] font-semibold text-[#667B69] dark:text-[#8FA894]">
                Pratinjau Teks Al-Qur'an · {mushafStyleConfig.label}
              </span>
              <p
                dir="rtl"
                lang="ar"
                className={`mt-1.5 text-[#1A281E] dark:text-[#F3EFE2] ${mushafStyleConfig.fontClass} ${scale.basmalahText}`}
              >
                {formatArabicForDisplay(
                  SAMPLE_ARABIC,
                  effectivePrefs.harakatMode,
                  effectivePrefs.mushafStyle
                )}
              </p>
            </div>

            {/* Interface Mode (Simpel / Anak / Lengkap) */}
            <div className="mt-4">
              <span className="block text-xs font-bold text-[#3D5742] dark:text-[#B9CEBC]">
                Klasifikasi Menu Beranda
              </span>
              <div
                className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-[#EEF3E8] p-1 dark:bg-[#0F1B14]"
                role="group"
                aria-label="Pilih klasifikasi menu: Simpel, Anak, atau Lengkap"
              >
                {INTERFACE_MODE_LIST.map((modeId) => {
                  const cfg = INTERFACE_MODE_CONFIGS[modeId];
                  const active = preferences.interfaceMode === modeId;
                  return (
                    <button
                      key={modeId}
                      type="button"
                      data-testid={`settings-interface-mode-${modeId}`}
                      aria-pressed={active}
                      onClick={() =>
                        onChange({ ...preferences, interfaceMode: modeId })
                      }
                      className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center rounded-lg px-1.5 py-1.5 text-center transition-colors ${
                        active
                          ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                          : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap">
                        {modeId === 'simple' ? (
                          <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
                        ) : modeId === 'kids' ? (
                          <Smile className="h-3 w-3 shrink-0" aria-hidden="true" />
                        ) : (
                          <LayoutGrid className="h-3 w-3 shrink-0" aria-hidden="true" />
                        )}
                        <span>{cfg.shortLabel}</span>
                      </span>
                      <span className="text-[10px] font-medium opacity-75">
                        {modeId === 'kids'
                          ? 'Juz 30'
                          : modeId === 'simple'
                            ? '30 Juz inti'
                            : 'Semua fitur'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Focus, Zen, and Reflective toggles (Adult modes only) */}
            {visibility.showAdvancedSettings && (
              <>
            <div className="mt-4 rounded-xl border border-[#DCE5C8] bg-[#F5F9EE] p-3 dark:border-[#293E30] dark:bg-[#111D16]">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                    <EyeOff
                      className="h-3.5 w-3.5 text-[#3D7F22] dark:text-[#7AD458]"
                      aria-hidden="true"
                    />
                    <span>Mode Fokus (Focus Mode)</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#546E58] dark:text-[#96AE9A]">
                    Sembunyikan skor, streak, dan lencana selama sesi agar fokus penuh pada hafalan.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  data-testid="focus-mode-toggle"
                  aria-checked={preferences.focusMode}
                  aria-label="Aktifkan Mode Fokus bebas distraksi"
                  onClick={() =>
                    onChange({
                      ...preferences,
                      focusMode: !preferences.focusMode,
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] ${
                    preferences.focusMode
                      ? 'bg-[#3D7F22] dark:bg-[#57AE34]'
                      : 'bg-[#CBD7C8] dark:bg-[#2B4033]'
                  }`}
                >
                  <span
                    className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                      preferences.focusMode
                        ? 'translate-x-5.5'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Zen Mode (Immersive Text-Focused Session) */}
            <div className="mt-3 rounded-xl border border-[#CBE0CC] bg-[#F2FAF0] p-3 dark:border-[#2B4734] dark:bg-[#112017]">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                    <Maximize2
                      className="h-3.5 w-3.5 text-[#2D6A1A] dark:text-[#86DA68]"
                      aria-hidden="true"
                    />
                    <span>Zen Mode (Fokus Teks Imersif)</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#546E58] dark:text-[#96AE9A]">
                    Sembunyikan skor, bar progres, tombol bantuan, dan bilah utilitas saat bermain (pintasan Z).
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  data-testid="popover-zen-mode-toggle"
                  aria-checked={preferences.zenMode}
                  aria-label="Aktifkan Zen Mode imersif saat bermain"
                  onClick={() =>
                    onChange({
                      ...preferences,
                      zenMode: !preferences.zenMode,
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] ${
                    preferences.zenMode
                      ? 'bg-[#3D7F22] dark:bg-[#57AE34]'
                      : 'bg-[#CBD7C8] dark:bg-[#2B4033]'
                  }`}
                >
                  <span
                    className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                      preferences.zenMode
                        ? 'translate-x-5.5'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Reflective Mode (5-Second Post-Verse Tadabbur Pause) */}
            <div className="mt-3 rounded-xl border border-[#E5DAB9] bg-[#FFFBF0] p-3 dark:border-[#3E3520] dark:bg-[#1B1A13]">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                    <Sparkles
                      className="h-3.5 w-3.5 text-[#C67B0C] dark:text-[#F5C563]"
                      aria-hidden="true"
                    />
                    <span>Mode Reflektif (Tadabbur 5 Detik)</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#546E58] dark:text-[#96AE9A]">
                    Jeda 5 detik setiap selesai 1 ayat untuk menampilkan terjemahan dan poin tadabbur singkat.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  data-testid="reflective-mode-toggle"
                  aria-checked={preferences.reflectiveMode}
                  aria-label="Aktifkan Mode Reflektif jeda tadabbur 5 detik"
                  onClick={() =>
                    onChange({
                      ...preferences,
                      reflectiveMode: !preferences.reflectiveMode,
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C67B0C] ${
                    preferences.reflectiveMode
                      ? 'bg-[#C67B0C] dark:bg-[#D99116]'
                      : 'bg-[#CBD7C8] dark:bg-[#2B4033]'
                  }`}
                >
                  <span
                    className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                      preferences.reflectiveMode
                        ? 'translate-x-5.5'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
              </>
            )}

            {/* Theme Mode */}
            <div className="mt-4">
              <span className="block text-xs font-bold text-[#3D5742] dark:text-[#B9CEBC]">
                Tema Mushaf
              </span>
              <div
                className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-[#EEF3E8] p-1 dark:bg-[#0F1B14]"
                role="group"
                aria-label="Pilih tema otomatis, siang, atau malam"
              >
                <button
                  type="button"
                  data-testid="popover-theme-auto"
                  aria-pressed={preferences.theme === 'auto'}
                  onClick={() => onChange({ ...preferences, theme: 'auto' })}
                  className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    preferences.theme === 'auto'
                      ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                      : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Otomatis</span>
                </button>
                <button
                  type="button"
                  data-testid="popover-theme-light"
                  aria-pressed={preferences.theme === 'light'}
                  onClick={() => onChange({ ...preferences, theme: 'light' })}
                  className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    preferences.theme === 'light'
                      ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                      : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Siang</span>
                </button>
                <button
                  type="button"
                  data-testid="popover-theme-dark"
                  aria-pressed={preferences.theme === 'dark'}
                  onClick={() => onChange({ ...preferences, theme: 'dark' })}
                  className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    preferences.theme === 'dark'
                      ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                      : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Malam</span>
                </button>
              </div>
              {preferences.theme === 'auto' && (
                <p
                  data-testid="popover-auto-theme-hint"
                  className="mt-1.5 text-[11px] leading-relaxed text-[#526B56] dark:text-[#96AE9A]"
                >
                  {formatAutoThemeStatus(effectiveTheme)}
                </p>
              )}
            </div>

            {/* Mushaf Visual Style (Uthmani vs Indo-Pak) */}
            <div className="mt-4">
              <span className="block text-xs font-bold text-[#3D5742] dark:text-[#B9CEBC]">
                Gaya Mushaf & Khath
              </span>
              <div
                className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#EEF3E8] p-1 dark:bg-[#0F1B14]"
                role="group"
                aria-label="Pilih gaya Mushaf Utsmani atau Indo-Pak"
              >
                {(['uthmani', 'indopak'] as MushafStyle[]).map((styleId) => {
                  const cfg = getMushafStyleConfig(styleId);
                  const active = preferences.mushafStyle === styleId;
                  return (
                    <button
                      key={styleId}
                      type="button"
                      data-testid={`mushaf-style-${styleId}`}
                      aria-pressed={active}
                      onClick={() =>
                        onChange({ ...preferences, mushafStyle: styleId })
                      }
                      className={`flex min-h-[46px] cursor-pointer flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-colors ${
                        active
                          ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                          : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                      }`}
                    >
                      <span className="text-xs font-bold">{cfg.label}</span>
                      <span className="text-[10px] font-medium opacity-75">
                        {cfg.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Arabic Font Size */}
            <div className="mt-4">
              <span className="block text-xs font-bold text-[#3D5742] dark:text-[#B9CEBC]">
                Ukuran Huruf Arab
              </span>
              <div
                className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#EEF3E8] p-1 dark:bg-[#0F1B14]"
                role="group"
                aria-label="Pilih ukuran huruf Arab"
              >
                {(
                  [
                    { id: 'sm', label: 'Kecil' },
                    { id: 'md', label: 'Sedang' },
                    { id: 'lg', label: 'Besar' },
                  ] as Array<{ id: ArabicFontSize; label: string }>
                ).map((item) => {
                  const active = preferences.arabicFontSize === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`font-size-${item.id}`}
                      aria-pressed={active}
                      onClick={() =>
                        onChange({ ...preferences, arabicFontSize: item.id })
                      }
                      className={`min-h-[40px] cursor-pointer rounded-lg px-2 py-1.5 text-xs font-bold transition-colors ${
                        active
                          ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                          : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Harakat Mode (Adult modes only) */}
            {visibility.showAdvancedSettings && (
              <div className="mt-4">
                <span className="block text-xs font-bold text-[#3D5742] dark:text-[#B9CEBC]">
                  Tampilan Harakat
                </span>
                <div
                  className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#EEF3E8] p-1 dark:bg-[#0F1B14]"
                  role="group"
                  aria-label="Pilih tampilan harakat Arab"
                >
                  {(
                    [
                      {
                        id: 'full',
                        label: 'Harakat Lengkap',
                        sub: 'Standar Mushaf',
                      },
                      {
                        id: 'minimal',
                        label: 'Tanpa Harakat',
                        sub: 'Uji Hafizh',
                      },
                    ] as Array<{ id: HarakatMode; label: string; sub: string }>
                  ).map((item) => {
                    const active = preferences.harakatMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`harakat-mode-${item.id}`}
                        aria-pressed={active}
                        onClick={() =>
                          onChange({ ...preferences, harakatMode: item.id })
                        }
                        className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-colors ${
                          active
                            ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                            : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                        }`}
                      >
                        <span className="text-xs font-bold">{item.label}</span>
                        <span className="text-[10px] font-medium opacity-75">
                          {item.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Murottal Auto-play & Cache info */}
            <div className="mt-4 rounded-xl border border-[#DCE5C8] bg-[#F5F9EE] p-3 dark:border-[#293E30] dark:bg-[#111D16]">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                    <Volume2
                      className="h-3.5 w-3.5 text-[#3D7F22] dark:text-[#7AD458]"
                      aria-hidden="true"
                    />
                    <span>Putar Murottal Otomatis</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#546E58] dark:text-[#96AE9A]">
                    Putar bacaan {MUROTTAL_RECITER_NAME} setiap selesai 1 ayat.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={preferences.autoPlayMurottal}
                  aria-label="Putar murottal otomatis saat ayat selesai"
                  onClick={() =>
                    onChange({
                      ...preferences,
                      autoPlayMurottal: !preferences.autoPlayMurottal,
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    preferences.autoPlayMurottal
                      ? 'bg-[#3D7F22] dark:bg-[#57AE34]'
                      : 'bg-[#CBD7C8] dark:bg-[#2B4033]'
                  }`}
                >
                  <span
                    className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                      preferences.autoPlayMurottal
                        ? 'translate-x-5.5'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#E0E9D4] pt-2 text-[11px] text-[#58705C] dark:border-[#22362A] dark:text-[#8FA894]">
                <span className="tabular-nums">
                  Cache audio tersimpan: <strong>{cachedCount} ayat</strong>
                </span>
                {cachedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleClearCache()}
                    className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#A61E1E] hover:underline dark:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>Hapus Cache</span>
                  </button>
                )}
              </div>
            </div>

            {/* Progress JSON Backup & Restore (Adult modes only) */}
            {visibility.showAdvancedSettings && progress && onImportBackup && (
              <div ref={backupAnchorRef}>
                <ProgressBackupCard
                  progress={progress}
                  preferences={preferences}
                  onImportBackup={onImportBackup}
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-4 flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#3D7F22] px-4 py-2.5 text-sm font-bold text-white shadow-[0_2px_0_#295915] hover:bg-[#336D1B]"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </>
  );
}
