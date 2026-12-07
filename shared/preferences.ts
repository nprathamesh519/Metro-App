import type {
  FeatureCapability,
  FeatureId,
  JourneyStage,
  PassengerPreferences,
  PassengerProfileId,
  SupportedLanguage,
} from './types.js';

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['en', 'mr', 'hi'];

export const JOURNEY_STAGES: JourneyStage[] = [
  'pre_trip',
  'entering_station',
  'concourse',
  'platform',
  'on_train',
  'interchange',
  'exiting',
  'disruption',
];

export const PASSENGER_PROFILES: PassengerProfileId[] = [
  'regular_commuter',
  'student',
  'working_professional',
  'senior_citizen',
  'first_time_traveller',
  'tourist',
  'wheelchair_user',
  'custom',
];

export const DEFAULT_PASSENGER_PREFERENCES: PassengerPreferences = {
  profile: 'regular_commuter',
  avoidStairs: false,
  preferStepFree: false,
  minimizeWalking: false,
  simplifiedInstructions: false,
  largeText: false,
  voiceAssistance: false,
  wheelchairUser: false,
  extraTransferTime: false,
  staffAssistanceNeeded: false,
  highContrast: false,
  screenReaderFriendly: false,
  hearingImpaired: false,
  visualAlerts: false,
  speechRate: 'normal',
  language: 'en',
  updatedAt: new Date(0).toISOString(),
};

/**
 * Optional convenience defaults when a user voluntarily selects a profile.
 * Preferences remain independently editable at any time and are never inferred.
 */
export const PROFILE_SUGGESTED_DEFAULTS: Record<
  PassengerProfileId,
  Partial<Omit<PassengerPreferences, 'profile' | 'language' | 'updatedAt'>>
> = {
  regular_commuter: {
    avoidStairs: false,
    preferStepFree: false,
    minimizeWalking: false,
    simplifiedInstructions: false,
    largeText: false,
    voiceAssistance: false,
  },
  student: {
    avoidStairs: false,
    preferStepFree: false,
    minimizeWalking: false,
    simplifiedInstructions: false,
    largeText: false,
    voiceAssistance: false,
  },
  working_professional: {
    avoidStairs: false,
    preferStepFree: false,
    minimizeWalking: false,
    simplifiedInstructions: false,
    largeText: false,
    voiceAssistance: false,
  },
  senior_citizen: {
    avoidStairs: true,
    preferStepFree: true,
    minimizeWalking: true,
    simplifiedInstructions: true,
    largeText: true,
    voiceAssistance: false,
    extraTransferTime: true,
    speechRate: 'slow',
  },
  first_time_traveller: {
    simplifiedInstructions: true,
  },
  tourist: {
    simplifiedInstructions: true,
  },
  wheelchair_user: {
    avoidStairs: true,
    preferStepFree: true,
    minimizeWalking: true,
    wheelchairUser: true,
    extraTransferTime: true,
    staffAssistanceNeeded: true,
  },
  custom: {},
};

export const ASSISTANCE_NEED_IDS = [
  'finding_lift',
  'avoid_stairs',
  'finding_platform',
  'ticket_instructions',
  'finding_staff',
  'accessible_navigation',
  'language_barrier',
] as const;

export const ACCESSIBILITY_ISSUE_CATEGORY_IDS = [
  'obstructed_passage',
  'damaged_signage',
  'accessibility_barrier',
  'blocked_ramp',
  'unclear_passenger_info',
  'other_infrastructure',
] as const;

export const FEATURE_CATALOG: Record<FeatureId, FeatureCapability> = {
  home: {
    id: 'home',
    route: '/',
    implemented: true,
    status: 'ready',
    phase: 'phase-1',
    requiresGemini: false,
    requiresTransitData: false,
  },
  journeyPlanner: {
    id: 'journeyPlanner',
    route: '/journey-planner',
    implemented: true,
    status: 'ready',
    phase: 'phase-3',
    requiresGemini: false,
    requiresTransitData: true,
  },
  indoorNavigation: {
    id: 'indoorNavigation',
    route: '/indoor-navigation',
    implemented: true,
    status: 'ready',
    phase: 'phase-5',
    requiresGemini: false,
    requiresTransitData: true,
  },
  visualNavigator: {
    id: 'visualNavigator',
    route: '/visual-navigator',
    implemented: true,
    status: 'ready',
    phase: 'phase-2',
    requiresGemini: true,
    requiresTransitData: false,
  },
  announcementInterpreter: {
    id: 'announcementInterpreter',
    route: '/announcement-interpreter',
    implemented: true,
    status: 'ready',
    phase: 'phase-5',
    requiresGemini: true,
    requiresTransitData: false,
  },
  aiAssistant: {
    id: 'aiAssistant',
    route: '/assistant',
    implemented: true,
    status: 'ready',
    phase: 'phase-2',
    requiresGemini: true,
    requiresTransitData: true,
  },
  journeyRecovery: {
    id: 'journeyRecovery',
    route: '/journey-recovery',
    implemented: true,
    status: 'ready',
    phase: 'phase-3',
    requiresGemini: false,
    requiresTransitData: true,
  },
  smartAssistanceCard: {
    id: 'smartAssistanceCard',
    route: '/assistance-card',
    implemented: true,
    status: 'ready',
    phase: 'phase-5',
    requiresGemini: true,
    requiresTransitData: false,
  },
  issueReporting: {
    id: 'issueReporting',
    route: '/report-issue',
    implemented: true,
    status: 'ready',
    phase: 'phase-5',
    requiresGemini: true,
    requiresTransitData: true,
  },
  preferences: {
    id: 'preferences',
    route: '/preferences',
    implemented: true,
    status: 'ready',
    phase: 'phase-1',
    requiresGemini: false,
    requiresTransitData: false,
  },
  aboutResponsibleAi: {
    id: 'aboutResponsibleAi',
    route: '/about',
    implemented: true,
    status: 'ready',
    phase: 'phase-1',
    requiresGemini: false,
    requiresTransitData: false,
  },
  emergencyAssistance: {
    id: 'emergencyAssistance',
    route: '/emergency-assistance',
    implemented: true,
    status: 'ready',
    phase: 'phase-5',
    requiresGemini: false,
    requiresTransitData: true,
  },
};
