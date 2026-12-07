import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_PASSENGER_PREFERENCES,
  FEATURE_CATALOG,
  PASSENGER_PROFILES,
  SUPPORTED_LANGUAGES,
} from '../shared/preferences.js';
import { TRANSLATIONS } from '../client/src/i18n/translations.js';

function collectStringLeaves(obj: unknown, prefix = ''): Array<{ path: string; value: string }> {
  if (typeof obj === 'string') {
    return [{ path: prefix, value: obj }];
  }
  if (Array.isArray(obj)) {
    return obj.flatMap((item, index) => collectStringLeaves(item, `${prefix}[${index}]`));
  }
  if (obj && typeof obj === 'object') {
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
      collectStringLeaves(v, prefix ? `${prefix}.${k}` : k),
    );
  }
  return [];
}

test('All 12 required screens are registered in FEATURE_CATALOG', () => {
  const keys = Object.keys(FEATURE_CATALOG);
  assert.equal(keys.length, 12);
  const routes = new Set(Object.values(FEATURE_CATALOG).map((item) => item.route));
  assert.equal(routes.size, 12);
  assert.equal(FEATURE_CATALOG.indoorNavigation.route, '/indoor-navigation');
  assert.equal(FEATURE_CATALOG.indoorNavigation.implemented, true);
  assert.equal(FEATURE_CATALOG.emergencyAssistance.route, '/emergency-assistance');
  assert.equal(FEATURE_CATALOG.emergencyAssistance.implemented, true);
});

test('All 8 required passenger profiles and default preferences exist', () => {
  assert.deepEqual(PASSENGER_PROFILES, [
    'regular_commuter',
    'student',
    'working_professional',
    'senior_citizen',
    'first_time_traveller',
    'tourist',
    'wheelchair_user',
    'custom',
  ]);
  assert.equal(DEFAULT_PASSENGER_PREFERENCES.language, 'en');
  assert.equal(DEFAULT_PASSENGER_PREFERENCES.largeText, false);
});

test('English, Marathi, and Hindi translation dictionaries have complete key parity and non-empty strings', () => {
  assert.deepEqual(SUPPORTED_LANGUAGES, ['en', 'mr', 'hi']);
  const enLeaves = collectStringLeaves(TRANSLATIONS.en);
  const mrLeaves = collectStringLeaves(TRANSLATIONS.mr);
  const hiLeaves = collectStringLeaves(TRANSLATIONS.hi);

  assert.deepEqual(
    mrLeaves.map((l) => l.path),
    enLeaves.map((l) => l.path),
  );
  assert.deepEqual(
    hiLeaves.map((l) => l.path),
    enLeaves.map((l) => l.path),
  );

  for (const leaf of [...enLeaves, ...mrLeaves, ...hiLeaves]) {
    assert.ok(leaf.value.trim().length > 0, `Empty translation string at ${leaf.path}`);
  }

  assert.match(TRANSLATIONS.mr.home.heroTitle, /[\u0900-\u097F]/);
  assert.match(TRANSLATIONS.mr.nav.home, /[\u0900-\u097F]/);
  assert.match(TRANSLATIONS.hi.home.heroTitle, /[\u0900-\u097F]/);
  assert.match(TRANSLATIONS.hi.nav.home, /[\u0900-\u097F]/);
});
