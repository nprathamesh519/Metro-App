export type SupportedLanguage = 'en' | 'mr' | 'hi';

export type PassengerProfileId =
  | 'regular_commuter'
  | 'student'
  | 'working_professional'
  | 'senior_citizen'
  | 'first_time_traveller'
  | 'tourist'
  | 'wheelchair_user'
  | 'custom';

export interface PassengerPreferences {
  profile: PassengerProfileId;
  avoidStairs: boolean;
  preferStepFree: boolean;
  minimizeWalking: boolean;
  simplifiedInstructions: boolean;
  largeText: boolean;
  voiceAssistance: boolean;
  language: SupportedLanguage;
  updatedAt: string;
}

export type TransitLineId = 'purple' | 'aqua';
export type StationOperationalStatus = 'operational' | 'non_operational';

export interface StationDocumentedAccessibility {
  liftsDocumented: boolean | null;
  rampsDocumented: boolean | null;
  tactilePathwaysDocumented: boolean | null;
  accessibleRestroomsDocumented: boolean | null;
  audioAnnouncementsDocumented: boolean | null;
  liveOperationalStatus: string;
  note: string;
}

export interface TransitStation {
  stationId: string;
  networkId: string;
  name: string;
  aliases: string[];
  lines: TransitLineId[];
  isInterchange: boolean;
  operationalStatus: StationOperationalStatus;
  statusNote?: string;
  sourceUrl: string;
  verificationDate: string;
  documentedAccessibility: StationDocumentedAccessibility;
}

export interface TransitLine {
  lineId: TransitLineId;
  name: string;
  corridor: string;
  colorHex: string;
  sourceUrl: string;
  verificationDate: string;
  stationOrder: string[];
}

export interface RouteSegment {
  lineId: TransitLineId;
  lineName: string;
  lineColorHex: string;
  fromStationId: string;
  fromStationName: string;
  toStationId: string;
  toStationName: string;
  directionLabel: string;
  stations: Array<{
    stationId: string;
    name: string;
    isInterchange: boolean;
  }>;
  stopCount: number;
}

export interface DeterministicRouteResult {
  reachable: boolean;
  sameStation: boolean;
  origin: {
    stationId: string;
    name: string;
    operationalStatus: StationOperationalStatus;
  };
  destination: {
    stationId: string;
    name: string;
    operationalStatus: StationOperationalStatus;
  };
  totalStops: number;
  interchangeCount: number;
  interchanges: Array<{
    stationId: string;
    name: string;
    fromLineId: TransitLineId;
    toLineId: TransitLineId;
  }>;
  segments: RouteSegment[];
  orderedStations: Array<{
    stationId: string;
    name: string;
    lines: TransitLineId[];
    isInterchange: boolean;
  }>;
  skippedNonOperationalStations: string[];
  travelTimeMinutes: null;
  fareInr: null;
  walkingDistanceMeters: null;
  accessibilityAssessment: {
    preferenceApplied: boolean;
    documentedStepFreeSupport: 'documented' | 'unavailable' | 'not_requested';
    liveStatusConfirmationRequired: boolean;
    notes: string[];
  };
  limitations: string[];
  sourceRef: string;
  sourceUrl: string;
  verificationDate: string;
  reasonIfUnreachable?: string;
}

export interface DraftJourneyContext {
  originId?: string;
  origin: string;
  destinationId?: string;
  destination: string;
  currentStationId?: string;
  currentStation?: string;
  journeyStage: JourneyStage;
  selectedRoute: DeterministicRouteResult | null;
  updatedAt: string;
}

export type JourneyStage =
  | 'pre_trip'
  | 'entering_station'
  | 'concourse'
  | 'platform'
  | 'on_train'
  | 'interchange'
  | 'exiting'
  | 'disruption';

export type RecoveryScenario = 'missed_stop' | 'wrong_route' | 'disruption';

export interface PassengerMobilityContext {
  profile: PassengerProfileId;
  language: SupportedLanguage;
  accessibility: {
    avoidStairs: boolean;
    preferStepFree: boolean;
    minimizeWalking: boolean;
    simplifiedInstructions: boolean;
    largeText: boolean;
    voiceAssistance: boolean;
  };
  journey: {
    originId?: string;
    origin?: string;
    destinationId?: string;
    destination?: string;
    currentStationId?: string;
    currentStation?: string;
    journeyStage: JourneyStage;
    selectedRouteSummary?: string;
  };
}

export type EvidenceCategory = 'VERIFIED' | 'OBSERVED' | 'UNCONFIRMED';

export interface EvidenceItem {
  category: EvidenceCategory;
  detail: string;
  sourceRef?: string;
}

export interface StructuredMobilityGuidance {
  intent: string;
  language: SupportedLanguage;
  observations: string[];
  summary: string;
  nextActions: string[];
  accessibilityNotes: string[];
  evidence: EvidenceItem[];
  unknownInformation: string[];
  clarificationQuestion: string | null;
  requiresStaffConfirmation: boolean;
}

export interface AiUsageMetadata {
  promptTokens?: number;
  candidateTokens?: number;
  totalTokens?: number;
}

export type AiToolName =
  | 'getStationInfo'
  | 'calculateRoute'
  | 'getAccessibilityInfo'
  | 'getJourneyContext'
  | 'recoverJourney';

export interface AiToolExecutionEvent {
  toolName: AiToolName;
  argsSummary: Record<string, unknown>;
  status: 'ok' | 'error';
  sourceRefs: string[];
  summary: string;
}

export interface AiDecisionTrace {
  preferencesApplied: {
    profile: PassengerProfileId;
    language: SupportedLanguage;
    activeAccessibilityFlags: string[];
  };
  toolsExecuted: AiToolExecutionEvent[];
  unknownsIdentified: string[];
}

export interface AiApiResponse {
  guidance: StructuredMobilityGuidance;
  trace?: AiDecisionTrace;
  meta: {
    requestId: string;
    model: string;
    provider: 'gemini-api' | 'vertex-ai';
    latencyMs: number;
    usage?: AiUsageMetadata;
    downgradedVerifiedClaims: number;
  };
}

export type AssistanceNeedId =
  | 'finding_lift'
  | 'avoid_stairs'
  | 'finding_platform'
  | 'ticket_instructions'
  | 'finding_staff'
  | 'accessible_navigation'
  | 'language_barrier';

export type AccessibilityIssueCategoryId =
  | 'obstructed_passage'
  | 'damaged_signage'
  | 'accessibility_barrier'
  | 'blocked_ramp'
  | 'unclear_passenger_info'
  | 'other_infrastructure';

export interface AnnouncementGuidance {
  language: SupportedLanguage;
  clarity: 'clear' | 'partially_unclear' | 'unclear';
  heardAudioLanguage: string;
  transcriptOrSummary: string;
  translatedSummary: string;
  recommendedNextAction: string[];
  mentionedStationsOrPlatforms: string[];
  unclearOrUnconfirmedDetails: string[];
  clarificationPrompt: string | null;
  requiresStaffConfirmation: boolean;
  evidence: EvidenceItem[];
}

export interface AnnouncementAiResponse {
  announcement: AnnouncementGuidance;
  meta: {
    requestId: string;
    model: string;
    provider: 'gemini-api' | 'vertex-ai';
    latencyMs: number;
    usage?: AiUsageMetadata;
    downgradedVerifiedClaims: number;
  };
}

export interface SmartAssistanceCardContent {
  titleEn: string;
  titleMr: string;
  titleHi: string;
  messageEn: string;
  messageMr: string;
  messageHi: string;
  stationContextLabel: string | null;
  disclaimerNote: string;
}

export interface SmartAssistanceCardResponse {
  card: SmartAssistanceCardContent;
  meta: {
    requestId: string;
    model: string;
    provider: 'gemini-api' | 'vertex-ai';
    latencyMs: number;
    usage?: AiUsageMetadata;
  };
}

export interface AccessibilityIssueReport {
  issueCategory: AccessibilityIssueCategoryId;
  issueCategoryLabel: string;
  confirmedStation: string;
  observedInformation: string[];
  passengerImpact: string;
  description: string;
  suggestedCorrectiveAction: string[];
  unconfirmedInformation: string[];
  timestamp: string;
  requiresPassengerReview: true;
}

export interface IssueReportResponse {
  report: AccessibilityIssueReport;
  meta: {
    requestId: string;
    model: string;
    provider: 'gemini-api' | 'vertex-ai';
    latencyMs: number;
    usage?: AiUsageMetadata;
  };
}

export interface JourneyPlanResponse {
  route: DeterministicRouteResult;
}

export interface JourneyRecoveryResponse {
  scenario: RecoveryScenario;
  route: DeterministicRouteResult;
  explanation: AiApiResponse | null;
  explanationUnavailableReason?: string;
}

export interface ConversationHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export type FeatureId =
  | 'home'
  | 'journeyPlanner'
  | 'visualNavigator'
  | 'announcementInterpreter'
  | 'aiAssistant'
  | 'journeyRecovery'
  | 'smartAssistanceCard'
  | 'issueReporting'
  | 'preferences'
  | 'aboutResponsibleAi';

export interface FeatureCapability {
  id: FeatureId;
  route: string;
  implemented: boolean;
  status: 'ready' | 'upcoming';
  phase: 'phase-1' | 'phase-2' | 'phase-3' | 'phase-4' | 'phase-5';
  requiresGemini: boolean;
  requiresTransitData: boolean;
}

export interface HealthResponse {
  status: 'ok';
  service: string;
  version: string;
  environment: 'development' | 'production' | 'test';
  uptimeSeconds: number;
  timestamp: string;
}

export interface CapabilitiesResponse {
  service: string;
  version: string;
  phase: 'phase-5';
  gemini: {
    configured: boolean;
    authMode: 'gemini-api' | 'vertex-ai' | 'none';
    provider: 'google-genai';
    model: string;
    endpointsImplemented: boolean;
    activeEndpoints: string[];
    functionCallingEnabled: boolean;
    status: 'ready' | 'unconfigured';
  };
  storage: {
    clientPersistence: 'localStorage';
    transitDatasetLoaded: boolean;
    transitDatasetStatus: 'unpopulated' | 'loaded';
    stationCount: number;
    operationalStationCount: number;
  };
  languages: SupportedLanguage[];
  features: Record<FeatureId, FeatureCapability>;
  timestamp: string;
}
