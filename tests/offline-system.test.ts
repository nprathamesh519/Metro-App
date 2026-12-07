import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  LAST_AUDIO_SUMMARY_KEY,
  LAST_VISUAL_SUMMARY_KEY,
  OFFLINE_CACHE_SCHEMA_VERSION,
  SAVED_JOURNEYS_KEY,
  STATIONS_CACHE_KEY,
  readLastAudioSummary,
  readLastVisualSummary,
  readSavedJourneys,
  readStationsCache,
  saveLastAudioSummary,
  saveLastVisualSummary,
  saveOrUpdateSavedJourney,
  writeSavedJourneys,
  writeStationsCache,
  type CachedDatasetMeta,
} from '../client/src/utils/offlineStorage.js';
import {
  calculateOfflineRecoveryAssessment,
  calculateOfflineRoute,
} from '../client/src/utils/offlineRouteEngine.js';
import type { TransitLine, TransitStation } from '../shared/types.js';

interface MetroDatasetFile {
  dataset: CachedDatasetMeta;
  lines: TransitLine[];
  stations: TransitStation[];
}

function loadPuneMetroDataset(): MetroDatasetFile {
  const filePath = path.resolve(process.cwd(), 'data', 'pune-metro.json');
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as CachedDatasetMeta & {
    lines: TransitLine[];
    stations: TransitStation[];
  };
  return {
    dataset: {
      networkName: raw.networkName,
      sourceUrl: raw.sourceUrl,
      verificationDate: raw.verificationDate,
      limitations: raw.limitations,
    },
    lines: raw.lines,
    stations: raw.stations,
  };
}

function createMemoryStorage(throwQuota = false): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      if (throwQuota) {
        const err = new DOMException('Storage full', 'QuotaExceededError');
        throw err;
      }
      map.set(key, value);
    },
  };
}

function withMockLocalStorage(fn: (storage: Storage) => void, throwQuota = false): void {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const storage = createMemoryStorage(throwQuota);
  (globalThis as { window?: unknown }).window = { localStorage: storage };
  try {
    fn(storage);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
}

test('Offline storage writes, validates, and detects outdated schema / stale age / corrupt JSON', () => {
  const data = loadPuneMetroDataset();

  withMockLocalStorage((storage) => {
    const writeRes = writeStationsCache({
      dataset: data.dataset,
      lines: data.lines,
      stations: data.stations,
    });
    assert.equal(writeRes.ok, true);
    assert.equal(writeRes.quotaError, false);

    const freshRead = readStationsCache();
    assert.ok(freshRead.record);
    assert.equal(freshRead.record.schemaVersion, OFFLINE_CACHE_SCHEMA_VERSION);
    assert.equal(freshRead.record.stations.length, data.stations.length);
    assert.equal(freshRead.outdatedSchemaDetected, false);
    assert.equal(freshRead.isStaleByAge, false);

    // Outdated schema detection
    storage.setItem(
      STATIONS_CACHE_KEY,
      JSON.stringify({ ...writeRes.record, schemaVersion: OFFLINE_CACHE_SCHEMA_VERSION - 1 }),
    );
    const outdatedRead = readStationsCache();
    assert.equal(outdatedRead.outdatedSchemaDetected, true);

    // Stale by age (> 30 days)
    const oldIso = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString();
    storage.setItem(
      STATIONS_CACHE_KEY,
      JSON.stringify({ ...writeRes.record, downloadedAt: oldIso }),
    );
    const staleRead = readStationsCache();
    assert.equal(staleRead.isStaleByAge, true);

    // Corrupt JSON never throws
    storage.setItem(STATIONS_CACHE_KEY, '{corrupt-json');
    const corruptRead = readStationsCache();
    assert.equal(corruptRead.record, null);
    assert.equal(corruptRead.outdatedSchemaDetected, false);
  });

  // Quota exceeded returns explicit flag without throwing
  withMockLocalStorage(() => {
    const quotaRes = writeStationsCache({
      dataset: data.dataset,
      lines: data.lines,
      stations: data.stations,
    });
    assert.equal(quotaRes.ok, false);
    assert.equal(quotaRes.quotaError, true);
  }, true);
});

test('Offline deterministic route engine handles direct, interchange, and non-operational stations', () => {
  const data = loadPuneMetroDataset();

  // Direct single-line trip (Aqua Line)
  const direct = calculateOfflineRoute({
    lines: data.lines,
    stations: data.stations,
    datasetMeta: data.dataset,
    originId: 'vanaz',
    destinationId: 'deccan-gymkhana',
    preferences: { avoidStairs: true, wheelchairUser: true },
  });
  assert.equal(direct.reachable, true);
  assert.equal(direct.interchangeCount, 0);
  assert.ok(direct.totalStops > 0);
  assert.ok(direct.simpleSteps?.en.length);
  assert.ok(direct.simpleSteps?.mr.length);
  assert.ok(direct.simpleSteps?.hi.length);
  assert.equal(direct.accessibilityAssessment.liveStatusConfirmationRequired, true);
  assert.ok(
    direct.accessibilityAssessment.notes.some((n) => n.toLowerCase().includes('offline')),
  );

  // Cross-line interchange trip (PCMC Bhavan on Purple -> Vanaz on Aqua)
  const crossLine = calculateOfflineRoute({
    lines: data.lines,
    stations: data.stations,
    datasetMeta: data.dataset,
    originId: 'pcmc-bhavan',
    destinationId: 'vanaz',
    preferences: { preferStepFree: true },
  });
  assert.equal(crossLine.reachable, true);
  assert.equal(crossLine.interchangeCount, 1);
  assert.equal(crossLine.segments.length, 2);

  // Non-operational station (Range Hill)
  const closed = calculateOfflineRoute({
    lines: data.lines,
    stations: data.stations,
    datasetMeta: data.dataset,
    originId: 'range-hill',
    destinationId: 'deccan-gymkhana',
    preferences: {},
  });
  assert.equal(closed.reachable, false);
  assert.match(closed.reasonIfUnreachable ?? '', /non-operational/i);
});

test('Saved journeys support deduplication, custom labels, deletion, and corruption safety', () => {
  const data = loadPuneMetroDataset();
  const route = calculateOfflineRoute({
    lines: data.lines,
    stations: data.stations,
    datasetMeta: data.dataset,
    originId: 'vanaz',
    destinationId: 'ruby-hall-clinic',
    preferences: {},
  });

  withMockLocalStorage((storage) => {
    const first = saveOrUpdateSavedJourney(route);
    assert.equal(first.ok, true);
    assert.equal(first.records.length, 1);

    // Duplicate save updates in place rather than cloning default entry
    const dup = saveOrUpdateSavedJourney(route);
    assert.equal(dup.records.length, 1);

    // Custom labeled entry stays distinct
    const custom = saveOrUpdateSavedJourney(route, 'Office Commute');
    assert.equal(custom.records.length, 2);
    assert.equal(custom.saved.label, 'Office Commute');

    // Deleting one keeps the other
    const remaining = readSavedJourneys().filter((item) => item.id !== custom.saved.id);
    writeSavedJourneys(remaining);
    assert.equal(readSavedJourneys().length, 1);

    // Corrupt saved journeys payload recovers cleanly
    storage.setItem(SAVED_JOURNEYS_KEY, 'not-an-array');
    assert.deepEqual(readSavedJourneys(), []);
  });
});

test('Offline recovery assessment gives deterministic steps and disruption honesty notice', () => {
  const data = loadPuneMetroDataset();
  const pcmc = data.stations.find((s) => s.stationId === 'pcmc-bhavan');
  assert.ok(pcmc);

  const route = calculateOfflineRoute({
    lines: data.lines,
    stations: data.stations,
    datasetMeta: data.dataset,
    originId: 'pcmc-bhavan',
    destinationId: 'swargate',
    preferences: {},
  });

  const missedRecovery = calculateOfflineRecoveryAssessment({
    scenario: 'missed_train',
    route,
    currentStation: pcmc,
    language: 'en',
  });
  assert.equal(missedRecovery.statusLabel, 'route_calculated');
  assert.ok(missedRecovery.recoverySteps.length > 0);
  assert.ok(missedRecovery.staffConfirmationNotes.some((n) => n.toLowerCase().includes('offline')));

  const disruptionRecovery = calculateOfflineRecoveryAssessment({
    scenario: 'disruption',
    route: null,
    currentStation: pcmc,
    language: 'mr',
  });
  assert.equal(disruptionRecovery.statusLabel, 'staff_confirmation_recommended');
  assert.match(disruptionRecovery.liveDisruptionNote ?? '', /offline/i);
});

test('Offline audio & visual summaries persist cleanly without private media blobs', () => {
  withMockLocalStorage((storage) => {
    saveLastAudioSummary({
      clarity: 'clear',
      heardAudioLanguage: 'Marathi',
      transcriptOrSummary: 'पुढील स्थानक सिव्हिल कोर्ट आहे.',
      translatedSummary: 'Next station is Civil Court.',
      recommendedNextAction: ['Change here for Aqua Line.'],
      language: 'en',
      observations: [],
      accessibilityNotes: [],
      evidence: [],
      unknownInformation: [],
      clarificationQuestion: null,
      requiresStaffConfirmation: false,
    });
    const audio = readLastAudioSummary();
    assert.ok(audio);
    assert.equal(audio.translatedSummary, 'Next station is Civil Court.');
    assert.equal(storage.getItem(LAST_AUDIO_SUMMARY_KEY)?.includes('dataBase64'), false);

    saveLastVisualSummary({
      language: 'hi',
      summary: 'लिफ्ट दाईं ओर 15 मीटर पर है।',
      nextActions: ['दाईं ओर मुड़ें'],
      extractedTexts: ['LIFT / लिफ्ट'],
    });
    const visual = readLastVisualSummary();
    assert.ok(visual);
    assert.equal(visual.language, 'hi');
    assert.equal(visual.extractedTexts[0], 'LIFT / लिफ्ट');
    assert.equal(storage.getItem(LAST_VISUAL_SUMMARY_KEY)?.includes('GEMINI_API_KEY'), false);
  });
});

test('PWA manifest and service worker prevent caching sensitive AI or POST endpoints', () => {
  const manifestRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'client', 'public', 'manifest.webmanifest'),
    'utf-8',
  );
  const manifest = JSON.parse(manifestRaw) as {
    name?: string;
    display?: string;
    icons?: Array<{ src?: string }>;
  };
  assert.ok(manifest.name?.includes('MetroMitra'));
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons && manifest.icons.length > 0);

  const swSource = fs.readFileSync(
    path.resolve(process.cwd(), 'client', 'public', 'sw.js'),
    'utf-8',
  );
  assert.match(swSource, /\/offline\.html/);
  assert.match(swSource, /\/api\/stations/);
  assert.match(swSource, /url\.pathname\.startsWith\('\/api\/'\)/);
  assert.match(swSource, /request\.method\s*!==\s*'GET'/);
});
