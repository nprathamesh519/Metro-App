import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_PASSENGER_PREFERENCES,
  JOURNEY_STAGES,
  PASSENGER_PROFILES,
  PROFILE_SUGGESTED_DEFAULTS,
  SUPPORTED_LANGUAGES,
} from '@shared/preferences';
import type {
  DeterministicRouteResult,
  DraftJourneyContext,
  JourneyStage,
  PassengerMobilityContext,
  PassengerPreferences,
  PassengerProfileId,
  SpeechRatePreference,
  SupportedLanguage,
} from '@shared/types';
import { TRANSLATIONS, type TranslationDictionary } from '@/i18n/translations';
import {
  readSavedJourneys,
  saveOrUpdateSavedJourney,
  writeSavedJourneys,
  type SavedJourneyRecord,
} from '@/utils/offlineStorage';

const PREFERENCES_STORAGE_KEY = 'metromitra.preferences.v1';
const JOURNEY_DRAFT_STORAGE_KEY = 'metromitra.journeyDraft.v1';
const OFFLINE_JOURNEY_STORAGE_KEY = 'metromitra.offlineJourney.v1';

export interface OfflineJourneyRecord {
  route: DeterministicRouteResult;
  savedAt: string;
}

export type AccessibilityFlagKey =
  | 'avoidStairs'
  | 'preferStepFree'
  | 'minimizeWalking'
  | 'simplifiedInstructions'
  | 'largeText'
  | 'voiceAssistance'
  | 'wheelchairUser'
  | 'extraTransferTime'
  | 'staffAssistanceNeeded'
  | 'highContrast'
  | 'screenReaderFriendly'
  | 'hearingImpaired'
  | 'visualAlerts';

function loadPreferencesFromStorage(): PassengerPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_PASSENGER_PREFERENCES;
  }

  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PASSENGER_PREFERENCES;
    }
    const parsed = JSON.parse(raw) as Partial<PassengerPreferences>;
    const validProfile = PASSENGER_PROFILES.includes(parsed.profile as PassengerProfileId)
      ? (parsed.profile as PassengerProfileId)
      : DEFAULT_PASSENGER_PREFERENCES.profile;
    const validLanguage = SUPPORTED_LANGUAGES.includes(parsed.language as SupportedLanguage)
      ? (parsed.language as SupportedLanguage)
      : DEFAULT_PASSENGER_PREFERENCES.language;

    const speechRate: SpeechRatePreference =
      parsed.speechRate === 'slow' || parsed.speechRate === 'normal' || parsed.speechRate === 'fast'
        ? parsed.speechRate
        : 'normal';

    return {
      profile: validProfile,
      avoidStairs: Boolean(parsed.avoidStairs),
      preferStepFree: Boolean(parsed.preferStepFree),
      minimizeWalking: Boolean(parsed.minimizeWalking),
      simplifiedInstructions: Boolean(parsed.simplifiedInstructions),
      largeText: Boolean(parsed.largeText),
      voiceAssistance: Boolean(parsed.voiceAssistance),
      wheelchairUser: Boolean(parsed.wheelchairUser),
      extraTransferTime: Boolean(parsed.extraTransferTime),
      staffAssistanceNeeded: Boolean(parsed.staffAssistanceNeeded),
      highContrast: Boolean(parsed.highContrast),
      screenReaderFriendly: Boolean(parsed.screenReaderFriendly),
      hearingImpaired: Boolean(parsed.hearingImpaired),
      visualAlerts: Boolean(parsed.visualAlerts),
      speechRate,
      language: validLanguage,
      updatedAt:
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : DEFAULT_PASSENGER_PREFERENCES.updatedAt,
    };
  } catch {
    return DEFAULT_PASSENGER_PREFERENCES;
  }
}

function loadJourneyDraftFromStorage(): DraftJourneyContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(JOURNEY_DRAFT_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<DraftJourneyContext>;
    const origin = typeof parsed.origin === 'string' ? parsed.origin : '';
    const destination = typeof parsed.destination === 'string' ? parsed.destination : '';
    const currentStation = typeof parsed.currentStation === 'string' ? parsed.currentStation : undefined;
    if (!origin.trim() && !destination.trim() && !currentStation?.trim() && !parsed.selectedRoute) {
      return null;
    }
    const validStage = JOURNEY_STAGES.includes(parsed.journeyStage as JourneyStage)
      ? (parsed.journeyStage as JourneyStage)
      : 'pre_trip';

    return {
      originId: typeof parsed.originId === 'string' ? parsed.originId : undefined,
      origin,
      destinationId: typeof parsed.destinationId === 'string' ? parsed.destinationId : undefined,
      destination,
      currentStationId:
        typeof parsed.currentStationId === 'string' ? parsed.currentStationId : undefined,
      currentStation,
      journeyStage: validStage,
      selectedRoute: parsed.selectedRoute ?? null,
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function loadOfflineJourneyFromStorage(): OfflineJourneyRecord | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(OFFLINE_JOURNEY_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<OfflineJourneyRecord>;
    if (
      !parsed.route ||
      typeof parsed.route.origin?.name !== 'string' ||
      typeof parsed.route.destination?.name !== 'string' ||
      typeof parsed.savedAt !== 'string'
    ) {
      return null;
    }
    return {
      route: parsed.route,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function formatRouteSummary(route: DeterministicRouteResult | null | undefined): string | undefined {
  if (!route) {
    return undefined;
  }
  if (!route.reachable) {
    return `${route.origin.name} -> ${route.destination.name} (unreachable: ${route.reasonIfUnreachable ?? 'unavailable'})`;
  }
  if (route.sameStation) {
    return `${route.origin.name} (same station, 0 stops)`;
  }
  const interchangeNote =
    route.interchanges.length > 0
      ? `, interchange at ${route.interchanges.map((i) => i.name).join(', ')}`
      : '';
  return `${route.origin.name} -> ${route.destination.name} (${route.totalStops} stops${interchangeNote})`;
}

interface PreferencesContextValue {
  preferences: PassengerPreferences;
  t: TranslationDictionary;
  announcement: string;
  journeyDraft: DraftJourneyContext | null;
  offlineJourney: OfflineJourneyRecord | null;
  savedJourneys: SavedJourneyRecord[];
  storageQuotaWarning: boolean;
  setLanguage: (language: SupportedLanguage) => void;
  setSpeechRate: (speechRate: SpeechRatePreference) => void;
  selectProfile: (profile: PassengerProfileId, applySuggestedDefaults: boolean) => void;
  toggleFlag: (flag: AccessibilityFlagKey) => void;
  resetPreferences: () => void;
  saveJourneyDraft: (origin: string, destination: string, originId?: string, destinationId?: string) => void;
  saveSuccessfulJourneyPlan: (route: DeterministicRouteResult) => void;
  saveNamedJourney: (route: DeterministicRouteResult, customLabel?: string) => boolean;
  renameSavedJourney: (id: string, newLabel: string) => void;
  deleteSavedJourney: (id: string) => void;
  updateSavedJourneyRoute: (id: string, route: DeterministicRouteResult) => void;
  startJourney: (route: DeterministicRouteResult) => void;
  updateCurrentStation: (stationId: string, stationName: string, stage?: JourneyStage) => void;
  clearJourneyDraft: () => void;
  buildMobilityContext: (overrides?: {
    journeyStage?: JourneyStage;
    currentStation?: string;
    currentStationId?: string;
  }) => PassengerMobilityContext;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<PassengerPreferences>(loadPreferencesFromStorage);
  const [journeyDraft, setJourneyDraft] = useState<DraftJourneyContext | null>(
    loadJourneyDraftFromStorage,
  );
  const [offlineJourney, setOfflineJourney] = useState<OfflineJourneyRecord | null>(
    loadOfflineJourneyFromStorage,
  );
  const [savedJourneys, setSavedJourneys] = useState<SavedJourneyRecord[]>(readSavedJourneys);
  const [storageQuotaWarning, setStorageQuotaWarning] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    document.documentElement.lang = preferences.language;
    document.documentElement.dataset.textScale = preferences.largeText ? 'large' : 'standard';
    document.documentElement.dataset.contrast = preferences.highContrast ? 'high' : 'standard';
    document.documentElement.dataset.screenReaderMode = preferences.screenReaderFriendly ? 'on' : 'off';
  }, [
    preferences.highContrast,
    preferences.language,
    preferences.largeText,
    preferences.screenReaderFriendly,
  ]);

  const persistPreferences = useCallback((next: PassengerPreferences, statusMessage?: string) => {
    setPreferences(next);
    try {
      window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors gracefully
    }
    if (statusMessage) {
      setAnnouncement(statusMessage);
    }
  }, []);

  const persistJourney = useCallback((next: DraftJourneyContext | null, statusMessage?: string) => {
    setJourneyDraft(next);
    try {
      if (next) {
        window.localStorage.setItem(JOURNEY_DRAFT_STORAGE_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(JOURNEY_DRAFT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
    if (statusMessage) {
      setAnnouncement(statusMessage);
    }
  }, []);

  const setLanguage = useCallback(
    (language: SupportedLanguage) => {
      const next: PassengerPreferences = {
        ...preferences,
        language,
        updatedAt: new Date().toISOString(),
      };
      persistPreferences(next, `${TRANSLATIONS[language].languages[language]}`);
    },
    [persistPreferences, preferences],
  );

  const setSpeechRate = useCallback(
    (speechRate: SpeechRatePreference) => {
      const next: PassengerPreferences = {
        ...preferences,
        speechRate,
        updatedAt: new Date().toISOString(),
      };
      persistPreferences(next, TRANSLATIONS[preferences.language].preferencesPage.savedBanner);
    },
    [persistPreferences, preferences],
  );

  const selectProfile = useCallback(
    (profile: PassengerProfileId, applySuggestedDefaults: boolean) => {
      const suggested = applySuggestedDefaults ? PROFILE_SUGGESTED_DEFAULTS[profile] : {};
      const next: PassengerPreferences = {
        ...preferences,
        ...suggested,
        profile,
        updatedAt: new Date().toISOString(),
      };
      persistPreferences(next, TRANSLATIONS[preferences.language].preferencesPage.savedBanner);
    },
    [persistPreferences, preferences],
  );

  const toggleFlag = useCallback(
    (flag: AccessibilityFlagKey) => {
      const next: PassengerPreferences = {
        ...preferences,
        [flag]: !preferences[flag],
        updatedAt: new Date().toISOString(),
      };
      persistPreferences(next, TRANSLATIONS[preferences.language].preferencesPage.savedBanner);
    },
    [persistPreferences, preferences],
  );

  const resetPreferences = useCallback(() => {
    const next: PassengerPreferences = {
      ...DEFAULT_PASSENGER_PREFERENCES,
      updatedAt: new Date(0).toISOString(),
    };
    setPreferences(next);
    try {
      window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setAnnouncement(TRANSLATIONS[next.language].preferencesPage.resetBanner);
  }, []);

  const saveJourneyDraft = useCallback(
    (origin: string, destination: string, originId?: string, destinationId?: string) => {
      const trimmedOrigin = origin.trim();
      const trimmedDestination = destination.trim();
      if (!trimmedOrigin && !trimmedDestination) {
        persistJourney(null);
        return;
      }

      const nextDraft: DraftJourneyContext = {
        originId,
        origin: trimmedOrigin,
        destinationId,
        destination: trimmedDestination,
        currentStationId: journeyDraft?.currentStationId,
        currentStation: journeyDraft?.currentStation,
        journeyStage: journeyDraft?.journeyStage ?? 'pre_trip',
        selectedRoute: journeyDraft?.selectedRoute ?? null,
        updatedAt: new Date().toISOString(),
      };
      persistJourney(nextDraft, TRANSLATIONS[preferences.language].home.draftSavedMessage);
    },
    [journeyDraft, persistJourney, preferences.language],
  );

  const saveSuccessfulJourneyPlan = useCallback((route: DeterministicRouteResult) => {
    if (!route.reachable) {
      return;
    }
    const record: OfflineJourneyRecord = {
      route,
      savedAt: new Date().toISOString(),
    };
    setOfflineJourney(record);
    try {
      window.localStorage.setItem(OFFLINE_JOURNEY_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage errors gracefully
    }
    const res = saveOrUpdateSavedJourney(route, undefined, route.verificationDate);
    setSavedJourneys(res.records);
    setStorageQuotaWarning(res.quotaError);
  }, []);

  const saveNamedJourney = useCallback((route: DeterministicRouteResult, customLabel?: string) => {
    if (!route.reachable) {
      return false;
    }
    const res = saveOrUpdateSavedJourney(route, customLabel, route.verificationDate);
    setSavedJourneys(res.records);
    setStorageQuotaWarning(res.quotaError);
    return res.ok;
  }, []);

  const renameSavedJourney = useCallback(
    (id: string, newLabel: string) => {
      const clean = newLabel.trim().slice(0, 120);
      if (!clean) return;
      const next = savedJourneys.map((item) =>
        item.id === id ? { ...item, label: clean } : item,
      );
      const res = writeSavedJourneys(next);
      setSavedJourneys(res.records);
      setStorageQuotaWarning(res.quotaError);
    },
    [savedJourneys],
  );

  const deleteSavedJourney = useCallback(
    (id: string) => {
      const next = savedJourneys.filter((item) => item.id !== id);
      const res = writeSavedJourneys(next);
      setSavedJourneys(res.records);
      setStorageQuotaWarning(res.quotaError);
    },
    [savedJourneys],
  );

  const updateSavedJourneyRoute = useCallback(
    (id: string, route: DeterministicRouteResult) => {
      const next = savedJourneys.map((item) =>
        item.id === id
          ? {
              ...item,
              route,
              savedAt: new Date().toISOString(),
              datasetVersion: route.verificationDate,
            }
          : item,
      );
      const res = writeSavedJourneys(next);
      setSavedJourneys(res.records);
      setStorageQuotaWarning(res.quotaError);
    },
    [savedJourneys],
  );

  const startJourney = useCallback(
    (route: DeterministicRouteResult) => {
      saveSuccessfulJourneyPlan(route);
      const nextDraft: DraftJourneyContext = {
        originId: route.origin.stationId,
        origin: route.origin.name,
        destinationId: route.destination.stationId,
        destination: route.destination.name,
        currentStationId: route.origin.stationId,
        currentStation: route.origin.name,
        journeyStage: 'entering_station',
        selectedRoute: route,
        updatedAt: new Date().toISOString(),
      };
      persistJourney(nextDraft, TRANSLATIONS[preferences.language].journeyPlannerPage.journeyStartedBanner);
    },
    [persistJourney, preferences.language, saveSuccessfulJourneyPlan],
  );

  const updateCurrentStation = useCallback(
    (stationId: string, stationName: string, stage?: JourneyStage) => {
      const nextDraft: DraftJourneyContext = {
        originId: journeyDraft?.originId,
        origin: journeyDraft?.origin ?? '',
        destinationId: journeyDraft?.destinationId,
        destination: journeyDraft?.destination ?? '',
        currentStationId: stationId || undefined,
        currentStation: stationName || undefined,
        journeyStage: stage ?? journeyDraft?.journeyStage ?? 'concourse',
        selectedRoute: journeyDraft?.selectedRoute ?? null,
        updatedAt: new Date().toISOString(),
      };
      persistJourney(nextDraft, TRANSLATIONS[preferences.language].home.draftSavedMessage);
    },
    [journeyDraft, persistJourney, preferences.language],
  );

  const clearJourneyDraft = useCallback(() => {
    persistJourney(null);
  }, [persistJourney]);

  const buildMobilityContext = useCallback(
    (overrides?: {
      journeyStage?: JourneyStage;
      currentStation?: string;
      currentStationId?: string;
    }): PassengerMobilityContext => ({
      profile: preferences.profile,
      language: preferences.language,
      accessibility: {
        avoidStairs: preferences.avoidStairs,
        preferStepFree: preferences.preferStepFree,
        minimizeWalking: preferences.minimizeWalking,
        simplifiedInstructions: preferences.simplifiedInstructions,
        largeText: preferences.largeText,
        voiceAssistance: preferences.voiceAssistance,
        wheelchairUser: Boolean(preferences.wheelchairUser),
        extraTransferTime: Boolean(preferences.extraTransferTime),
        staffAssistanceNeeded: Boolean(preferences.staffAssistanceNeeded),
        highContrast: Boolean(preferences.highContrast),
        screenReaderFriendly: Boolean(preferences.screenReaderFriendly),
        hearingImpaired: Boolean(preferences.hearingImpaired),
        visualAlerts: Boolean(preferences.visualAlerts),
        speechRate: preferences.speechRate ?? 'normal',
      },
      journey: {
        originId: journeyDraft?.originId,
        origin: journeyDraft?.origin || undefined,
        destinationId: journeyDraft?.destinationId,
        destination: journeyDraft?.destination || undefined,
        currentStationId: overrides?.currentStationId ?? journeyDraft?.currentStationId,
        currentStation:
          overrides?.currentStation?.trim() || journeyDraft?.currentStation || undefined,
        journeyStage: overrides?.journeyStage ?? journeyDraft?.journeyStage ?? 'pre_trip',
        selectedRouteSummary: formatRouteSummary(journeyDraft?.selectedRoute),
      },
    }),
    [journeyDraft, preferences],
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      t: TRANSLATIONS[preferences.language],
      announcement,
      journeyDraft,
      offlineJourney,
      savedJourneys,
      storageQuotaWarning,
      setLanguage,
      setSpeechRate,
      selectProfile,
      toggleFlag,
      resetPreferences,
      saveJourneyDraft,
      saveSuccessfulJourneyPlan,
      saveNamedJourney,
      renameSavedJourney,
      deleteSavedJourney,
      updateSavedJourneyRoute,
      startJourney,
      updateCurrentStation,
      clearJourneyDraft,
      buildMobilityContext,
    }),
    [
      announcement,
      buildMobilityContext,
      clearJourneyDraft,
      journeyDraft,
      offlineJourney,
      preferences,
      resetPreferences,
      saveJourneyDraft,
      saveNamedJourney,
      saveSuccessfulJourneyPlan,
      savedJourneys,
      renameSavedJourney,
      deleteSavedJourney,
      updateSavedJourneyRoute,
      selectProfile,
      setLanguage,
      setSpeechRate,
      startJourney,
      storageQuotaWarning,
      toggleFlag,
      updateCurrentStation,
    ],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
