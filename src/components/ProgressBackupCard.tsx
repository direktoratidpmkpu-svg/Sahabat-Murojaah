import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  Upload,
} from 'lucide-react';
import type { DisplayPreferences } from '../utils/arabicDisplay';
import {
  formatBackupDate,
  getBackupFilename,
  parseProgressBackup,
  serializeProgressBackup,
  summarizeProgressBackup,
  triggerJsonDownload,
  type ProgressBackupSummary,
} from '../utils/progressBackup';
import type { ProgressStore } from '../utils/progressStorage';

interface ProgressBackupCardProps {
  progress: ProgressStore;
  preferences: DisplayPreferences;
  onImportBackup: (
    nextProgress: ProgressStore,
    nextPreferences?: DisplayPreferences
  ) => void;
}

interface PendingImportState {
  filename: string;
  exportedAt: string | null;
  progress: ProgressStore;
  preferences?: DisplayPreferences;
  summary: ProgressBackupSummary;
}

export function ProgressBackupCard({
  progress,
  preferences,
  onImportBackup,
}: ProgressBackupCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] =
    useState<PendingImportState | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const currentSummary = summarizeProgressBackup(progress);

  const handleExport = () => {
    const filename = getBackupFilename();
    const json = serializeProgressBackup(progress, preferences);
    triggerJsonDownload(filename, json);
    setErrorMessage(null);
    setPendingImport(null);
    setStatusMessage(`Cadangan berhasil diunduh: ${filename}`);
  };

  const handlePickFile = () => {
    setErrorMessage(null);
    setStatusMessage(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseProgressBackup(text);
      if (!result.ok) {
        setPendingImport(null);
        setStatusMessage(null);
        setErrorMessage(result.error);
        return;
      }

      setErrorMessage(null);
      setStatusMessage(null);
      setPendingImport({
        filename: file.name,
        exportedAt: result.exportedAt,
        progress: result.progress,
        preferences: result.preferences,
        summary: result.summary,
      });
    } catch {
      setPendingImport(null);
      setStatusMessage(null);
      setErrorMessage('Gagal membaca file yang dipilih. Silakan coba lagi.');
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    onImportBackup(pendingImport.progress, pendingImport.preferences);
    setPendingImport(null);
    setErrorMessage(null);
    setStatusMessage(
      'Progres berhasil dipulihkan dari cadangan JSON. Streak, lencana, dan statistik telah diperbarui.'
    );
  };

  const handleCancelImport = () => {
    setPendingImport(null);
    setErrorMessage(null);
  };

  const pendingDateLabel = pendingImport
    ? formatBackupDate(pendingImport.exportedAt)
    : null;

  return (
    <div
      data-testid="progress-backup-section"
      className="mt-4 rounded-xl border border-[#DCE5C8] bg-[#F5F9EE] p-3.5 dark:border-[#293E30] dark:bg-[#111D16]"
    >
      <div className="flex items-start gap-2">
        <Database
          className="mt-0.5 h-4 w-4 shrink-0 text-[#3D7F22] dark:text-[#7AD458]"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-[#1A3321] dark:text-[#ECF3EC]">
            Cadangan & Pulihkan Progres (JSON)
          </div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#546E58] dark:text-[#96AE9A]">
            Ekspor atau impor streak, lencana, statistik hafalan, penanda bacaan,
            dan rencana belajar Anda agar aman saat berpindah perangkat.
          </p>
        </div>
      </div>

      {/* Live summary of current device progress */}
      <div
        data-testid="backup-current-summary"
        className="mt-2.5 rounded-lg border border-[#E0E9D4] bg-white/80 px-2.5 py-2 text-[11px] font-semibold text-[#3C5841] tabular-nums dark:border-[#22362A] dark:bg-[#16241C] dark:text-[#B4CBB8]"
      >
        Saat ini: Streak {currentSummary.dailyStreak} hari ·{' '}
        {currentSummary.masteredSurahs} surat · {currentSummary.unlockedBadges}{' '}
        lencana · {currentSummary.totalVersesCompleted.toLocaleString('id-ID')}{' '}
        ayat
      </div>

      {/* Export / Import buttons */}
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="export-progress-btn"
          onClick={handleExport}
          className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#B8D7AE] bg-white px-3 py-1.5 text-xs font-bold text-[#2D6A1A] transition-colors hover:border-[#4E9626] hover:bg-[#EFF8EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] dark:border-[#2F4F39] dark:bg-[#192B20] dark:text-[#9BE382] dark:hover:border-[#6CC24A] dark:hover:bg-[#203628]"
        >
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Ekspor JSON</span>
        </button>

        <button
          type="button"
          data-testid="import-progress-btn"
          onClick={handlePickFile}
          className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D4DFD2] bg-white px-3 py-1.5 text-xs font-bold text-[#27472C] transition-colors hover:border-[#6BB242] hover:bg-[#F3FAF0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] dark:border-[#2C4535] dark:bg-[#19281F] dark:text-[#D9EAD8] dark:hover:border-[#57AE34] dark:hover:bg-[#22362A]"
        >
          <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Impor JSON</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          aria-label="Pilih file cadangan progres JSON"
          data-testid="import-progress-input"
          onChange={(e) => void handleFileChange(e)}
          className="sr-only"
        />
      </div>

      {/* Inline error feedback */}
      {errorMessage && (
        <div
          role="alert"
          data-testid="backup-error"
          className="mt-2.5 flex items-start gap-2 rounded-lg border border-[#F3C6C6] bg-[#FFF5F5] px-2.5 py-2 text-[11px] font-semibold text-[#A61E1E] dark:border-[#5C2626] dark:bg-[#2A1515] dark:text-[#FCA5A5]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Inline import preview & confirmation */}
      {pendingImport && (
        <div
          data-testid="import-preview-card"
          className="mt-2.5 rounded-lg border border-[#E0C88F] bg-[#FFFBF0] p-3 text-[11px] dark:border-[#5C4A22] dark:bg-[#221D12]"
        >
          <div className="font-bold text-[#6E4500] dark:text-[#FCD34D]">
            Konfirmasi Impor: {pendingImport.filename}
          </div>
          {pendingDateLabel && (
            <div className="mt-0.5 text-[10px] text-[#7D6130] dark:text-[#D6B87A]">
              Diekspor {pendingDateLabel}
            </div>
          )}
          <div className="mt-1.5 font-semibold text-[#3C4F3E] tabular-nums dark:text-[#DCE8DD]">
            Streak {pendingImport.summary.dailyStreak} hari ·{' '}
            {pendingImport.summary.masteredSurahs} surat ·{' '}
            {pendingImport.summary.unlockedBadges} lencana ·{' '}
            {pendingImport.summary.totalVersesCompleted.toLocaleString('id-ID')}{' '}
            ayat
          </div>
          <p className="mt-1 text-[10px] text-[#6F5C38] dark:text-[#C5AE7E]">
            Progres saat ini di perangkat ini akan diganti dengan isi file
            cadangan ini.
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              data-testid="confirm-import-btn"
              onClick={handleConfirmImport}
              className="inline-flex min-h-[34px] flex-1 cursor-pointer items-center justify-center rounded-lg bg-[#3D7F22] px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-[#336D1B] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3D7F22]"
            >
              Terapkan Cadangan
            </button>
            <button
              type="button"
              data-testid="cancel-import-btn"
              onClick={handleCancelImport}
              className="inline-flex min-h-[34px] cursor-pointer items-center justify-center rounded-lg border border-[#D4CFC0] bg-white px-3 py-1 text-xs font-bold text-[#4A5B4D] transition-colors hover:bg-[#F3EFE4] dark:border-[#3D4B3F] dark:bg-[#19281F] dark:text-[#C7D8C9] dark:hover:bg-[#23372B]"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Inline success notice */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          data-testid="backup-success"
          className="mt-2.5 flex items-start gap-2 rounded-lg border border-[#BFE0B6] bg-[#EFF9EC] px-2.5 py-2 text-[11px] font-semibold text-[#245A15] dark:border-[#2B4E34] dark:bg-[#15291C] dark:text-[#9BE382]"
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}
    </div>
  );
}
