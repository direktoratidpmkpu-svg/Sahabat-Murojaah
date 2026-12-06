import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildVerseReflection,
  REFLECTIVE_PAUSE_MS,
  REFLECTIVE_PAUSE_SECONDS,
  shouldTriggerReflectivePause,
} from './verseReflection';

test('reflective pause constants enforce a 5-second reflection window', () => {
  assert.equal(REFLECTIVE_PAUSE_SECONDS, 5);
  assert.equal(REFLECTIVE_PAUSE_MS, 5000);
});

test('shouldTriggerReflectivePause triggers only when reflectiveMode is enabled and a verse completes', () => {
  assert.equal(shouldTriggerReflectivePause(true, 'ayah-complete'), true);
  assert.equal(shouldTriggerReflectivePause(false, 'ayah-complete'), false);
  assert.equal(shouldTriggerReflectivePause(true, 'correct'), false);
  assert.equal(shouldTriggerReflectivePause(true, 'wrong'), false);
  assert.equal(shouldTriggerReflectivePause(true, 'hint'), false);
  assert.equal(shouldTriggerReflectivePause(true, undefined), false);
});

test('buildVerseReflection prioritizes curated scholar-referenced tadabbur for matching verses', () => {
  const fromDailyCatalog = buildVerseReflection(94, 'Ash-Sharh', {
    numberInSurah: 5,
    text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    translationId: 'Maka sesungguhnya beserta kesulitan ada kemudahan,',
  });

  assert.equal(fromDailyCatalog.sourceType, 'curated');
  assert.equal(fromDailyCatalog.theme, 'Kemudahan Bersama Kesulitan');
  assert.ok(fromDailyCatalog.tadabburPoint.includes('ma‘a'));
  assert.ok(fromDailyCatalog.kemenagUrl.includes('/surah/94?from=5&to=5'));

  const fromCoreSurahDict = buildVerseReflection(90, 'Al-Balad', {
    numberInSurah: 1,
    text: 'لَا أُقْسِمُ بِهَٰذَا الْبَلَدِ',
    translationId: 'Aku bersumpah dengan negeri ini (Mekah),',
  });

  assert.equal(fromCoreSurahDict.sourceType, 'curated');
  assert.ok(fromCoreSurahDict.theme.includes('Makkah'));
  assert.ok(fromCoreSurahDict.referenceLabel.includes('Al-Balad: 1'));
});

test('buildVerseReflection produces contextual thematic tadabbur and graceful fallback for any verse', () => {
  const contextual = buildVerseReflection(2, 'Al-Baqarah', {
    numberInSurah: 153,
    text: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    translationId:
      'Wahai orang-orang yang beriman, mohonlah pertolongan dengan sabar dan salat.',
  });

  assert.equal(contextual.sourceType, 'contextual');
  assert.equal(contextual.theme, 'Buah Indah dari Kesabaran');
  assert.ok(contextual.tadabburPoint.toLowerCase().includes('kesabaran'));

  const fallback = buildVerseReflection(80, 'Abasa', {
    numberInSurah: 1,
    text: 'عَبَسَ وَتَوَلَّىٰ',
    translationId: 'Dia (Muhammad) berwajah masam dan berpaling,',
  });

  assert.equal(fallback.sourceType, 'translation');
  assert.equal(
    fallback.translationId,
    'Dia (Muhammad) berwajah masam dan berpaling,'
  );
  assert.ok(fallback.theme.includes('Abasa'));
  assert.ok(fallback.tadabburPoint.length > 20);
});
