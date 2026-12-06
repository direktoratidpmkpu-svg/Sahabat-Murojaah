import { useEffect, useState } from 'react';
import {
  BookOpen,
  Clock,
  EyeOff,
  LayoutGrid,
  Maximize2,
  Moon,
  Smile,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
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
  type ArabicFontSize,
  type DisplayPreferences,
  type HarakatMode,
  type InterfaceMode,
  type MushafStyle,
  type ResolvedTheme,
} from '../utils/arabicDisplay';
import type { DailyTargetConfig } from '../utils/dailyTarget';
import {
  clearMurottalCache,
  getCachedMurottalCount,
  MUROTTAL_RECITER_NAME,
} from '../utils/murottalAudio';
import type { ProgressStore } from '../utils/progressStorage';
import { DailyTargetCard } from './DailyTargetCard';
import { ProgressBackupCard } from './ProgressBackupCard';

interface HomeSettingsPanelProps {
  preferences: DisplayPreferences;
  resolvedTheme: ResolvedTheme;
  progress: ProgressStore;
  onChangePreferences: (next: DisplayPreferences) => void;
  onChangeInterfaceMode: (mode: InterfaceMode) => void;
  onUpdateDailyTarget: (config: DailyTargetConfig) => void;
  onImportBackup: (
    nextProgress: ProgressStore,
    nextPreferences?: DisplayPreferences
  ) => void;
}

const SAMPLE_ARABIC = 'لَا أُقْسِمُ بِهَٰذَا ٱلۡبَلَدِ';

export function HomeSettingsPanel({
  preferences,
  resolvedTheme,
  progress,
  onChangePreferences,
  onChangeInterfaceMode,
  onUpdateDailyTarget,
  onImportBackup,
}: HomeSettingsPanelProps) {
  const [cachedCount, setCachedCount] = useState<number>(0);

  useEffect(() => {
    let active = true;
    void getCachedMurottalCount().then((count) => {
      if (active) setCachedCount(count);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleClearCache = async () => {
    await clearMurottalCache();
    setCachedCount(0);
  };

  const effectivePrefs = getEffectivePreferences(preferences);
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
    <div
      data-testid="home-settings-panel"
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
    >
      {/* Left Column: Mushaf Typography, Theme & Learning Modes */}
      <section
        aria-label="Pengaturan Tampilan Mushaf dan Mode Belajar"
        className="rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2]/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] sm:p-6 lg:col-span-7 dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.35)]"
      >
        <h2 className="font-display text-lg font-bold text-[#1A3321] sm:text-xl dark:text-[#ECF3EC]">
          {visibility.showAdvancedSettings
            ? 'Tampilan Mushaf & Gaya Belajar'
            : 'Pengaturan Mode Anak (Juz 30)'}
        </h2>
        <p className="mt-0.5 text-xs text-[#546E58] dark:text-[#96AE9A]">
          {visibility.showAdvancedSettings
            ? 'Atur jenis khat, ukuran huruf, harakat, tema, dan mode tampilan sesuai kenyamanan Anda.'
            : 'Pengaturan diringkas agar nyaman untuk anak. Harakat penuh dan Level Mudah aktif otomatis.'}
        </p>

        {/* Live Arabic Preview */}
        <div
          data-testid="arabic-preview-box"
          data-mushaf-style={effectivePrefs.mushafStyle}
          className={`mt-4 rounded-xl px-4 py-3.5 text-center transition-colors ${mushafStyleConfig.bodyBorderClass} ${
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

        {/* Mushaf Visual Style + Theme */}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-bold text-[#3D5742] dark:text-[#B9CEBC]">
              Gaya Mushaf & Khat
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
                      onChangePreferences({
                        ...preferences,
                        mushafStyle: styleId,
                      })
                    }
                    className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-colors ${
                      active
                        ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                        : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                    }`}
                  >
                    <span className="text-xs font-bold whitespace-nowrap">
                      {cfg.shortLabel}
                    </span>
                    <span className="text-[10px] font-medium opacity-75">
                      {styleId === 'uthmani' ? 'Madinah' : 'Naskh'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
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
                data-testid="theme-option-auto"
                aria-pressed={preferences.theme === 'auto'}
                onClick={() =>
                  onChangePreferences({ ...preferences, theme: 'auto' })
                }
                className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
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
                data-testid="theme-option-light"
                aria-pressed={preferences.theme === 'light'}
                onClick={() =>
                  onChangePreferences({ ...preferences, theme: 'light' })
                }
                className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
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
                data-testid="theme-option-dark"
                aria-pressed={preferences.theme === 'dark'}
                onClick={() =>
                  onChangePreferences({ ...preferences, theme: 'dark' })
                }
                className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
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
                data-testid="auto-theme-schedule-hint"
                className="mt-1.5 text-[11px] leading-relaxed text-[#526B56] dark:text-[#96AE9A]"
              >
                {formatAutoThemeStatus(resolvedTheme)}
              </p>
            )}
          </div>
        </div>

        {/* Font Size (+ Harakat for adult modes) */}
        <div
          className={`mt-4 grid grid-cols-1 gap-4 ${
            visibility.showAdvancedSettings ? 'sm:grid-cols-2' : ''
          }`}
        >
          <div>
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
                      onChangePreferences({
                        ...preferences,
                        arabicFontSize: item.id,
                      })
                    }
                    className={`min-h-[40px] cursor-pointer rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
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

          {visibility.showAdvancedSettings && (
            <div>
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
                    { id: 'full', label: 'Lengkap' },
                    { id: 'minimal', label: 'Tanpa Harakat' },
                  ] as Array<{ id: HarakatMode; label: string }>
                ).map((item) => {
                  const active = preferences.harakatMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`harakat-mode-${item.id}`}
                      aria-pressed={active}
                      onClick={() =>
                        onChangePreferences({
                          ...preferences,
                          harakatMode: item.id,
                        })
                      }
                      className={`min-h-[40px] cursor-pointer rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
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
          )}
        </div>

        {/* Interface Mode (Simpel / Anak / Lengkap) */}
        <div className="mt-4">
          <span className="block text-xs font-bold text-[#3D5742] dark:text-[#B9CEBC]">
            Klasifikasi Menu Beranda
          </span>
          <div
            data-testid="interface-mode-switcher"
            className="mt-1.5 grid grid-cols-1 gap-1.5 rounded-xl bg-[#EEF3E8] p-1 sm:grid-cols-3 dark:bg-[#0F1B14]"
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
                  data-testid={`interface-mode-${modeId}`}
                  aria-pressed={active}
                  onClick={() => onChangeInterfaceMode(modeId)}
                  className={`flex min-h-[52px] cursor-pointer flex-col items-center justify-center rounded-lg px-2.5 py-2 text-center transition-colors ${
                    active
                      ? 'bg-white text-[#1A3321] shadow-2xs dark:bg-[#23372B] dark:text-white'
                      : 'text-[#526B56] hover:text-[#1A3321] dark:text-[#8FA894] dark:hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap">
                    {modeId === 'simple' ? (
                      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : modeId === 'kids' ? (
                      <Smile className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{cfg.label}</span>
                  </span>
                  <span className="mt-0.5 text-[10px] leading-snug font-medium opacity-75">
                    {cfg.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggle switches: Focus Mode, Zen Mode & Reflective Mode (hidden in Mode Anak) */}
        {visibility.showAdvancedSettings ? (
          <div className="mt-4 divide-y divide-[#E6DFC8] rounded-xl border border-[#DCE5C8] bg-[#F8FAF3] px-3.5 dark:divide-[#24382B] dark:border-[#293E30] dark:bg-[#111D16]">
          <div className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                <EyeOff
                  className="h-3.5 w-3.5 shrink-0 text-[#3D7F22] dark:text-[#7AD458]"
                  aria-hidden="true"
                />
                <span>Mode Fokus (Bebas Distraksi)</span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#546E58] dark:text-[#96AE9A]">
                Sembunyikan skor, streak, dan lencana selama latihan agar penuh kekhusyukan.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              data-testid="focus-mode-toggle"
              aria-checked={preferences.focusMode}
              aria-label="Aktifkan Mode Fokus bebas distraksi"
              onClick={() =>
                onChangePreferences({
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
                  preferences.focusMode ? 'translate-x-5.5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                <Maximize2
                  className="h-3.5 w-3.5 shrink-0 text-[#2D6A1A] dark:text-[#86DA68]"
                  aria-hidden="true"
                />
                <span>Zen Mode (Fokus Teks Imersif)</span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#546E58] dark:text-[#96AE9A]">
                Sembunyikan skor, bar progres, tombol bantuan, dan bilah utilitas saat bermain agar fokus penuh pada teks ayat.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              data-testid="zen-mode-toggle"
              aria-checked={preferences.zenMode}
              aria-label="Aktifkan Zen Mode imersif saat bermain"
              onClick={() =>
                onChangePreferences({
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
                  preferences.zenMode ? 'translate-x-5.5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                <Sparkles
                  className="h-3.5 w-3.5 shrink-0 text-[#C67B0C] dark:text-[#F5C563]"
                  aria-hidden="true"
                />
                <span>Mode Reflektif · Jeda 5 detik</span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#546E58] dark:text-[#96AE9A]">
                Tampilkan arti dan poin tadabbur singkat setiap selesai menyelesaikan 1 ayat.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              data-testid="reflective-mode-toggle"
              aria-checked={preferences.reflectiveMode}
              aria-label="Aktifkan Mode Reflektif jeda tadabbur 5 detik"
              onClick={() =>
                onChangePreferences({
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
        ) : (
          <div
            data-testid="kids-settings-parent-note"
            className="mt-4 rounded-xl border border-[#DCE5C8] bg-[#F5F9EE] px-3.5 py-3 text-xs leading-relaxed text-[#48634E] dark:border-[#293E30] dark:bg-[#111D16] dark:text-[#9CB3A1]"
          >
            Mode Anak mengaktifkan <strong>Harakat Lengkap</strong> dan{' '}
            <strong>Level Mudah (5 Hati)</strong> secara otomatis untuk 37 surat
            Juz 30. Pengaturan lanjutan dan cadangan JSON tersedia di Mode
            Simpel atau Mode Lengkap.
          </div>
        )}
      </section>

      {/* Right Column: Audio Murottal, Daily Target & JSON Data Backup */}
      <section
        aria-label={
          visibility.showAdvancedSettings
            ? 'Pengaturan Audio, Target, dan Cadangan Data'
            : 'Pengaturan Audio Murottal Anak'
        }
        className="rounded-2xl border border-[#D4E3D1] bg-white/95 p-5 shadow-[0_14px_34px_rgba(32,68,38,0.1)] sm:p-6 lg:col-span-5 dark:border-[#263B2F] dark:bg-[#16241C]/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.35)]"
      >
        <h2 className="font-display text-lg font-bold text-[#1A3321] sm:text-xl dark:text-[#ECF3EC]">
          {visibility.showAdvancedSettings
            ? 'Audio & Cadangan Data'
            : 'Audio Murottal Juz 30'}
        </h2>
        <p className="mt-0.5 text-xs text-[#546E58] dark:text-[#96AE9A]">
          {visibility.showDailyTarget
            ? 'Kelola murottal otomatis, target harian, dan ekspor/impor progres JSON.'
            : visibility.showAdvancedSettings
              ? 'Kelola murottal otomatis dan ekspor/impor cadangan progres JSON.'
              : 'Aktifkan bacaan otomatis agar anak terbiasa menyimak makhraj dan tajwid.'}
        </p>

        {/* Audio Auto-Play & Offline Cache */}
        <div className="mt-4 rounded-xl border border-[#DCE5C8] bg-[#F5F9EE] p-3.5 dark:border-[#293E30] dark:bg-[#111D16]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                <Volume2
                  className="h-3.5 w-3.5 shrink-0 text-[#3D7F22] dark:text-[#7AD458]"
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
                onChangePreferences({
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
              Cache audio offline: <strong>{cachedCount} ayat</strong>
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

        {/* Daily Target Quick Config (Mode Lengkap) & Backup (Adult modes) */}
        {visibility.showDailyTarget && (
          <div className="mt-4">
            <DailyTargetCard
              config={progress.dailyTarget}
              activity={progress.dailyActivity}
              onSaveTarget={onUpdateDailyTarget}
            />
          </div>
        )}

        {visibility.showAdvancedSettings && (
          <ProgressBackupCard
            progress={progress}
            preferences={preferences}
            onImportBackup={onImportBackup}
          />
        )}
      </section>
    </div>
  );
}
