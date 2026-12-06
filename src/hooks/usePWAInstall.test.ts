import test from 'node:test';
import assert from 'node:assert/strict';
import { detectIsIOS } from './usePWAInstall';

test('detectIsIOS recognizes iPhone, iPad, and iPod user agents', () => {
  assert.equal(
    detectIsIOS(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15'
    ),
    true
  );
  assert.equal(
    detectIsIOS(
      'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15'
    ),
    true
  );
  assert.equal(
    detectIsIOS(
      'Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0 like Mac OS X)'
    ),
    true
  );
});

test('detectIsIOS returns false for Android and desktop user agents', () => {
  assert.equal(
    detectIsIOS(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36'
    ),
    false
  );
  assert.equal(
    detectIsIOS(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36'
    ),
    false
  );
});
