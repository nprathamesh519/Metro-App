import type {
  AiApiResponse,
  PassengerMobilityContext,
  StationOperationalStatus,
  SupportedLanguage,
  TransitLineId,
  TransitStation,
} from './types.js';

export type IndoorNodeType =
  | 'entrance'
  | 'exit'
  | 'ticket_counter'
  | 'platform'
  | 'lift'
  | 'escalator'
  | 'stairs'
  | 'help_desk'
  | 'toilet'
  | 'interchange_area'
  | 'concourse'
  | 'corridor';

export type IndoorConnectionType =
  | 'walkway'
  | 'corridor'
  | 'lift'
  | 'escalator'
  | 'stairs'
  | 'ramp'
  | 'gate';

export type IndoorMapAvailability = 'available' | 'unavailable';
export type IndoorEdgeAccessibilityStatus = 'step_free' | 'not_step_free' | 'unknown';
export type IndoorVerificationStatus = 'verified' | 'unverified';

export type IndoorDirectionType =
  | 'enter'
  | 'proceed'
  | 'turn_left'
  | 'turn_right'
  | 'go_up'
  | 'go_down'
  | 'take_lift'
  | 'take_escalator'
  | 'take_stairs'
  | 'take_ramp'
  | 'arrive';

export interface IndoorFloor {
  floorId: string;
  level: number;
  name: string;
}

export interface IndoorLocationItem {
  locationId: string;
  nodeId: string;
  name: string;
  type: IndoorNodeType;
  floorId: string;
  accessibleNote?: string | null;
  isStartSelectable: boolean;
  isDestinationSelectable: boolean;
}

export interface IndoorFacilityItem {
  facilityId: string;
  name: string;
  type: IndoorNodeType | IndoorConnectionType;
  floorId: string | null;
  documentedAvailable: boolean | null;
  liveOperationalStatus: string;
  note: string;
}

export interface IndoorNavigationNode {
  nodeId: string;
  name: string;
  type: IndoorNodeType;
  floorId: string;
  floorLevel: number;
  coordinates: { x: number; y: number } | null;
}

export interface IndoorNavigationEdge {
  fromNodeId: string;
  toNodeId: string;
  connectionType: IndoorConnectionType;
  distanceMeters: number | null;
  stepFreeStatus: IndoorEdgeAccessibilityStatus;
  verificationStatus: IndoorVerificationStatus;
  bidirectional: boolean;
}

export interface IndoorQrStartPoint {
  qrCode: string;
  locationId: string;
  nodeId: string;
}

export interface StationIndoorMap {
  stationId: string;
  stationName: string;
  lines: TransitLineId[];
  operationalStatus: StationOperationalStatus;
  mapAvailability: IndoorMapAvailability;
  unavailableReason?: string;
  floors: IndoorFloor[];
  locations: IndoorLocationItem[];
  facilities: IndoorFacilityItem[];
  navigationNodes: IndoorNavigationNode[];
  navigationEdges: IndoorNavigationEdge[];
  qrStartPoints: IndoorQrStartPoint[];
  accessibilityProperties: {
    liftsDocumented: boolean | null;
    rampsDocumented: boolean | null;
    tactilePathwaysDocumented: boolean | null;
    accessibleRestroomsDocumented: boolean | null;
    audioAnnouncementsDocumented: boolean | null;
    liveLiftStatus: 'unknown_requires_confirmation' | 'unavailable_station_not_operational';
    note: string;
  };
  sourceReference: string;
  sourceUrl: string;
  verificationDate: string;
}

export interface IndoorStationSummary {
  stationId: string;
  name: string;
  lines: TransitLineId[];
  isInterchange: boolean;
  operationalStatus: StationOperationalStatus;
  statusNote?: string;
  mapAvailability: IndoorMapAvailability;
  unavailableReason?: string;
  locationCount: number;
  facilityCount: number;
  documentedAccessibility: TransitStation['documentedAccessibility'];
  sourceReference: string;
  sourceUrl: string;
  verificationDate: string;
}

export interface IndoorRouteStep {
  stepNumber: number;
  nodeId: string;
  fromName: string;
  toName: string;
  floorId: string;
  floorName: string;
  direction: IndoorDirectionType;
  connectionType: IndoorConnectionType | null;
  iconType: IndoorNodeType | IndoorConnectionType;
  distanceMeters: number | null;
  accessibilityNote: string | null;
  description: string;
}

export interface IndoorRouteResult {
  stationId: string;
  stationName: string;
  reachable: boolean;
  sameLocation: boolean;
  startLocation: {
    locationId: string;
    nodeId: string;
    name: string;
    floorId: string;
  };
  destinationLocation: {
    locationId: string;
    nodeId: string;
    name: string;
    floorId: string;
  };
  pathNodeIds: string[];
  floorsTraversed: string[];
  totalDistanceMeters: number | null;
  accessibilityUsed: {
    avoidStairs: boolean;
    preferStepFree: boolean;
    minimizeWalking: boolean;
    stepFreeVerified: boolean;
    liveConfirmationRequired: boolean;
    notes: string[];
  };
  steps: IndoorRouteStep[];
  sourceReference: string;
  sourceUrl: string;
  verificationDate: string;
  reasonIfUnavailable?: string;
}

export interface IndoorFacilitiesResponse {
  stationId: string;
  stationName: string;
  operationalStatus: StationOperationalStatus;
  mapAvailability: IndoorMapAvailability;
  facilities: IndoorFacilityItem[];
  accessibilityProperties: StationIndoorMap['accessibilityProperties'];
  liveConfirmationRequired: true;
  sourceReference: string;
  sourceUrl: string;
  verificationDate: string;
}

export interface IndoorQrResolveResponse {
  valid: boolean;
  stationId: string;
  stationName: string;
  locationId: string;
  locationName: string;
  floorId: string;
  mapAvailability: IndoorMapAvailability;
  sourceReference: string;
}

export interface IndoorAssistRequest {
  route: IndoorRouteResult;
  question?: string;
  language: SupportedLanguage;
  context: PassengerMobilityContext;
}

export type IndoorAssistResponse = AiApiResponse;
