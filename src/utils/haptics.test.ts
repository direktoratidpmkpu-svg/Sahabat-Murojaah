import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HAPTIC_PATTERNS,
  HapticsController,
  type HapticPattern,
} from './haptics';

test('HapticsController triggers distinct patterns for correct, mistake, ayah complete, hint, victory, and gameover', () => {
  const calls: HapticPattern[] = [];
  const controller = new HapticsController((pattern) => {
    calls.push(pattern);
    return true;
  });

  assert.equal(controller.isSupported(), true);
  assert.equal(controller.vibrateCorrect(), true);
  assert.equal(controller.vibrateWrong(), true);
  assert.equal(controller.vibrateAyahComplete(), true);
  assert.equal(controller.vibrateHint(), true);
  assert.equal(controller.vibrateVictory(), true);
  assert.equal(controller.vibrateGameOver(), true);

  assert.deepEqual(calls, [
    HAPTIC_PATTERNS.correct,
    HAPTIC_PATTERNS.wrong,
    HAPTIC_PATTERNS.ayahComplete,
    HAPTIC_PATTERNS.hint,
    HAPTIC_PATTERNS.victory,
    HAPTIC_PATTERNS.gameOver,
  ]);
});

test('HapticsController respects enabled toggle and gracefully handles errors or missing API', () => {
  const calls: HapticPattern[] = [];
  const controller = new HapticsController((pattern) => {
    calls.push(pattern);
    return true;
  });

  controller.setEnabled(false);
  assert.equal(controller.isEnabled(), false);
  assert.equal(controller.vibrateCorrect(), false);
  assert.equal(calls.length, 0);

  const throwingController = new HapticsController(() => {
    throw new Error('Blocked by browser policy');
  });
  assert.equal(throwingController.vibrateWrong(), false);

  // Default controller in Node environment without navigator.vibrate fails gracefully
  const defaultController = new HapticsController();
  assert.equal(defaultController.vibrateAyahComplete(), false);
});
