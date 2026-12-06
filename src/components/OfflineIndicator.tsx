import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-indicator"
      className="fixed bottom-3 left-3 right-3 z-50 mx-auto flex max-w-md items-center justify-center gap-2 rounded-xl border border-[#E6B85C] bg-[#9A5B00] px-3.5 py-2 text-xs font-semibold text-white shadow-lg sm:right-auto sm:mx-0"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Mode Offline · Surat Juz 30, Al-Fatihah &amp; Al-Mulk tetap siap dimainkan.</span>
    </div>
  );
}
