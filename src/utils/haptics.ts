export type HapticPattern = number | number[];

export type VibrateFn = (pattern: HapticPattern) => boolean;

export const HAPTIC_PATTERNS = {
  correct: 14,
  ayahComplete: [18, 45, 28] as number[],
  wrong: [35, 35, 35] as number[],
  hint: 10,
  victory: [20, 45, 25, 45, 45] as number[],
  gameOver: [50, 50, 70] as number[],
} as const;

export class HapticsController {
  private enabled: boolean = true;
  private customVibrate?: VibrateFn;

  constructor(customVibrate?: VibrateFn) {
    this.customVibrate = customVibrate;
  }

  isSupported(): boolean {
    if (this.customVibrate) return true;
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    );
  }

  setEnabled(value: boolean) {
    this.enabled = value;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  trigger(pattern: HapticPattern): boolean {
    if (!this.enabled) return false;
    try {
      if (this.customVibrate) {
        return Boolean(this.customVibrate(pattern));
      }
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.vibrate === 'function'
      ) {
        return Boolean(navigator.vibrate(pattern));
      }
      return false;
    } catch {
      return false;
    }
  }

  vibrateCorrect(): boolean {
    return this.trigger(HAPTIC_PATTERNS.correct);
  }

  vibrateAyahComplete(): boolean {
    return this.trigger([...HAPTIC_PATTERNS.ayahComplete]);
  }

  vibrateWrong(): boolean {
    return this.trigger([...HAPTIC_PATTERNS.wrong]);
  }

  vibrateHint(): boolean {
    return this.trigger(HAPTIC_PATTERNS.hint);
  }

  vibrateVictory(): boolean {
    return this.trigger([...HAPTIC_PATTERNS.victory]);
  }

  vibrateGameOver(): boolean {
    return this.trigger([...HAPTIC_PATTERNS.gameOver]);
  }
}

export const haptics = new HapticsController();
