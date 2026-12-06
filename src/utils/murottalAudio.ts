/**
 * On-demand Murottal audio streaming with per-ayah browser Cache API persistence.
 * Streams lightweight 64kbps MP3 files from public Quran audio CDNs (zero API quota)
 * and automatically caches each played ayah locally for instant offline replay.
 */

export const MUROTTAL_CACHE_NAME = 'murottal-audio-cache-v1';
export const MUROTTAL_RECITER_NAME = 'Syekh Mishary Alafasy (64 kbps)';

export type MurottalPlaybackStatus = 'idle' | 'loading' | 'playing' | 'error';

export interface MurottalPlayOptions {
  /** Optional short-clip cap in seconds (e.g. 8s for Tebak Murottal listening mode) */
  maxDurationSec?: number | null;
  /** Playback speed multiplier (clamped 0.75..1.25, default 1.0) */
  playbackRate?: number;
}

export interface MurottalStateSnapshot {
  activeKey: string | null;
  status: MurottalPlaybackStatus;
  fromCache: boolean;
  errorMessage: string | null;
  currentTime: number;
  duration: number;
  clipLimitSec: number | null;
  playbackRate: number;
}

export function makeAyahAudioKey(surahNumber: number, ayahNumber: number): string {
  const s = String(Math.max(1, Math.min(114, Math.floor(surahNumber)))).padStart(3, '0');
  const a = String(Math.max(1, Math.min(286, Math.floor(ayahNumber)))).padStart(3, '0');
  return `${s}${a}`;
}

export function getMurottalAudioUrls(
  surahNumber: number,
  ayahNumber: number
): string[] {
  const code = makeAyahAudioKey(surahNumber, ayahNumber);
  return [
    `https://everyayah.com/data/Alafasy_64kbps/${code}.mp3`,
    `https://verses.quran.com/Alafasy/mp3/${code}.mp3`,
  ];
}

export async function getCachedMurottalCount(): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  try {
    const cache = await caches.open(MUROTTAL_CACHE_NAME);
    const keys = await cache.keys();
    return keys.length;
  } catch {
    return 0;
  }
}

export async function isAyahAudioCached(
  surahNumber: number,
  ayahNumber: number
): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(MUROTTAL_CACHE_NAME);
    const urls = getMurottalAudioUrls(surahNumber, ayahNumber);
    for (const url of urls) {
      const match = await cache.match(url);
      if (match) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function clearMurottalCache(): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    await caches.delete(MUROTTAL_CACHE_NAME);
  } catch {
    // Ignore cache deletion failures
  }
}

type Listener = (snapshot: MurottalStateSnapshot) => void;

class MurottalAudioPlayer {
  private audio: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private requestNonce = 0;
  private listeners = new Set<Listener>();
  private state: MurottalStateSnapshot = {
    activeKey: null,
    status: 'idle',
    fromCache: false,
    errorMessage: null,
    currentTime: 0,
    duration: 0,
    clipLimitSec: null,
    playbackRate: 1,
  };

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): MurottalStateSnapshot {
    return this.state;
  }

  private emit(next: MurottalStateSnapshot) {
    this.state = next;
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private cleanupAudio() {
    if (this.audio) {
      this.audio.pause();
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio.ontimeupdate = null;
      this.audio.onloadedmetadata = null;
      this.audio.src = '';
      this.audio = null;
    }
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
  }

  stop() {
    this.requestNonce += 1;
    this.cleanupAudio();
    this.emit({
      activeKey: null,
      status: 'idle',
      fromCache: false,
      errorMessage: null,
      currentTime: 0,
      duration: 0,
      clipLimitSec: null,
      playbackRate: 1,
    });
  }

  async togglePlayAyah(
    surahNumber: number,
    ayahNumber: number,
    options?: MurottalPlayOptions
  ): Promise<void> {
    const key = makeAyahAudioKey(surahNumber, ayahNumber);
    if (
      this.state.activeKey === key &&
      (this.state.status === 'playing' || this.state.status === 'loading')
    ) {
      this.stop();
      return;
    }
    await this.playAyah(surahNumber, ayahNumber, options);
  }

  async playClip(
    surahNumber: number,
    ayahNumber: number,
    options?: MurottalPlayOptions
  ): Promise<void> {
    await this.playAyah(surahNumber, ayahNumber, options);
  }

  async playAyah(
    surahNumber: number,
    ayahNumber: number,
    options?: MurottalPlayOptions
  ): Promise<void> {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;

    const clipLimitSec =
      typeof options?.maxDurationSec === 'number' &&
      Number.isFinite(options.maxDurationSec) &&
      options.maxDurationSec > 0
        ? options.maxDurationSec
        : null;
    const playbackRate =
      typeof options?.playbackRate === 'number' &&
      Number.isFinite(options.playbackRate)
        ? Math.max(0.75, Math.min(1.25, options.playbackRate))
        : 1;

    const key = makeAyahAudioKey(surahNumber, ayahNumber);
    this.requestNonce += 1;
    const currentNonce = this.requestNonce;
    this.cleanupAudio();

    this.emit({
      activeKey: key,
      status: 'loading',
      fromCache: false,
      errorMessage: null,
      currentTime: 0,
      duration: 0,
      clipLimitSec,
      playbackRate,
    });

    const urls = getMurottalAudioUrls(surahNumber, ayahNumber);
    let playbackUrl: string | null = null;
    let isObjectUrl = false;
    let fromCache = false;

    // 1. Try browser Cache API first for instant offline playback
    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(MUROTTAL_CACHE_NAME);
        for (const url of urls) {
          const cached = await cache.match(url);
          if (cached) {
            const blob = await cached.blob();
            playbackUrl = URL.createObjectURL(blob);
            isObjectUrl = true;
            fromCache = true;
            break;
          }
        }

        // 2. If not cached yet, fetch & store into Cache API
        if (!playbackUrl) {
          for (const url of urls) {
            try {
              const res = await fetch(url, { mode: 'cors' });
              if (res.ok) {
                const clone = res.clone();
                const blob = await res.blob();
                if (blob.size > 0) {
                  void cache.put(url, clone).catch(() => {});
                  playbackUrl = URL.createObjectURL(blob);
                  isObjectUrl = true;
                  fromCache = false;
                  break;
                }
              }
            } catch {
              // Try next CDN URL or fall back to direct <audio> streaming
            }
          }
        }
      } catch {
        // Cache API unavailable; fall back to direct streaming below
      }
    }

    if (currentNonce !== this.requestNonce) {
      if (isObjectUrl && playbackUrl) URL.revokeObjectURL(playbackUrl);
      return;
    }

    // 3. Fallback: direct streaming URL (Service Worker runtimeCaching still caches it)
    const finalSrc = playbackUrl ?? urls[0];
    if (isObjectUrl && playbackUrl) {
      this.activeObjectUrl = playbackUrl;
    }

    const playWithUrl = (src: string, fallbackUrl?: string) => {
      const audio = new Audio(src);
      audio.preload = 'auto';
      audio.playbackRate = playbackRate;
      this.audio = audio;

      audio.onloadedmetadata = () => {
        if (currentNonce !== this.requestNonce) return;
        const rawDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
        const effectiveDuration =
          clipLimitSec !== null && rawDuration > 0
            ? Math.min(rawDuration, clipLimitSec)
            : rawDuration;
        this.emit({
          ...this.state,
          duration: effectiveDuration,
        });
      };

      audio.ontimeupdate = () => {
        if (currentNonce !== this.requestNonce) return;
        const nowTime = audio.currentTime || 0;
        const rawDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
        const effectiveDuration =
          clipLimitSec !== null && rawDuration > 0
            ? Math.min(rawDuration, clipLimitSec)
            : clipLimitSec ?? rawDuration;

        if (clipLimitSec !== null && nowTime >= clipLimitSec) {
          this.cleanupAudio();
          this.emit({
            activeKey: null,
            status: 'idle',
            fromCache,
            errorMessage: null,
            currentTime: 0,
            duration: effectiveDuration,
            clipLimitSec,
            playbackRate,
          });
          return;
        }

        this.emit({
          ...this.state,
          currentTime: nowTime,
          duration: effectiveDuration,
        });
      };

      audio.onended = () => {
        if (currentNonce !== this.requestNonce) return;
        this.cleanupAudio();
        this.emit({
          activeKey: null,
          status: 'idle',
          fromCache: false,
          errorMessage: null,
          currentTime: 0,
          duration: 0,
          clipLimitSec,
          playbackRate,
        });
      };

      audio.onerror = () => {
        if (currentNonce !== this.requestNonce) return;
        if (fallbackUrl) {
          this.cleanupAudio();
          playWithUrl(fallbackUrl);
          return;
        }
        this.cleanupAudio();
        this.emit({
          activeKey: key,
          status: 'error',
          fromCache: false,
          errorMessage:
            'Audio murottal belum dapat diputar (periksa koneksi internet).',
          currentTime: 0,
          duration: 0,
          clipLimitSec,
          playbackRate,
        });
      };

      audio
        .play()
        .then(() => {
          if (currentNonce !== this.requestNonce) return;
          const rawDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
          const effectiveDuration =
            clipLimitSec !== null && rawDuration > 0
              ? Math.min(rawDuration, clipLimitSec)
              : rawDuration;
          this.emit({
            activeKey: key,
            status: 'playing',
            fromCache,
            errorMessage: null,
            currentTime: audio.currentTime || 0,
            duration: effectiveDuration,
            clipLimitSec,
            playbackRate,
          });
        })
        .catch((err: unknown) => {
          if (currentNonce !== this.requestNonce) return;
          const isAutoplayBlocked =
            err instanceof Error && err.name === 'NotAllowedError';
          if (isAutoplayBlocked) {
            this.cleanupAudio();
            this.emit({
              activeKey: null,
              status: 'idle',
              fromCache,
              errorMessage: null,
              currentTime: 0,
              duration: 0,
              clipLimitSec,
              playbackRate,
            });
            return;
          }
          if (fallbackUrl) {
            this.cleanupAudio();
            playWithUrl(fallbackUrl);
            return;
          }
          this.cleanupAudio();
          this.emit({
            activeKey: key,
            status: 'error',
            fromCache: false,
            errorMessage:
              'Audio murottal belum dapat diputar (periksa koneksi internet).',
            currentTime: 0,
            duration: 0,
            clipLimitSec,
            playbackRate,
          });
        });
    };

    playWithUrl(finalSrc, !isObjectUrl ? urls[1] : undefined);
  }
}

export const murottalPlayer = new MurottalAudioPlayer();
