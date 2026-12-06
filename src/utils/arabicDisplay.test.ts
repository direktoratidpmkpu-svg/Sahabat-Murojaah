import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PREFERENCES,
  formatArabicForDisplay,
  formatAutoThemeStatus,
  getArabicFontScale,
  getEffectivePreferences,
  getInterfaceVisibility,
  getMsUntilNextThemeTransition,
  getMushafStyleConfig,
  getSessionVisibility,
  getThemeForLocalTime,
  INTERFACE_MODE_CONFIGS,
  INTERFACE_MODE_LIST,
  normalizePreferences,
  resolveGameModeForInterface,
  resolveJuzForInterface,
  resolveLevelForInterface,
  resolveMurottalScopeForInterface,
  resolveThemeMode,
} from './arabicDisplay';

test('default preferences start in Full Mode with Uthmani style and Focus/Zen/Reflective modes off', () => {
  assert.equal(DEFAULT_PREFERENCES.interfaceMode, 'full');
  assert.equal(DEFAULT_PREFERENCES.mushafStyle, 'uthmani');
  assert.equal(DEFAULT_PREFERENCES.focusMode, false);
  assert.equal(DEFAULT_PREFERENCES.zenMode, false);
  assert.equal(DEFAULT_PREFERENCES.reflectiveMode, false);
  assert.equal(normalizePreferences(null).interfaceMode, 'full');
  assert.equal(normalizePreferences(null).mushafStyle, 'uthmani');
  assert.equal(normalizePreferences(null).focusMode, false);
  assert.equal(normalizePreferences(null).zenMode, false);
  assert.equal(normalizePreferences(null).reflectiveMode, false);
  assert.equal(normalizePreferences({}).interfaceMode, 'full');
  assert.equal(normalizePreferences({}).mushafStyle, 'uthmani');
  assert.equal(normalizePreferences({}).focusMode, false);
  assert.equal(normalizePreferences({}).zenMode, false);
  assert.equal(normalizePreferences({}).reflectiveMode, false);
});

test('normalizePreferences preserves valid interfaceMode, mushafStyle, focusMode, zenMode, and reflectiveMode and falls back safely', () => {
  const custom = normalizePreferences({
    interfaceMode: 'simple',
    mushafStyle: 'indopak',
    focusMode: true,
    zenMode: true,
    reflectiveMode: true,
  });
  assert.equal(custom.interfaceMode, 'simple');
  assert.equal(custom.mushafStyle, 'indopak');
  assert.equal(custom.focusMode, true);
  assert.equal(custom.zenMode, true);
  assert.equal(custom.reflectiveMode, true);

  assert.equal(
    normalizePreferences({
      interfaceMode: 'full',
      mushafStyle: 'uthmani',
      focusMode: false,
      reflectiveMode: false,
    }).mushafStyle,
    'uthmani'
  );
  assert.equal(normalizePreferences({ interfaceMode: 'kids' }).interfaceMode, 'kids');
  assert.deepEqual(INTERFACE_MODE_LIST, ['simple', 'kids', 'full']);
  assert.equal(INTERFACE_MODE_CONFIGS.kids.juzScope, 'juz30');
  assert.equal(INTERFACE_MODE_CONFIGS.kids.lockedLevel, 1);
  assert.equal(INTERFACE_MODE_CONFIGS.simple.juzScope, 'all');
  assert.equal(INTERFACE_MODE_CONFIGS.full.juzScope, 'all');

  assert.equal(
    normalizePreferences({ interfaceMode: 'unknown', mushafStyle: 'invalid' as never }).interfaceMode,
    'full'
  );
  assert.equal(
    normalizePreferences({ mushafStyle: 'invalid' as never }).mushafStyle,
    'uthmani'
  );
});

test('getMushafStyleConfig and formatArabicForDisplay differentiate Uthmani and Indo-Pak styles', () => {
  const uthmani = getMushafStyleConfig('uthmani');
  const indopak = getMushafStyleConfig('indopak');

  assert.equal(uthmani.fontClass, 'font-quran-uthmani');
  assert.equal(indopak.fontClass, 'font-quran-indopak');
  assert.notEqual(uthmani.surfaceClass, indopak.surfaceClass);
  assert.ok(indopak.bodyBorderClass.includes('border-double'));

  // Uthmani preserves Quranic headless-kha sukun (\u06E1) and Alef Wasla (\u0671)
  const sample = 'ٱلۡبَلَدِ';
  assert.equal(formatArabicForDisplay(sample, 'full', 'uthmani'), sample);

  // Indo-Pak converts Uthmani sukun (\u06E1) to standard semicircular sukun (\u0652) and Alef Wasla to Alef
  const formattedIndoPak = formatArabicForDisplay(sample, 'full', 'indopak');
  assert.equal(formattedIndoPak.includes('\u06E1'), false);
  assert.equal(formattedIndoPak.includes('\u0652'), true);
  assert.equal(formattedIndoPak.startsWith('ا'), true);

  // Font scales adjust gracefully for Indo-Pak Naskh proportions
  assert.notEqual(
    getArabicFontScale('md', 'uthmani').ruledRowHeight,
    getArabicFontScale('md', 'indopak').ruledRowHeight
  );
});

test('getInterfaceVisibility hides secondary modules in simple mode and hides streaks/badges in focus mode', () => {
  const simple = getInterfaceVisibility('simple');
  assert.equal(simple.showDailyVerseBanner, false);
  assert.equal(simple.showTimeAttackMode, false);
  assert.equal(simple.showDailyStreak, false);
  assert.equal(simple.showDailyTarget, false);
  assert.equal(simple.showMistakeBank, false);
  assert.equal(simple.showGlobalProgress, false);
  assert.equal(simple.showWeeklyChart, false);
  assert.equal(simple.showAchievements, false);

  const full = getInterfaceVisibility('full', false);
  assert.equal(full.showDailyVerseBanner, true);
  assert.equal(full.showTimeAttackMode, true);
  assert.equal(full.showDailyStreak, true);
  assert.equal(full.showDailyTarget, true);
  assert.equal(full.showMistakeBank, true);
  assert.equal(full.showGlobalProgress, true);
  assert.equal(full.showWeeklyChart, true);
  assert.equal(full.showAchievements, true);

  const fullFocused = getInterfaceVisibility('full', true);
  assert.equal(fullFocused.showDailyStreak, false);
  assert.equal(fullFocused.showDailyTarget, false);
  assert.equal(fullFocused.showGlobalProgress, false);
  assert.equal(fullFocused.showWeeklyChart, false);
  assert.equal(fullFocused.showAchievements, false);
  assert.equal(fullFocused.showDailyVerseBanner, true);
  assert.equal(fullFocused.showMistakeBank, true);

  const kids = getInterfaceVisibility('kids', false);
  assert.equal(kids.juzScope, 'juz30');
  assert.equal(kids.showJuzSelector, false);
  assert.equal(kids.showKidsJuz30Hub, true);
  assert.equal(kids.showKidsProgressView, true);
  assert.equal(kids.showLevelSelector, false);
  assert.equal(kids.showReviewMistakesMode, false);
  assert.equal(kids.showSpacedRepetition, false);
  assert.equal(kids.showTimeAttackMode, false);
  assert.equal(kids.showDailyVerseBanner, false);
  assert.equal(kids.showDailyDua, true);
  assert.equal(kids.showDailyDzikir, true);
  assert.equal(kids.showAdvancedSettings, false);
  assert.equal(kids.showMistakeBank, false);
  assert.equal(kids.showStudyPlan, false);
});

test('getSessionVisibility hides non-essential session UI when Focus Mode or Zen Mode is active', () => {
  const normal = getSessionVisibility(false, false);
  assert.equal(normal.isZenMode, false);
  assert.equal(normal.showFullHud, true);
  assert.equal(normal.showHearts, true);
  assert.equal(normal.showProgressBar, true);
  assert.equal(normal.showScoreAndStreak, true);
  assert.equal(normal.showHudSecondaryButtons, true);
  assert.equal(normal.showMushafUtilityBar, true);
  assert.equal(normal.showSurahMetaBadges, true);
  assert.equal(normal.showHintButton, true);
  assert.equal(normal.showChoiceHeaderStrip, true);
  assert.equal(normal.showChoiceHotkeys, true);
  assert.equal(normal.showGamifiedFeedback, true);
  assert.equal(normal.showOutcomeAwards, true);

  const focused = getSessionVisibility(true, false);
  assert.equal(focused.isZenMode, false);
  assert.equal(focused.showFullHud, true);
  assert.equal(focused.showHearts, false);
  assert.equal(focused.showProgressBar, false);
  assert.equal(focused.showScoreAndStreak, false);
  assert.equal(focused.showHudSecondaryButtons, false);
  assert.equal(focused.showMushafUtilityBar, true);
  assert.equal(focused.showSurahMetaBadges, false);
  assert.equal(focused.showHintButton, true);
  assert.equal(focused.showChoiceHeaderStrip, true);
  assert.equal(focused.showChoiceHotkeys, false);
  assert.equal(focused.showGamifiedFeedback, false);
  assert.equal(focused.showOutcomeAwards, false);

  const zen = getSessionVisibility(false, true);
  assert.equal(zen.isZenMode, true);
  assert.equal(zen.showFullHud, false);
  assert.equal(zen.showHearts, false);
  assert.equal(zen.showProgressBar, false);
  assert.equal(zen.showScoreAndStreak, false);
  assert.equal(zen.showHudSecondaryButtons, false);
  assert.equal(zen.showMushafUtilityBar, false);
  assert.equal(zen.showSurahMetaBadges, false);
  assert.equal(zen.showHintButton, false);
  assert.equal(zen.showChoiceHeaderStrip, false);
  assert.equal(zen.showChoiceHotkeys, false);
  assert.equal(zen.showGamifiedFeedback, false);
  assert.equal(zen.showOutcomeAwards, false);
});

test('3-mode resolvers enforce Juz 30, Level 1, full harakat, and gentle modes in Kids mode', () => {
  assert.equal(
    resolveGameModeForInterface('tantangan-waktu', 'simple'),
    'tebak-ayat'
  );
  assert.equal(
    resolveGameModeForInterface('tantangan-waktu', 'kids'),
    'tebak-ayat'
  );
  assert.equal(
    resolveGameModeForInterface('tebak-arti', 'kids'),
    'tebak-arti'
  );
  assert.equal(
    resolveGameModeForInterface('tebak-murottal', 'kids'),
    'tebak-murottal'
  );
  assert.equal(
    resolveGameModeForInterface('tantangan-waktu', 'full'),
    'tantangan-waktu'
  );

  assert.equal(resolveLevelForInterface(2, 'kids'), 1);
  assert.equal(resolveLevelForInterface(2, 'simple'), 2);
  assert.equal(resolveLevelForInterface(2, 'full'), 2);

  assert.equal(resolveJuzForInterface(1, 'kids'), 30);
  assert.equal(resolveJuzForInterface(1, 'simple'), 1);
  assert.equal(resolveJuzForInterface(15, 'full'), 15);

  assert.equal(resolveMurottalScopeForInterface('all-offline', 'kids'), 'juz-30');
  assert.equal(resolveMurottalScopeForInterface('juz-29', 'full'), 'juz-29');

  const kidsEffective = getEffectivePreferences({
    ...DEFAULT_PREFERENCES,
    interfaceMode: 'kids',
    harakatMode: 'minimal',
    focusMode: true,
    zenMode: true,
    reflectiveMode: true,
  });
  assert.equal(kidsEffective.harakatMode, 'full');
  assert.equal(kidsEffective.focusMode, false);
  assert.equal(kidsEffective.zenMode, false);
  assert.equal(kidsEffective.reflectiveMode, false);
});

test('automatic time-based theme detection resolves light from 06:00-17:59 and dark from 18:00-05:59', () => {
  assert.equal(DEFAULT_PREFERENCES.theme, 'auto');
  assert.equal(normalizePreferences(null).theme, 'auto');
  assert.equal(normalizePreferences({ theme: 'light' }).theme, 'light');
  assert.equal(normalizePreferences({ theme: 'dark' }).theme, 'dark');
  assert.equal(normalizePreferences({ theme: 'auto' }).theme, 'auto');
  assert.equal(normalizePreferences({ theme: 'invalid' as never }).theme, 'auto');

  const preDawn = new Date(2026, 11, 5, 5, 59, 59);
  const morningStart = new Date(2026, 11, 5, 6, 0, 0);
  const midday = new Date(2026, 11, 5, 13, 15, 0);
  const lateAfternoon = new Date(2026, 11, 5, 17, 59, 59);
  const eveningStart = new Date(2026, 11, 5, 18, 0, 0);
  const midnight = new Date(2026, 11, 6, 0, 0, 0);

  assert.equal(getThemeForLocalTime(preDawn), 'dark');
  assert.equal(getThemeForLocalTime(morningStart), 'light');
  assert.equal(getThemeForLocalTime(midday), 'light');
  assert.equal(getThemeForLocalTime(lateAfternoon), 'light');
  assert.equal(getThemeForLocalTime(eveningStart), 'dark');
  assert.equal(getThemeForLocalTime(midnight), 'dark');

  // resolveThemeMode respects manual overrides regardless of clock
  assert.equal(resolveThemeMode('light', eveningStart), 'light');
  assert.equal(resolveThemeMode('dark', midday), 'dark');
  assert.equal(resolveThemeMode('auto', midday), 'light');
  assert.equal(resolveThemeMode('auto', eveningStart), 'dark');

  // Transition delay calculations hit exact next 06:00 or 18:00 boundary
  assert.equal(
    getMsUntilNextThemeTransition(new Date(2026, 11, 5, 5, 30, 0, 0)),
    30 * 60 * 1000
  );
  assert.equal(
    getMsUntilNextThemeTransition(new Date(2026, 11, 5, 17, 0, 0, 0)),
    60 * 60 * 1000
  );
  assert.equal(
    getMsUntilNextThemeTransition(new Date(2026, 11, 5, 22, 0, 0, 0)),
    8 * 60 * 60 * 1000
  );

  assert.ok(formatAutoThemeStatus('light').includes('Mode Siang'));
  assert.ok(formatAutoThemeStatus('dark').includes('Mode Malam'));
});
