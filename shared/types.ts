import type { IndoorRouteResult } from './indoorTypes.js';

import type {
  EmergencyCategoryId,
  EmergencyContactItem,
  EmergencySituationGuidance,
  EmergencySituationId,
} from './emergency.js';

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

export type SpeechRatePreference = 'slow' | 'normal' | 'fast';

export interface PassengerPreferences {
  profile: PassengerProfileId;
  avoidStairs: boolean;
  preferStepFree: boolean;
  minimizeWalking: boolean;
  simplifiedInstructions: boolean;
  largeText: boolean;
  voiceAssistance: boolean;
  wheelchairUser?: boolean;
  extraTransferTime?: boolean;
  staffAssistanceNeeded?: boolean;
  highContrast?: boolean;
  screenReaderFriendly?: boolean;
  hearingImpaired?: boolean;
  visualAlerts?: boolean;
  speechRate?: SpeechRatePreference;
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
    confirmedFeatures?: string[];
    unavailableData?: string[];
    staffConfirmationItems?: string[];
  };
  simpleSteps?: Record<SupportedLanguage, string[]>;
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

export type RecoveryScenario =
  | 'missed_train'
  | 'wrong_train'
  | 'wrong_direction'
  | 'missed_interchange'
  | 'missed_stop'
  | 'wrong_station'
  | 'destination_change'
  | 'platform_confusion'
  | 'accessible_alternative'
  | 'wrong_route'
  | 'disruption'
  | 'other';

export type RecoveryStatusLabel =
  | 'route_calculated'
  | 'passenger_information_needed'
  | 'information_unavailable'
  | 'staff_confirmation_recommended';

export interface RecoveryComparisonSummary {
  originalOriginName?: string;
  originalDestinationName?: string;
  originalTotalStops?: number | null;
  newTotalStops: number;
  stopDifference?: number | null;
  destinationChanged: boolean;
}

export interface RecoveryAssessment {
  scenario: RecoveryScenario;
  statusLabel: RecoveryStatusLabel;
  headline: string;
  nextAction: string;
  recoverySteps: string[];
  verifiedFacts: string[];
  staffConfirmationNotes: string[];
  missingInformation: string[];
  comparison?: RecoveryComparisonSummary;
  liveDisruptionNote?: string;
}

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
    wheelchairUser?: boolean;
    extraTransferTime?: boolean;
    staffAssistanceNeeded?: boolean;
    highContrast?: boolean;
    screenReaderFriendly?: boolean;
    hearingImpaired?: boolean;
    visualAlerts?: boolean;
    speechRate?: SpeechRatePreference;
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

export type AgentIntent =
  | 'route_planning'
  | 'station_information'
  | 'platform_guidance'
  | 'accessibility_assistance'
  | 'missed_stop_recovery'
  | 'wrong_route_recovery'
  | 'journey_disruption'
  | 'visual_sign_interpretation'
  | 'announcement_translation'
  | 'emergency_assistance'
  | 'staff_assistance'
  | 'general_metro_information'
  | 'clarification_needed'
  | 'off_topic_redirect';

export type AiToolName =
  | 'getStationInfo'
  | 'calculateRoute'
  | 'getAccessibilityInfo'
  | 'getJourneyContext'
  | 'recoverJourney'
  | 'getDocumentedStationFacilities'
  | 'getIndoorNavigationRoute'
  | 'analyzeMetroSign'
  | 'interpretMetroAnnouncement'
  | 'generateAssistanceCard'
  | 'prepareAccessibilityReport'
  | 'getEmergencyGuidance';

export interface AiToolExecutionEvent {
  toolName: AiToolName;
  argsSummary: Record<string, unknown>;
  status: 'ok' | 'error';
  attemptStatus?: 'ok' | 'error' | 'timeout' | 'budget_blocked' | 'duplicate_skipped' | 'invalid_args' | 'rejected';
  durationMs?: number;
  sourceRefs: string[];
  summary: string;
}

export interface AgentIntentAnalysis {
  intent: AgentIntent;
  understoodRequest: string;
  currentStation: string | null;
  destination: string | null;
  preferredLanguage: SupportedLanguage;
  passengerProfile: PassengerProfileId;
  accessibilityRequirements: string[];
  journeyStage: JourneyStage;
  requiredInformation: string[];
  missingInformation: string[];
}

export interface AiDecisionTrace {
  preferencesApplied: {
    profile: PassengerProfileId;
    language: SupportedLanguage;
    activeAccessibilityFlags: string[];
  };
  toolsExecuted: AiToolExecutionEvent[];
  unknownsIdentified: string[];
  understoodRequest?: string;
  intentAnalysis?: AgentIntentAnalysis;
  verifiedInformation?: string[];
  recommendedNextAction?: string;
  stagesCompleted?: string[];
}

export type VisionArrowDirection =
  | 'left'
  | 'right'
  | 'straight'
  | 'up'
  | 'down'
  | 'exit'
  | 'platform'
  | 'unclear';

export type VisionFacilityType =
  | 'lift'
  | 'escalator'
  | 'staircase'
  | 'exit'
  | 'entrance'
  | 'ticket_counter'
  | 'help_desk'
  | 'toilet'
  | 'wheelchair_accessible'
  | 'tactile_guidance'
  | 'other';

export interface VisionExtractedTextItem {
  originalText: string;
  detectedLanguage: string;
  translatedText: string;
  uncertain: boolean;
  locationHint?: string;
}

export interface VisionDetectedSign {
  category: string;
  title: string;
  rawText: string;
  meaning: string;
}

export interface VisionDetectedArrow {
  direction: VisionArrowDirection;
  associatedText: string;
  evidence: string;
  clarity: 'clear' | 'uncertain';
}

export interface VisionDetectedFacility {
  facilityType: VisionFacilityType;
  name: string;
  recognitionStatus: 'visually_observed' | 'verified_station_data' | 'not_confirmed';
  visualEvidence: string;
  extractedSignText: string;
  explanation: string;
}

export interface VisionPlatformInformation {
  detectedStationName: string | null;
  detectedLine: string | null;
  platformNumbers: string[];
  directionBoards: string[];
  datasetVerificationStatus: 'verified_match' | 'conflict_warning' | 'unconfirmed' | 'not_applicable';
  datasetWarning: string | null;
}

export interface VisionImageQualityReport {
  assessment: 'clear' | 'blurry' | 'dark' | 'overexposed' | 'unreadable_text' | 'unrelated_image';
  warnings: string[];
  suggestions: string[];
}

export interface VisualNavigatorAnalysis {
  detectedLanguage: string;
  extractedText: VisionExtractedTextItem[];
  detectedSigns: VisionDetectedSign[];
  detectedArrows: VisionDetectedArrow[];
  detectedFacilities: VisionDetectedFacility[];
  platformInformation: VisionPlatformInformation;
  imageQuality: VisionImageQualityReport;
}

export interface AgentStructuredResponse {
  intent: AgentIntent;
  understoodRequest: string;
  summary: string;
  recommendedActions: string[];
  routeInformation: DeterministicRouteResult | null;
  indoorRouteInformation?: IndoorRouteResult | null;
  accessibilityInformation: string[];
  assistanceCard?: SmartAssistanceCardContent | null;
  toolsExecuted: AiToolExecutionEvent[];
  preferencesApplied: string[];
  verifiedInformation: string[];
  unknownInformation: string[];
  requiresStaffConfirmation: boolean;
  clarificationQuestion: string | null;
  language: SupportedLanguage;
  fallbackUsed?: boolean;
}

export interface AiApiResponse {
  guidance: StructuredMobilityGuidance;
  visualAnalysis?: VisualNavigatorAnalysis;
  announcementAnalysis?: AnnouncementGuidance;
  agentResponse?: AgentStructuredResponse;
  trace?: AiDecisionTrace;
  meta: {
    requestId: string;
    model: string;
    provider: 'gemini-api' | 'vertex-ai' | 'groq' | 'cloudflare' | 'openrouter';
    providerSlot?: string;
    alternativeProviderUsed?: boolean;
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
    provider: 'gemini-api' | 'vertex-ai' | 'groq' | 'cloudflare' | 'openrouter';
    providerSlot?: string;
    alternativeProviderUsed?: boolean;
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
    provider: 'gemini-api' | 'vertex-ai' | 'groq' | 'cloudflare' | 'openrouter';
    providerSlot?: string;
    alternativeProviderUsed?: boolean;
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
    provider: 'gemini-api' | 'vertex-ai' | 'groq' | 'cloudflare' | 'openrouter';
    providerSlot?: string;
    alternativeProviderUsed?: boolean;
    latencyMs: number;
    usage?: AiUsageMetadata;
  };
}

export interface JourneyPlanResponse {
  route: DeterministicRouteResult;
}

export interface JourneyRecoveryResponse {
  scenario: RecoveryScenario;
  route: DeterministicRouteResult | null;
  recovery?: RecoveryAssessment;
  stationInfo?: TransitStation;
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
  | 'indoorNavigation'
  | 'visualNavigator'
  | 'announcementInterpreter'
  | 'aiAssistant'
  | 'journeyRecovery'
  | 'smartAssistanceCard'
  | 'issueReporting'
  | 'preferences'
  | 'aboutResponsibleAi'
  | 'emergencyAssistance';

export interface EmergencyStationDetails {
  stationId: string | null;
  stationName: string | null;
  operationalStatus?: StationOperationalStatus;
  lines: Array<{ lineId: TransitLineId; name: string; colorHex: string }>;
  documentedAccessibility: string[];
  indoorMapAvailable: boolean;
  stationSpecificInfoAvailable: boolean;
  notice: string;
}

export interface EmergencyInfoResponse {
  language: SupportedLanguage;
  category: EmergencyCategoryId;
  situation: EmergencySituationId;
  guidance: EmergencySituationGuidance;
  contacts: EmergencyContactItem[];
  serviceDisclaimer: string;
  reportDisclaimer: string;
  stationInfo: EmergencyStationDetails | null;
}

export interface EmergencyAssistResponse {
  category: EmergencyCategoryId;
  situation: EmergencySituationId;
  guidance: EmergencySituationGuidance;
  contacts: EmergencyContactItem[];
  stationInfo: EmergencyStationDetails | null;
  aiNote: string | null;
  aiUsed: boolean;
  clarificationQuestion: string | null;
  serviceDisclaimer: string;
}

export interface EmergencyReportResponse {
  accepted: boolean;
  reportId: string;
  submittedAt: string;
  category: EmergencyCategoryId;
  situation: EmergencySituationId;
  stationName: string | null;
  immediateAssistanceRequired: boolean;
  dispatchedToStaff: false;
  notice: string;
  guidance: EmergencySituationGuidance;
  contacts: EmergencyContactItem[];
}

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
