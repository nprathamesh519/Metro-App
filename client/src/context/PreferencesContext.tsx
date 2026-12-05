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
  SupportedLanguage,
} from '@shared/types';
import { TRANSLATIONS, type TranslationDictionary } from '@/i18n/translations';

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
  | 'voiceAssistance';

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

    return {
      profile: validProfile,
      avoidStairs: Boolean(parsed.avoidStairs),
      preferStepFree: Boolean(parsed.preferStepFree),
      minimizeWalking: Boolean(parsed.minimizeWalking),
      simplifiedInstructions: Boolean(parsed.simplifiedInstructions),
      largeText: Boolean(parsed.largeText),
      voiceAssistance: Boolean(parsed.voiceAssistance),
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
  setLanguage: (language: SupportedLanguage) => void;
  selectProfile: (profile: PassengerProfileId, applySuggestedDefaults: boolean) => void;
  toggleFlag: (flag: AccessibilityFlagKey) => void;
  resetPreferences: () => void;
  saveJourneyDraft: (origin: string, destination: string, originId?: string, destinationId?: string) => void;
  saveSuccessfulJourneyPlan: (route: DeterministicRouteResult) => void;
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
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    document.documentElement.lang = preferences.language;
    document.documentElement.dataset.textScale = preferences.largeText ? 'large' : 'standard';
  }, [preferences.language, preferences.largeText]);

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
  }, []);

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
      setLanguage,
      selectProfile,
      toggleFlag,
      resetPreferences,
      saveJourneyDraft,
      saveSuccessfulJourneyPlan,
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
      saveSuccessfulJourneyPlan,
      selectProfile,
      setLanguage,
      startJourney,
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
