import type {
  AnnouncementGuidance,
  DeterministicRouteResult,
  SupportedLanguage,
  TransitLine,
  TransitStation,
} from '@shared/types';

export const OFFLINE_CACHE_SCHEMA_VERSION = 1;
export const STATIONS_CACHE_KEY = 'metromitra.stationsCache.v1';
export const SAVED_JOURNEYS_KEY = 'metromitra.savedJourneys.v1';
export const LAST_AUDIO_SUMMARY_KEY = 'metromitra.lastAudioSummary.v1';
export const LAST_VISUAL_SUMMARY_KEY = 'metromitra.lastVisualSummary.v1';
export const EMERGENCY_CACHE_KEY = 'metromitra.emergencyCache.v1';

const STALE_AFTER_DAYS = 30;
const MAX_SAVED_JOURNEYS = 15;

export interface CachedDatasetMeta {
  networkName: string;
  sourceUrl: string;
  verificationDate: string;
  limitations: {
    note: string;
  };
}

export interface StationsCacheRecord {
  schemaVersion: number;
  datasetVersion: string;
  downloadedAt: string;
  dataset: CachedDatasetMeta | null;
  lines: TransitLine[];
  stations: TransitStation[];
}

export interface SavedJourneyRecord {
  id: string;
  label: string;
  originId: string;
  destinationId: string;
  route: DeterministicRouteResult;
  savedAt: string;
  datasetVersion: string;
}

export interface SavedAudioTranscriptRecord {
  savedAt: string;
  heardAudioLanguage: string;
  clarity: AnnouncementGuidance['clarity'];
  transcriptOrSummary: string;
  translatedSummary: string;
  recommendedNextAction: string[];
}

export interface SavedVisualSummaryRecord {
  savedAt: string;
  language: SupportedLanguage;
  summary: string;
  nextActions: string[];
  extractedTexts: string[];
}

export interface StationsCacheReadResult {
  record: StationsCacheRecord | null;
  outdatedSchemaDetected: boolean;
  isStaleByAge: boolean;
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function safeSetItem(key: string, value: string): { ok: boolean; quotaError: boolean } {
  const storage = getSafeStorage();
  if (!storage) {
    return { ok: false, quotaError: false };
  }
  try {
    storage.setItem(key, value);
    return { ok: true, quotaError: false };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return { ok: false, quotaError: isQuota };
  }
}

export function computeDatasetVersion(
  dataset: CachedDatasetMeta | null,
  stations: TransitStation[],
): string {
  const verDate = dataset?.verificationDate ?? 'unknown';
  return `${verDate}:${stations.length}`;
}

export function isValidStationsCache(candidate: unknown): candidate is StationsCacheRecord {
  if (!candidate || typeof candidate !== 'object') {
    return false;
  }
  const obj = candidate as Partial<StationsCacheRecord>;
  return (
    typeof obj.schemaVersion === 'number' &&
    typeof obj.downloadedAt === 'string' &&
    Array.isArray(obj.lines) &&
    Array.isArray(obj.stations) &&
    obj.stations.length > 0 &&
    obj.stations.every(
      (s) => s && typeof s.stationId === 'string' && typeof s.name === 'string' && Array.isArray(s.lines),
    )
  );
}

export function readStationsCache(nowMs: number = Date.now()): StationsCacheReadResult {
  const storage = getSafeStorage();
  if (!storage) {
    return { record: null, outdatedSchemaDetected: false, isStaleByAge: false };
  }
  try {
    const raw = storage.getItem(STATIONS_CACHE_KEY);
    if (!raw) {
      return { record: null, outdatedSchemaDetected: false, isStaleByAge: false };
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!isValidStationsCache(parsed)) {
      return { record: null, outdatedSchemaDetected: false, isStaleByAge: false };
    }
    const outdatedSchemaDetected = parsed.schemaVersion !== OFFLINE_CACHE_SCHEMA_VERSION;
    const downloadedMs = Date.parse(parsed.downloadedAt);
    const isStaleByAge =
      Number.isFinite(downloadedMs) &&
      nowMs - downloadedMs > STALE_AFTER_DAYS * 24 * 60 * 60 * 1000;

    return {
      record: parsed,
      outdatedSchemaDetected,
      isStaleByAge,
    };
  } catch {
    return { record: null, outdatedSchemaDetected: false, isStaleByAge: false };
  }
}

export function writeStationsCache(params: {
  dataset: CachedDatasetMeta | null;
  lines: TransitLine[];
  stations: TransitStation[];
}): { ok: boolean; quotaError: boolean; record: StationsCacheRecord } {
  const record: StationsCacheRecord = {
    schemaVersion: OFFLINE_CACHE_SCHEMA_VERSION,
    datasetVersion: computeDatasetVersion(params.dataset, params.stations),
    downloadedAt: new Date().toISOString(),
    dataset: params.dataset,
    lines: params.lines,
    stations: params.stations,
  };
  if (params.stations.length === 0 || params.lines.length === 0) {
    return { ok: false, quotaError: false, record };
  }
  const writeRes = safeSetItem(STATIONS_CACHE_KEY, JSON.stringify(record));
  return { ...writeRes, record };
}

export function readSavedJourneys(): SavedJourneyRecord[] {
  const storage = getSafeStorage();
  if (!storage) {
    return [];
  }
  try {
    const raw = storage.getItem(SAVED_JOURNEYS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedJourneyRecord =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as SavedJourneyRecord).id === 'string' &&
            typeof (item as SavedJourneyRecord).label === 'string' &&
            typeof (item as SavedJourneyRecord).originId === 'string' &&
            typeof (item as SavedJourneyRecord).destinationId === 'string' &&
            (item as SavedJourneyRecord).route &&
            Array.isArray((item as SavedJourneyRecord).route.segments),
        ),
    );
  } catch {
    return [];
  }
}

export function writeSavedJourneys(records: SavedJourneyRecord[]): {
  ok: boolean;
  quotaError: boolean;
  records: SavedJourneyRecord[];
} {
  const trimmed = records.slice(0, MAX_SAVED_JOURNEYS);
  const res = safeSetItem(SAVED_JOURNEYS_KEY, JSON.stringify(trimmed));
  return { ...res, records: trimmed };
}

export function saveOrUpdateSavedJourney(
  route: DeterministicRouteResult,
  customLabel?: string,
  datasetVersion = 'local',
): { ok: boolean; quotaError: boolean; records: SavedJourneyRecord[]; saved: SavedJourneyRecord } {
  const existing = readSavedJourneys();
  const label = (customLabel?.trim() || `${route.origin.name} → ${route.destination.name}`).slice(
    0,
    120,
  );

  // Deduplicate identical origin->destination with matching default label so offline storage stays compact
  const matchIdx = existing.findIndex(
    (item) =>
      item.originId === route.origin.stationId &&
      item.destinationId === route.destination.stationId &&
      (!customLabel || item.label === label),
  );

  const nextRecord: SavedJourneyRecord = {
    id:
      matchIdx >= 0
        ? existing[matchIdx].id
        : `trip-${route.origin.stationId}-${route.destination.stationId}-${Date.now()}`,
    label,
    originId: route.origin.stationId,
    destinationId: route.destination.stationId,
    route,
    savedAt: new Date().toISOString(),
    datasetVersion,
  };

  const updated =
    matchIdx >= 0
      ? [nextRecord, ...existing.filter((_, i) => i !== matchIdx)]
      : [nextRecord, ...existing];

  const writeRes = writeSavedJourneys(updated);
  return { ...writeRes, saved: nextRecord };
}

export function saveLastAudioSummary(announcement: AnnouncementGuidance): void {
  const record: SavedAudioTranscriptRecord = {
    savedAt: new Date().toISOString(),
    heardAudioLanguage: announcement.heardAudioLanguage,
    clarity: announcement.clarity,
    transcriptOrSummary: announcement.transcriptOrSummary,
    translatedSummary: announcement.translatedSummary,
    recommendedNextAction: announcement.recommendedNextAction.slice(0, 5),
  };
  safeSetItem(LAST_AUDIO_SUMMARY_KEY, JSON.stringify(record));
}

export function readLastAudioSummary(): SavedAudioTranscriptRecord | null {
  const storage = getSafeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(LAST_AUDIO_SUMMARY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedAudioTranscriptRecord>;
    if (
      typeof parsed.transcriptOrSummary === 'string' &&
      typeof parsed.translatedSummary === 'string'
    ) {
      return {
        savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
        heardAudioLanguage: parsed.heardAudioLanguage || 'Unknown',
        clarity: parsed.clarity ?? 'partially_unclear',
        transcriptOrSummary: parsed.transcriptOrSummary,
        translatedSummary: parsed.translatedSummary,
        recommendedNextAction: Array.isArray(parsed.recommendedNextAction)
          ? parsed.recommendedNextAction
          : [],
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLastVisualSummary(params: {
  language: SupportedLanguage;
  summary: string;
  nextActions: string[];
  extractedTexts: string[];
}): void {
  const record: SavedVisualSummaryRecord = {
    savedAt: new Date().toISOString(),
    language: params.language,
    summary: params.summary,
    nextActions: params.nextActions.slice(0, 5),
    extractedTexts: params.extractedTexts.slice(0, 6),
  };
  safeSetItem(LAST_VISUAL_SUMMARY_KEY, JSON.stringify(record));
}

export function readLastVisualSummary(): SavedVisualSummaryRecord | null {
  const storage = getSafeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(LAST_VISUAL_SUMMARY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedVisualSummaryRecord>;
    if (typeof parsed.summary === 'string') {
      return {
        savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
        language: parsed.language ?? 'en',
        summary: parsed.summary,
        nextActions: Array.isArray(parsed.nextActions) ? parsed.nextActions : [],
        extractedTexts: Array.isArray(parsed.extractedTexts) ? parsed.extractedTexts : [],
      };
    }
    return null;
  } catch {
    return null;
  }
}

export interface CachedEmergencyInfoRecord {
  savedAt: string;
  contacts: Array<{
    id: string;
    category: string;
    label: Record<SupportedLanguage, string>;
    phoneNumber: string | null;
    verified: boolean;
    official: boolean;
    sourceRef?: string;
    fallbackGuidance: Record<SupportedLanguage, string>;
  }>;
}

export function saveEmergencyContactsCache(
  contacts: CachedEmergencyInfoRecord['contacts'],
): void {
  const sanitized = contacts.map((c) => ({
    ...c,
    phoneNumber: c.verified && c.phoneNumber ? c.phoneNumber : null,
  }));
  const record: CachedEmergencyInfoRecord = {
    savedAt: new Date().toISOString(),
    contacts: sanitized,
  };
  safeSetItem(EMERGENCY_CACHE_KEY, JSON.stringify(record));
}

export function readEmergencyContactsCache(): CachedEmergencyInfoRecord | null {
  const storage = getSafeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(EMERGENCY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedEmergencyInfoRecord>;
    if (!Array.isArray(parsed.contacts) || parsed.contacts.length === 0) {
      return null;
    }
    return {
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      contacts: parsed.contacts,
    };
  } catch {
    return null;
  }
}
