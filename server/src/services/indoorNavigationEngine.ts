import type {
  IndoorConnectionType,
  IndoorDirectionType,
  IndoorFloor,
  IndoorNavigationEdge,
  IndoorNavigationNode,
  IndoorRouteResult,
  IndoorRouteStep,
  StationIndoorMap,
} from '../../../shared/indoorTypes.js';
import type { SupportedLanguage } from '../../../shared/types.js';
import { AppError } from '../middleware/errorHandler.js';
import type { IndoorMapRepository } from './indoorMapRepository.js';

export interface IndoorRoutePreferencesInput {
  avoidStairs?: boolean;
  preferStepFree?: boolean;
  minimizeWalking?: boolean;
}

interface DirectedEdge {
  edge: IndoorNavigationEdge;
  toNodeId: string;
}

interface DijkstraEntry {
  nodeId: string;
  cost: number;
}

function getEdgeWeight(
  edge: IndoorNavigationEdge,
  prefs: IndoorRoutePreferencesInput,
): number | null {
  const avoidStairs = Boolean(prefs.avoidStairs);
  const preferStepFree = Boolean(prefs.preferStepFree);
  const minimizeWalking = Boolean(prefs.minimizeWalking);

  if (edge.verificationStatus !== 'verified') {
    return null;
  }

  if (avoidStairs && (edge.connectionType === 'stairs' || edge.stepFreeStatus === 'not_step_free')) {
    return null;
  }

  let weight = minimizeWalking && edge.distanceMeters !== null ? Math.max(1, edge.distanceMeters) : 10;

  if (preferStepFree) {
    if (edge.connectionType === 'stairs' || edge.stepFreeStatus === 'not_step_free') {
      weight += 500;
    } else if (edge.stepFreeStatus === 'unknown') {
      weight += 60;
    }
  }

  return weight;
}

function buildAdjacency(
  edges: IndoorNavigationEdge[],
  prefs: IndoorRoutePreferencesInput,
): Map<string, DirectedEdge[]> {
  const adj = new Map<string, DirectedEdge[]>();
  const pushEdge = (fromId: string, toId: string, edge: IndoorNavigationEdge) => {
    const list = adj.get(fromId) ?? [];
    list.push({ edge, toNodeId: toId });
    adj.set(fromId, list);
  };

  for (const edge of edges) {
    if (getEdgeWeight(edge, prefs) === null) {
      continue;
    }
    pushEdge(edge.fromNodeId, edge.toNodeId, edge);
    if (edge.bidirectional) {
      pushEdge(edge.toNodeId, edge.fromNodeId, edge);
    }
  }
  return adj;
}

function findShortestNodePath(
  startNodeId: string,
  destNodeId: string,
  edges: IndoorNavigationEdge[],
  prefs: IndoorRoutePreferencesInput,
): { nodePath: string[]; edgePath: IndoorNavigationEdge[] } | null {
  const adj = buildAdjacency(edges, prefs);
  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: IndoorNavigationEdge } | null>();
  const queue: DijkstraEntry[] = [];

  dist.set(startNodeId, 0);
  prev.set(startNodeId, null);
  queue.push({ nodeId: startNodeId, cost: 0 });

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const curr = queue.shift()!;
    if (curr.cost > (dist.get(curr.nodeId) ?? Number.POSITIVE_INFINITY)) {
      continue;
    }
    if (curr.nodeId === destNodeId) {
      break;
    }

    for (const next of adj.get(curr.nodeId) ?? []) {
      const weight = getEdgeWeight(next.edge, prefs);
      if (weight === null) {
        continue;
      }
      const nextCost = curr.cost + weight;
      if (nextCost < (dist.get(next.toNodeId) ?? Number.POSITIVE_INFINITY)) {
        dist.set(next.toNodeId, nextCost);
        prev.set(next.toNodeId, { nodeId: curr.nodeId, edge: next.edge });
        queue.push({ nodeId: next.toNodeId, cost: nextCost });
      }
    }
  }

  if (!prev.has(destNodeId)) {
    return null;
  }

  const nodePath: string[] = [];
  const edgePath: IndoorNavigationEdge[] = [];
  let cursor: string | null = destNodeId;
  while (cursor) {
    nodePath.unshift(cursor);
    const parent: { nodeId: string; edge: IndoorNavigationEdge } | null =
      prev.get(cursor) ?? null;
    if (parent) {
      edgePath.unshift(parent.edge);
      cursor = parent.nodeId;
    } else {
      cursor = null;
    }
  }

  return { nodePath, edgePath };
}

function computeDirection(
  prevNode: IndoorNavigationNode | null,
  currNode: IndoorNavigationNode,
  nextNode: IndoorNavigationNode,
  connectionType: IndoorConnectionType,
): IndoorDirectionType {
  if (currNode.floorLevel !== nextNode.floorLevel) {
    if (connectionType === 'lift') return 'take_lift';
    if (connectionType === 'stairs') return 'take_stairs';
    if (connectionType === 'escalator') return 'take_escalator';
    if (connectionType === 'ramp') return 'take_ramp';
    return nextNode.floorLevel > currNode.floorLevel ? 'go_up' : 'go_down';
  }

  if (connectionType === 'ramp') return 'take_ramp';
  if (connectionType === 'lift') return 'take_lift';

  if (prevNode?.coordinates && currNode.coordinates && nextNode.coordinates) {
    const dx1 = currNode.coordinates.x - prevNode.coordinates.x;
    const dy1 = currNode.coordinates.y - prevNode.coordinates.y;
    const dx2 = nextNode.coordinates.x - currNode.coordinates.x;
    const dy2 = nextNode.coordinates.y - currNode.coordinates.y;
    const len1 = Math.hypot(dx1, dy1);
    const len2 = Math.hypot(dx2, dy2);
    if (len1 > 1 && len2 > 1) {
      const sinTheta = (dx1 * dy2 - dy1 * dx2) / (len1 * len2);
      if (sinTheta > 0.35) return 'turn_right';
      if (sinTheta < -0.35) return 'turn_left';
    }
  }

  return 'proceed';
}

function formatLocalizedStepText(
  lang: SupportedLanguage,
  direction: IndoorDirectionType,
  fromName: string,
  toName: string,
  targetFloorName: string,
): string {
  if (lang === 'mr') {
    switch (direction) {
      case 'enter':
        return `${fromName} येथून सुरुवात करून ${toName} कडे जा.`;
      case 'take_lift':
        return `${fromName} येथून लिफ्टने ${targetFloorName} (${toName}) वर जा.`;
      case 'take_stairs':
        return `${fromName} येथून पायऱ्यांनी ${targetFloorName} (${toName}) वर जा.`;
      case 'take_escalator':
        return `${fromName} येथून सरकत्या जिन्याने ${targetFloorName} (${toName}) वर जा.`;
      case 'take_ramp':
        return `${fromName} येथून रॅम्पवरून ${toName} कडे जा.`;
      case 'go_up':
        return `${targetFloorName} वर जाण्यासाठी ${toName} कडे जा.`;
      case 'go_down':
        return `खाली ${targetFloorName} वर जाण्यासाठी ${toName} कडे जा.`;
      case 'turn_left':
        return `${fromName} येथे डावीकडे वळून ${toName} कडे जा.`;
      case 'turn_right':
        return `${fromName} येथे उजवीकडे वळून ${toName} कडे जा.`;
      case 'arrive':
        return `तुम्ही ${toName} (${targetFloorName}) येथे पोहोचला आहात.`;
      default:
        return `${fromName} पासून सरळ ${toName} कडे पुढे जा.`;
    }
  }

  if (lang === 'hi') {
    switch (direction) {
      case 'enter':
        return `${fromName} से शुरू करके ${toName} की ओर जाएं।`;
      case 'take_lift':
        return `${fromName} से लिफ़्ट लेकर ${targetFloorName} (${toName}) पर जाएं।`;
      case 'take_stairs':
        return `${fromName} से सीढ़ियों द्वारा ${targetFloorName} (${toName}) पर जाएं।`;
      case 'take_escalator':
        return `${fromName} से एस्केलेटर द्वारा ${targetFloorName} (${toName}) पर जाएं।`;
      case 'take_ramp':
        return `${fromName} से रैंप के रास्ते ${toName} की ओर जाएं।`;
      case 'go_up':
        return `ऊपर ${targetFloorName} के लिए ${toName} की ओर जाएं।`;
      case 'go_down':
        return `नीचे ${targetFloorName} के लिए ${toName} की ओर जाएं।`;
      case 'turn_left':
        return `${fromName} पर बाईं ओर मुड़कर ${toName} की तरफ़ जाएं।`;
      case 'turn_right':
        return `${fromName} पर दाईं ओर मुड़कर ${toName} की तरफ़ जाएं।`;
      case 'arrive':
        return `आप ${toName} (${targetFloorName}) पर पहुंच गए हैं।`;
      default:
        return `${fromName} से सीधे ${toName} की ओर आगे बढ़ें।`;
    }
  }

  switch (direction) {
    case 'enter':
      return `Start at ${fromName} and follow signs toward ${toName}.`;
    case 'take_lift':
      return `Use the lift at ${fromName} to reach ${targetFloorName} (${toName}).`;
    case 'take_stairs':
      return `Use the stairs at ${fromName} to reach ${targetFloorName} (${toName}).`;
    case 'take_escalator':
      return `Use the escalator at ${fromName} to reach ${targetFloorName} (${toName}).`;
    case 'take_ramp':
      return `Follow the accessible ramp from ${fromName} toward ${toName}.`;
    case 'go_up':
      return `Go up to ${targetFloorName} toward ${toName}.`;
    case 'go_down':
      return `Go down to ${targetFloorName} toward ${toName}.`;
    case 'turn_left':
      return `Turn left at ${fromName} toward ${toName}.`;
    case 'turn_right':
      return `Turn right at ${fromName} toward ${toName}.`;
    case 'arrive':
      return `You have arrived at ${toName} (${targetFloorName}).`;
    default:
      return `Proceed straight from ${fromName} toward ${toName}.`;
  }
}

function getLiftStaffReminder(lang: SupportedLanguage): string {
  if (lang === 'mr') {
    return 'लिफ्ट सध्या सुरू आहे की नाही याची कृपया स्थानकावरील कर्मचाऱ्यांकडून खात्री करा.';
  }
  if (lang === 'hi') {
    return 'कृपया स्टेशन स्टाफ से पुष्टि करें कि लिफ़्ट अभी चालू है या नहीं।';
  }
  return 'Live lift status is not connected — please confirm with station staff that the lift is operational.';
}

export class IndoorNavigationEngine {
  private readonly repo: IndoorMapRepository;

  constructor(repo: IndoorMapRepository) {
    this.repo = repo;
  }

  public calculateIndoorRoute(params: {
    stationId: string;
    startLocationId: string;
    destinationLocationId: string;
    language?: SupportedLanguage;
    preferences?: IndoorRoutePreferencesInput;
  }): IndoorRouteResult {
    const language = params.language ?? 'en';
    const prefs = params.preferences ?? {};
    const mapData: StationIndoorMap = this.repo.getStationMap(params.stationId);

    if (mapData.operationalStatus !== 'operational') {
      throw new AppError(
        `${mapData.stationName} is documented as non-operational. Indoor navigation is unavailable.`,
        400,
        'STATION_NOT_OPERATIONAL',
      );
    }

    if (mapData.mapAvailability !== 'available') {
      throw new AppError(
        mapData.unavailableReason ??
          `Verified indoor station map for ${mapData.stationName} is currently unavailable.`,
        409,
        'INDOOR_MAP_UNAVAILABLE',
      );
    }

    const startLoc = mapData.locations.find(
      (loc) => loc.locationId === params.startLocationId || loc.nodeId === params.startLocationId,
    );
    if (!startLoc) {
      throw new AppError(
        `Starting location "${params.startLocationId}" was not found at ${mapData.stationName}.`,
        400,
        'INVALID_INDOOR_LOCATION',
      );
    }

    const destLoc = mapData.locations.find(
      (loc) =>
        loc.locationId === params.destinationLocationId ||
        loc.nodeId === params.destinationLocationId,
    );
    if (!destLoc) {
      throw new AppError(
        `Destination location "${params.destinationLocationId}" was not found at ${mapData.stationName}.`,
        400,
        'INVALID_INDOOR_LOCATION',
      );
    }

    const nodesById = new Map<string, IndoorNavigationNode>(
      mapData.navigationNodes.map((n) => [n.nodeId, n]),
    );
    const floorsById = new Map<string, IndoorFloor>(mapData.floors.map((f) => [f.floorId, f]));

    const startFloorName = floorsById.get(startLoc.floorId)?.name ?? startLoc.floorId;

    if (startLoc.nodeId === destLoc.nodeId) {
      return {
        stationId: mapData.stationId,
        stationName: mapData.stationName,
        reachable: true,
        sameLocation: true,
        startLocation: {
          locationId: startLoc.locationId,
          nodeId: startLoc.nodeId,
          name: startLoc.name,
          floorId: startLoc.floorId,
        },
        destinationLocation: {
          locationId: destLoc.locationId,
          nodeId: destLoc.nodeId,
          name: destLoc.name,
          floorId: destLoc.floorId,
        },
        pathNodeIds: [startLoc.nodeId],
        floorsTraversed: [startLoc.floorId],
        totalDistanceMeters: 0,
        accessibilityUsed: {
          avoidStairs: Boolean(prefs.avoidStairs),
          preferStepFree: Boolean(prefs.preferStepFree),
          minimizeWalking: Boolean(prefs.minimizeWalking),
          stepFreeVerified: true,
          liveConfirmationRequired: true,
          notes: [mapData.accessibilityProperties.note],
        },
        steps: [
          {
            stepNumber: 1,
            nodeId: destLoc.nodeId,
            fromName: startLoc.name,
            toName: destLoc.name,
            floorId: destLoc.floorId,
            floorName: startFloorName,
            direction: 'arrive',
            connectionType: null,
            iconType: destLoc.type,
            distanceMeters: 0,
            accessibilityNote: startLoc.accessibleNote ?? null,
            description: formatLocalizedStepText(
              language,
              'arrive',
              startLoc.name,
              destLoc.name,
              startFloorName,
            ),
          },
        ],
        sourceReference: mapData.sourceReference,
        sourceUrl: mapData.sourceUrl,
        verificationDate: mapData.verificationDate,
      };
    }

    const found = findShortestNodePath(startLoc.nodeId, destLoc.nodeId, mapData.navigationEdges, prefs);

    if (!found) {
      if (prefs.avoidStairs) {
        const unconstrained = findShortestNodePath(
          startLoc.nodeId,
          destLoc.nodeId,
          mapData.navigationEdges,
          { avoidStairs: false, preferStepFree: false, minimizeWalking: prefs.minimizeWalking },
        );
        if (unconstrained) {
          throw new AppError(
            `No verified step-free route avoiding stairs was found from "${startLoc.name}" to "${destLoc.name}" at ${mapData.stationName}. Please contact station staff for assistance.`,
            422,
            'ACCESSIBILITY_ROUTE_UNAVAILABLE',
          );
        }
      }

      throw new AppError(
        `No verified indoor path exists between "${startLoc.name}" and "${destLoc.name}" at ${mapData.stationName}.`,
        422,
        'INDOOR_ROUTE_NOT_FOUND',
      );
    }

    const steps: IndoorRouteStep[] = [];
    const floorsTraversed: string[] = [];
    let allDistancesVerified = found.edgePath.length > 0;
    let totalDistance = 0;
    let usesLift = false;
    let stepFreeVerified = true;

    for (let i = 0; i < found.edgePath.length; i += 1) {
      const edge = found.edgePath[i];
      const fromNode = nodesById.get(found.nodePath[i]);
      const toNode = nodesById.get(found.nodePath[i + 1]);
      if (!fromNode || !toNode) {
        continue;
      }
      const prevNode = i > 0 ? (nodesById.get(found.nodePath[i - 1]) ?? null) : null;
      const toFloorName = floorsById.get(toNode.floorId)?.name ?? toNode.floorId;

      if (!floorsTraversed.includes(fromNode.floorId)) {
        floorsTraversed.push(fromNode.floorId);
      }
      if (!floorsTraversed.includes(toNode.floorId)) {
        floorsTraversed.push(toNode.floorId);
      }

      if (edge.distanceMeters !== null) {
        totalDistance += edge.distanceMeters;
      } else {
        allDistancesVerified = false;
      }

      if (edge.connectionType === 'lift') {
        usesLift = true;
      }
      if (edge.stepFreeStatus !== 'step_free') {
        stepFreeVerified = false;
      }

      const rawDirection = computeDirection(prevNode, fromNode, toNode, edge.connectionType);
      const direction: IndoorDirectionType = i === 0 && rawDirection === 'proceed' ? 'enter' : rawDirection;
      const accessibilityNote =
        edge.connectionType === 'lift' ? getLiftStaffReminder(language) : null;

      steps.push({
        stepNumber: steps.length + 1,
        nodeId: toNode.nodeId,
        fromName: fromNode.name,
        toName: toNode.name,
        floorId: toNode.floorId,
        floorName: toFloorName,
        direction,
        connectionType: edge.connectionType,
        iconType: edge.connectionType === 'walkway' || edge.connectionType === 'corridor' ? toNode.type : edge.connectionType,
        distanceMeters: edge.distanceMeters,
        accessibilityNote,
        description: formatLocalizedStepText(
          language,
          direction,
          fromNode.name,
          toNode.name,
          toFloorName,
        ),
      });
    }

    const destNode = nodesById.get(destLoc.nodeId)!;
    const destFloorName = floorsById.get(destNode.floorId)?.name ?? destNode.floorId;
    steps.push({
      stepNumber: steps.length + 1,
      nodeId: destNode.nodeId,
      fromName: destNode.name,
      toName: destLoc.name,
      floorId: destNode.floorId,
      floorName: destFloorName,
      direction: 'arrive',
      connectionType: null,
      iconType: destLoc.type,
      distanceMeters: null,
      accessibilityNote: destLoc.accessibleNote ?? null,
      description: formatLocalizedStepText(
        language,
        'arrive',
        destLoc.name,
        destLoc.name,
        destFloorName,
      ),
    });

    const notes: string[] = [mapData.accessibilityProperties.note];
    if (usesLift) {
      notes.unshift(getLiftStaffReminder(language));
    }

    return {
      stationId: mapData.stationId,
      stationName: mapData.stationName,
      reachable: true,
      sameLocation: false,
      startLocation: {
        locationId: startLoc.locationId,
        nodeId: startLoc.nodeId,
        name: startLoc.name,
        floorId: startLoc.floorId,
      },
      destinationLocation: {
        locationId: destLoc.locationId,
        nodeId: destLoc.nodeId,
        name: destLoc.name,
        floorId: destLoc.floorId,
      },
      pathNodeIds: found.nodePath,
      floorsTraversed,
      totalDistanceMeters: allDistancesVerified ? totalDistance : null,
      accessibilityUsed: {
        avoidStairs: Boolean(prefs.avoidStairs),
        preferStepFree: Boolean(prefs.preferStepFree),
        minimizeWalking: Boolean(prefs.minimizeWalking),
        stepFreeVerified,
        liveConfirmationRequired: true,
        notes,
      },
      steps,
      sourceReference: mapData.sourceReference,
      sourceUrl: mapData.sourceUrl,
      verificationDate: mapData.verificationDate,
    };
  }
}
