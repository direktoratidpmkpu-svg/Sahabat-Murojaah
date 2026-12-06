class SoundFxController {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  setMuted(value: boolean) {
    this.muted = value;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak: number = 0.09,
    delay: number = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCorrect(streak: number = 1) {
    const pitchBoost = Math.min(streak - 1, 8) * 18;
    this.playTone(523.25 + pitchBoost, 0.14, 'triangle', 0.08, 0);
    this.playTone(659.25 + pitchBoost, 0.16, 'sine', 0.07, 0.055);
  }

  playAyahComplete() {
    this.playTone(523.25, 0.16, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.08, 0.07);
    this.playTone(783.99, 0.28, 'sine', 0.09, 0.14);
  }

  playWrong() {
    this.playTone(230, 0.16, 'sawtooth', 0.05, 0);
    this.playTone(175, 0.22, 'triangle', 0.06, 0.07);
  }

  playHint() {
    this.playTone(698.46, 0.12, 'sine', 0.07, 0);
    this.playTone(880, 0.16, 'sine', 0.06, 0.06);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.32, 'triangle', 0.09, idx * 0.085);
    });
  }

  playGameOver() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.25, 'triangle', 0.07, idx * 0.1);
    });
  }
}

export const soundFx = new SoundFxController();
