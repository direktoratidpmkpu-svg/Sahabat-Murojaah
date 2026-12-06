import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLEAN_STREAK_TO_MASTER,
  getSortedMistakes,
  MAX_MISTAKE_RECORDS,
  normalizeMistakeBank,
  recordCleanAyahCompletion,
  recordMistakeEntry,
  removeMistakeEntry,
} from './mistakeBank';

test('recordMistakeEntry increments count, resets masteredStreak, and sorts by frequency', () => {
  let bank = {};
  bank = recordMistakeEntry(
    bank,
    {
      surahNumber: 90,
      surahNameLatin: 'Al-Balad',
      ayahNumber: 4,
      arabicText: 'لَقَدْ خَلَقْنَا الْإِنْسَانَ فِي كَبَدٍ',
    },
    1000
  );
  bank = recordMistakeEntry(
    bank,
    {
      surahNumber: 112,
      surahNameLatin: 'Al-Ikhlaas',
      ayahNumber: 3,
      arabicText: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
    },
    2000
  );
  bank = recordMistakeEntry(
    bank,
    {
      surahNumber: 90,
      surahNameLatin: 'Al-Balad',
      ayahNumber: 4,
      arabicText: 'لَقَدْ خَلَقْنَا الْإِنْسَانَ فِي كَبَدٍ',
    },
    3000
  );

  const sorted = getSortedMistakes(bank);
  assert.equal(sorted.length, 2);
  assert.equal(sorted[0].key, '90:4');
  assert.equal(sorted[0].mistakeCount, 2);
  assert.equal(sorted[1].key, '112:3');
  assert.equal(sorted[1].mistakeCount, 1);
});

test('recordCleanAyahCompletion removes entry after CLEAN_STREAK_TO_MASTER clean runs', () => {
  let bank = recordMistakeEntry(
    {},
    {
      surahNumber: 90,
      surahNameLatin: 'Al-Balad',
      ayahNumber: 1,
      arabicText: 'لَا أُقْسِمُ بِهَٰذَا الْبَلَدِ',
    },
    1000
  );

  assert.equal(CLEAN_STREAK_TO_MASTER, 2);
  bank = recordCleanAyahCompletion(bank, 90, 1);
  assert.equal(bank['90:1']?.masteredStreak, 1);

  bank = recordCleanAyahCompletion(bank, 90, 1);
  assert.equal(bank['90:1'], undefined);
});

test('removeMistakeEntry and normalizeMistakeBank handle invalid data and cap max records', () => {
  let bank = {};
  for (let i = 1; i <= MAX_MISTAKE_RECORDS + 5; i++) {
    bank = recordMistakeEntry(
      bank,
      {
        surahNumber: 2,
        surahNameLatin: 'Al-Baqara',
        ayahNumber: i,
        arabicText: 'ذَٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ',
      },
      i * 100
    );
  }
  assert.equal(Object.keys(bank).length, MAX_MISTAKE_RECORDS);

  const afterRemove = removeMistakeEntry(bank, 2, MAX_MISTAKE_RECORDS + 5);
  assert.equal(Object.keys(afterRemove).length, MAX_MISTAKE_RECORDS - 1);

  const normalized = normalizeMistakeBank({
    invalid: { surahNumber: 999, ayahNumber: 1 },
    valid: {
      surahNumber: 94,
      surahNameLatin: 'Ash-Sharh',
      ayahNumber: 5,
      arabicPreview: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
      mistakeCount: 3,
      masteredStreak: 1,
      lastMistakeAt: 5000,
    },
  });
  assert.equal(Object.keys(normalized).length, 1);
  assert.equal(normalized['94:5']?.mistakeCount, 3);
});
