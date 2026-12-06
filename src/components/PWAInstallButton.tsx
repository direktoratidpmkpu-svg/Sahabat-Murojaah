import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#B8D8AB] bg-[#EFF8EA] px-3 py-1.5 text-xs font-bold text-[#275A16] shadow-2xs transition-colors hover:border-[#4E9626] hover:bg-[#E1F3D8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] dark:border-[#2F4F36] dark:bg-[#1C3223] dark:text-[#9BE382] dark:hover:bg-[#24402D]"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Pasang Aplikasi</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#B8D8AB] bg-[#EFF8EA] px-3 py-1.5 text-xs font-bold text-[#275A16] shadow-2xs transition-colors hover:border-[#4E9626] hover:bg-[#E1F3D8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7F22] dark:border-[#2F4F36] dark:bg-[#1C3223] dark:text-[#9BE382] dark:hover:bg-[#24402D]"
        >
          <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Pasang di HP</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#15281B]/55 p-4 backdrop-blur-xs"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#D4E3D1] bg-[#FDFBF2] p-5 shadow-2xl dark:border-[#2C4535] dark:bg-[#16241C]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3
                    id="ios-install-title"
                    className="font-display text-lg font-extrabold text-[#1A3321] dark:text-[#ECF3EC]"
                  >
                    Pasang di iPhone / iPad
                  </h3>
                  <p className="mt-0.5 text-xs text-[#546E58] dark:text-[#96AE9A]">
                    Buka Sahabat Murojaah langsung dari layar utama seperti aplikasi ponsel.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup panduan pemasangan"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#4E6954] hover:bg-[#EEF3E8] hover:text-[#1A3321] dark:text-[#96AE9A] dark:hover:bg-[#23372B] dark:hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-4 space-y-2.5 text-sm text-[#2C4633] dark:text-[#C5D8C8]">
                <li className="flex items-start gap-2.5 rounded-xl bg-[#F4F8EE] p-3 dark:bg-[#111E16]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#3D7F22] text-xs font-bold text-white">
                    1
                  </span>
                  <span>
                    Ketuk tombol{' '}
                    <strong className="inline-flex items-center gap-1 font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                      Bagikan <Share className="inline h-3.5 w-3.5" aria-hidden="true" />
                    </strong>{' '}
                    di bilah bawah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl bg-[#F4F8EE] p-3 dark:bg-[#111E16]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#3D7F22] text-xs font-bold text-white">
                    2
                  </span>
                  <span>
                    Gulir ke bawah lalu pilih{' '}
                    <strong className="font-bold text-[#1A3321] dark:text-[#ECF3EC]">
                      Tambahkan ke Layar Utama
                    </strong>{' '}
                    (Add to Home Screen).
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#3D7F22] px-4 py-2.5 text-sm font-bold text-white shadow-[0_2px_0_#295915] hover:bg-[#336D1B]"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
