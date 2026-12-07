import type {
  DeterministicRouteResult,
  RouteSegment,
  SupportedLanguage,
  TransitLine,
  TransitLineId,
  TransitStation,
} from '../../../shared/types.js';
import { AppError } from '../middleware/errorHandler.js';
import type { TransitRepository } from './transitRepository.js';

export interface RoutePreferencesInput {
  avoidStairs?: boolean;
  preferStepFree?: boolean;
  minimizeWalking?: boolean;
  wheelchairUser?: boolean;
  extraTransferTime?: boolean;
  staffAssistanceNeeded?: boolean;
}

function buildSimpleRouteSteps(
  originStation: TransitStation,
  destinationStation: TransitStation,
  segments: RouteSegment[],
  interchanges: DeterministicRouteResult['interchanges'],
  extraTransferTime?: boolean,
): Record<SupportedLanguage, string[]> {
  if (segments.length === 0) {
    return {
      en: [`You are already at ${originStation.name}. Ask station staff if you need exit or lift help.`],
      mr: [`तुम्ही आधीच ${originStation.name} स्थानकावर आहात. लिफ्ट किंवा बाहेर पडण्यासाठी कर्मचाऱ्यांची मदत घ्या.`],
      hi: [`आप पहले से ${originStation.name} स्टेशन पर हैं। लिफ़्ट या बाहर निकलने के लिए स्टाफ से पूछें।`],
    };
  }

  const en: string[] = [];
  const mr: string[] = [];
  const hi: string[] = [];

  en.push(`Enter ${originStation.name}. Check the station display for the ${segments[0].lineName} platform.`);
  mr.push(`${originStation.name} स्थानकात या. ${segments[0].lineName} च्या प्लॅटफॉर्मसाठी स्थानक फलक पहा.`);
  hi.push(`${originStation.name} स्टेशन में प्रवेश करें। ${segments[0].lineName} के प्लेटफ़ॉर्म के लिए बोर्ड देखें।`);

  segments.forEach((seg, idx) => {
    en.push(`Take ${seg.lineName} from ${seg.fromStationName} to ${seg.toStationName} (${seg.stopCount} stops).`);
    mr.push(`${seg.fromStationName} पासून ${seg.toStationName} पर्यंत ${seg.lineName} ने जा (${seg.stopCount} थांबे).`);
    hi.push(`${seg.fromStationName} से ${seg.toStationName} तक ${seg.lineName} लें (${seg.stopCount} स्टॉप).`);

    if (idx < interchanges.length) {
      const ix = interchanges[idx];
      const nextSeg = segments[idx + 1];
      en.push(
        `Get off at ${ix.name}. Follow signs or take the lift to ${nextSeg.lineName}${extraTransferTime ? ' and take extra time if needed' : ''}.`,
      );
      mr.push(
        `${ix.name} येथे उतरा. पाट्या पहा किंवा लिफ्टने ${nextSeg.lineName} कडे जा${extraTransferTime ? ' (आवश्यक असल्यास वेळ घ्या)' : ''}.`,
      );
      hi.push(
        `${ix.name} पर उतरें। साइन देखें या लिफ़्ट से ${nextSeg.lineName} पर जाएं${extraTransferTime ? ' (आराम से समय लें)' : ''}।`,
      );
    }
  });

  en.push(`Exit at ${destinationStation.name}. Follow exit signs or ask staff for accessible lift support.`);
  mr.push(`${destinationStation.name} येथे उतरा. बाहेर जाण्याच्या पाट्या पहा किंवा लिफ्टसाठी कर्मचाऱ्यांची मदत घ्या.`);
  hi.push(`${destinationStation.name} पर उतरें। निकास साइन देखें या लिफ़्ट के लिए स्टाफ से मदद लें।`);

  return { en, mr, hi };
}

interface GraphNode {
  stationId: string;
  lineId: TransitLineId;
}

interface DijkstraState {
  key: string;
  node: GraphNode;
  cost: number;
}

function nodeKey(node: GraphNode): string {
  return `${node.stationId}::${node.lineId}`;
}

function getDirectionLabel(
  line: TransitLine,
  fromStationId: string,
  toStationId: string,
  repo: TransitRepository,
): string {
  const fromIdx = line.stationOrder.indexOf(fromStationId);
  const toIdx = line.stationOrder.indexOf(toStationId);
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) {
    return line.corridor;
  }
  const terminalId =
    toIdx > fromIdx ? line.stationOrder[line.stationOrder.length - 1] : line.stationOrder[0];
  const terminalStation = repo.getStationById(terminalId);
  return terminalStation ? `Toward ${terminalStation.name}` : line.corridor;
}

export class RouteEngine {
  private readonly repo: TransitRepository;

  constructor(repo: TransitRepository) {
    this.repo = repo;
  }

  public calculateRoute(
    originInput: string,
    destinationInput: string,
    preferences: RoutePreferencesInput = {},
  ): DeterministicRouteResult {
    const meta = this.repo.getDatasetMetadata();
    if (!meta || !this.repo.isLoaded()) {
      throw new AppError(
        'Verified Pune Metro dataset is not loaded on the server.',
        503,
        'TRANSIT_DATASET_UNAVAILABLE',
      );
    }

    const originStation = this.repo.resolveStation(originInput);
    if (!originStation) {
      throw new AppError(
        `Origin station "${originInput}" was not found in the verified Pune Metro dataset.`,
        400,
        'INVALID_ORIGIN_STATION',
      );
    }

    const destinationStation = this.repo.resolveStation(destinationInput);
    if (!destinationStation) {
      throw new AppError(
        `Destination station "${destinationInput}" was not found in the verified Pune Metro dataset.`,
        400,
        'INVALID_DESTINATION_STATION',
      );
    }

    const accessibilityRequested = Boolean(
      preferences.avoidStairs ||
        preferences.preferStepFree ||
        preferences.minimizeWalking ||
        preferences.wheelchairUser ||
        preferences.extraTransferTime ||
        preferences.staffAssistanceNeeded,
    );

    // Handle non-operational stations honestly (do not route through or board at closed stations)
    if (
      originStation.operationalStatus !== 'operational' ||
      destinationStation.operationalStatus !== 'operational'
    ) {
      const closedStation =
        originStation.operationalStatus !== 'operational' ? originStation : destinationStation;
      const accessibilityNotes: string[] = [];
      if (closedStation.documentedAccessibility.liftsDocumented === null) {
        accessibilityNotes.push(
          `Accessibility facility data is unavailable for ${closedStation.name} because it is not yet operational.`,
        );
      }

      return {
        reachable: false,
        sameStation: originStation.stationId === destinationStation.stationId,
        origin: {
          stationId: originStation.stationId,
          name: originStation.name,
          operationalStatus: originStation.operationalStatus,
        },
        destination: {
          stationId: destinationStation.stationId,
          name: destinationStation.name,
          operationalStatus: destinationStation.operationalStatus,
        },
        totalStops: 0,
        interchangeCount: 0,
        interchanges: [],
        segments: [],
        orderedStations: [],
        skippedNonOperationalStations: [],
        travelTimeMinutes: null,
        fareInr: null,
        walkingDistanceMeters: null,
        accessibilityAssessment: {
          preferenceApplied: accessibilityRequested,
          documentedStepFreeSupport: 'unavailable',
          liveStatusConfirmationRequired: true,
          notes: accessibilityNotes,
        },
        limitations: [meta.limitations.note],
        sourceRef: `pune-metro:station:${closedStation.stationId}`,
        sourceUrl: closedStation.sourceUrl,
        verificationDate: closedStation.verificationDate,
        reasonIfUnreachable: `${closedStation.name} is documented as non-operational (${closedStation.statusNote ?? 'under construction / closed for boarding'}). Route planning is unavailable for non-operational stations.`,
      };
    }

    // Handle same origin and destination
    if (originStation.stationId === destinationStation.stationId) {
      const liftsDoc = originStation.documentedAccessibility.liftsDocumented === true;
      return {
        reachable: true,
        sameStation: true,
        origin: {
          stationId: originStation.stationId,
          name: originStation.name,
          operationalStatus: originStation.operationalStatus,
        },
        destination: {
          stationId: destinationStation.stationId,
          name: destinationStation.name,
          operationalStatus: destinationStation.operationalStatus,
        },
        totalStops: 0,
        interchangeCount: 0,
        interchanges: [],
        segments: [],
        orderedStations: [
          {
            stationId: originStation.stationId,
            name: originStation.name,
            lines: originStation.lines,
            isInterchange: originStation.isInterchange,
          },
        ],
        skippedNonOperationalStations: [],
        travelTimeMinutes: null,
        fareInr: null,
        walkingDistanceMeters: null,
        accessibilityAssessment: {
          preferenceApplied: accessibilityRequested,
          documentedStepFreeSupport: accessibilityRequested
            ? liftsDoc
              ? 'documented'
              : 'unavailable'
            : 'not_requested',
          liveStatusConfirmationRequired: true,
          notes: [
            `Origin and destination are the same station (${originStation.name}). No train travel is required.`,
            originStation.documentedAccessibility.note,
          ],
        },
        limitations: [meta.limitations.note],
        sourceRef: `pune-metro:station:${originStation.stationId}`,
        sourceUrl: meta.sourceUrl,
        verificationDate: meta.verificationDate,
      };
    }

    // Build operational adjacency graph per (stationId, lineId) minimizing interchanges then hop count
    const lines = this.repo.getLines();
    const adj = new Map<string, Array<{ to: GraphNode; weight: number }>>();

    const addEdge = (from: GraphNode, to: GraphNode, weight: number) => {
      const key = nodeKey(from);
      const list = adj.get(key) ?? [];
      list.push({ to, weight });
      adj.set(key, list);
    };

    for (const line of lines) {
      const opStations = line.stationOrder
        .map((id) => this.repo.getStationById(id))
        .filter((s): s is TransitStation => Boolean(s && s.operationalStatus === 'operational'));

      for (let i = 0; i < opStations.length - 1; i += 1) {
        const a: GraphNode = { stationId: opStations[i].stationId, lineId: line.lineId };
        const b: GraphNode = { stationId: opStations[i + 1].stationId, lineId: line.lineId };
        addEdge(a, b, 1);
        addEdge(b, a, 1);
      }
    }

    // Add interchange transfer edges where a single operational station belongs to multiple lines
    for (const station of this.repo.listStations({ includeNonOperational: false })) {
      if (station.lines.length > 1) {
        for (let i = 0; i < station.lines.length; i += 1) {
          for (let j = 0; j < station.lines.length; j += 1) {
            if (i !== j) {
              addEdge(
                { stationId: station.stationId, lineId: station.lines[i] },
                { stationId: station.stationId, lineId: station.lines[j] },
                1000,
              );
            }
          }
        }
      }
    }

    // Multi-source Dijkstra starting from every line serving originStation
    const dist = new Map<string, number>();
    const prev = new Map<string, string | null>();
    const nodesByKey = new Map<string, GraphNode>();
    const queue: DijkstraState[] = [];

    for (const lineId of originStation.lines) {
      const startNode: GraphNode = { stationId: originStation.stationId, lineId };
      const key = nodeKey(startNode);
      dist.set(key, 0);
      prev.set(key, null);
      nodesByKey.set(key, startNode);
      queue.push({ key, node: startNode, cost: 0 });
    }

    let bestDestKey: string | null = null;
    let bestDestCost = Number.POSITIVE_INFINITY;

    while (queue.length > 0) {
      queue.sort((a, b) => a.cost - b.cost);
      const current = queue.shift()!;
      if (current.cost > (dist.get(current.key) ?? Number.POSITIVE_INFINITY)) {
        continue;
      }

      if (current.node.stationId === destinationStation.stationId && current.cost < bestDestCost) {
        bestDestCost = current.cost;
        bestDestKey = current.key;
      }

      for (const edge of adj.get(current.key) ?? []) {
        const nextKey = nodeKey(edge.to);
        nodesByKey.set(nextKey, edge.to);
        const nextCost = current.cost + edge.weight;
        if (nextCost < (dist.get(nextKey) ?? Number.POSITIVE_INFINITY)) {
          dist.set(nextKey, nextCost);
          prev.set(nextKey, current.key);
          queue.push({ key: nextKey, node: edge.to, cost: nextCost });
        }
      }
    }

    if (!bestDestKey) {
      return {
        reachable: false,
        sameStation: false,
        origin: {
          stationId: originStation.stationId,
          name: originStation.name,
          operationalStatus: originStation.operationalStatus,
        },
        destination: {
          stationId: destinationStation.stationId,
          name: destinationStation.name,
          operationalStatus: destinationStation.operationalStatus,
        },
        totalStops: 0,
        interchangeCount: 0,
        interchanges: [],
        segments: [],
        orderedStations: [],
        skippedNonOperationalStations: [],
        travelTimeMinutes: null,
        fareInr: null,
        walkingDistanceMeters: null,
        accessibilityAssessment: {
          preferenceApplied: accessibilityRequested,
          documentedStepFreeSupport: 'unavailable',
          liveStatusConfirmationRequired: true,
          notes: ['No connected operational path was found between these stations.'],
        },
        limitations: [meta.limitations.note],
        sourceRef: meta.datasetId,
        sourceUrl: meta.sourceUrl,
        verificationDate: meta.verificationDate,
        reasonIfUnreachable: `No connected operational route exists between ${originStation.name} and ${destinationStation.name} in the verified Pune Metro graph.`,
      };
    }

    // Reconstruct path of GraphNodes
    const nodePath: GraphNode[] = [];
    let cursor: string | null = bestDestKey;
    while (cursor) {
      const n = nodesByKey.get(cursor);
      if (n) {
        nodePath.unshift(n);
      }
      cursor = prev.get(cursor) ?? null;
    }

    // Build segments & interchanges
    const segments: RouteSegment[] = [];
    const interchanges: DeterministicRouteResult['interchanges'] = [];
    let currentLineId = nodePath[0].lineId;
    let currentSegmentStations: TransitStation[] = [];

    const flushSegment = (lineId: TransitLineId, stations: TransitStation[]) => {
      if (stations.length < 2) {
        return;
      }
      const line = this.repo.getLineById(lineId)!;
      const from = stations[0];
      const to = stations[stations.length - 1];
      segments.push({
        lineId,
        lineName: line.name,
        lineColorHex: line.colorHex,
        fromStationId: from.stationId,
        fromStationName: from.name,
        toStationId: to.stationId,
        toStationName: to.name,
        directionLabel: getDirectionLabel(line, from.stationId, to.stationId, this.repo),
        stations: stations.map((s) => ({
          stationId: s.stationId,
          name: s.name,
          isInterchange: s.isInterchange,
        })),
        stopCount: stations.length - 1,
      });
    };

    for (let i = 0; i < nodePath.length; i += 1) {
      const node = nodePath[i];
      const station = this.repo.getStationById(node.stationId)!;

      if (node.lineId !== currentLineId) {
        flushSegment(currentLineId, currentSegmentStations);
        interchanges.push({
          stationId: station.stationId,
          name: station.name,
          fromLineId: currentLineId,
          toLineId: node.lineId,
        });
        currentLineId = node.lineId;
        currentSegmentStations = [station];
      } else if (
        currentSegmentStations.length === 0 ||
        currentSegmentStations[currentSegmentStations.length - 1].stationId !== station.stationId
      ) {
        currentSegmentStations.push(station);
      }
    }
    flushSegment(currentLineId, currentSegmentStations);

    // Deduplicated ordered stations along the route
    const orderedStations: DeterministicRouteResult['orderedStations'] = [];
    for (const node of nodePath) {
      const station = this.repo.getStationById(node.stationId)!;
      if (
        orderedStations.length === 0 ||
        orderedStations[orderedStations.length - 1].stationId !== station.stationId
      ) {
        orderedStations.push({
          stationId: station.stationId,
          name: station.name,
          lines: station.lines,
          isInterchange: station.isInterchange,
        });
      }
    }

    // Check if Purple Line path bypasses non-operational Range Hill
    const skippedNonOperationalStations: string[] = [];
    const khadkiIdx = orderedStations.findIndex((s) => s.stationId === 'khadki');
    const shivajiIdx = orderedStations.findIndex((s) => s.stationId === 'shivaji-nagar');
    if (khadkiIdx !== -1 && shivajiIdx !== -1 && Math.abs(khadkiIdx - shivajiIdx) === 1) {
      const rangeHill = this.repo.getStationById('range-hill');
      if (rangeHill && rangeHill.operationalStatus !== 'operational') {
        skippedNonOperationalStations.push(`${rangeHill.name} (${rangeHill.statusNote ?? 'non-operational'})`);
      }
    }

    const totalStops = segments.reduce((sum, seg) => sum + seg.stopCount, 0);

    // Accessibility evaluation strictly grounded in documented station data
    const fullStations = orderedStations
      .map((s) => this.repo.getStationById(s.stationId))
      .filter((s): s is TransitStation => Boolean(s));

    const allHaveDocumentedLifts =
      fullStations.length > 0 &&
      fullStations.every((s) => s.documentedAccessibility.liftsDocumented === true);
    const allHaveDocumentedRamps =
      fullStations.length > 0 &&
      fullStations.every((s) => s.documentedAccessibility.rampsDocumented === true);
    const allHaveTactile =
      fullStations.length > 0 &&
      fullStations.every((s) => s.documentedAccessibility.tactilePathwaysDocumented === true);
    const allHaveRestrooms =
      fullStations.length > 0 &&
      fullStations.every((s) => s.documentedAccessibility.accessibleRestroomsDocumented === true);
    const allHaveAudio =
      fullStations.length > 0 &&
      fullStations.every((s) => s.documentedAccessibility.audioAnnouncementsDocumented === true);

    const confirmedFeatures: string[] = [];
    if (allHaveDocumentedLifts) confirmedFeatures.push('Lifts documented across route stations');
    if (allHaveDocumentedRamps) confirmedFeatures.push('Ramps documented across route stations');
    if (allHaveTactile) confirmedFeatures.push('Tactile pathways documented across route stations');
    if (allHaveRestrooms) confirmedFeatures.push('Accessible restrooms documented across route stations');
    if (allHaveAudio) confirmedFeatures.push('Audio announcements documented across route stations');

    const unavailableData: string[] = [
      'Real-time lift and escalator operational status',
      'Exact walking distances and step counts inside stations',
      'Live train schedules, platform assignments, and fares',
    ];
    if (!allHaveDocumentedLifts) {
      unavailableData.unshift('Verified lift records for all route stations');
    }

    const staffConfirmationItems: string[] = [
      `Confirm live lift/ramp operation at ${originStation.name} and ${destinationStation.name} with station staff.`,
      'Verify your boarding platform using the station display boards.',
    ];
    if (interchanges.length > 0) {
      staffConfirmationItems.push(
        `Check step-free transfer lift access at interchange: ${interchanges.map((i) => i.name).join(', ')}.`,
      );
    }
    if (preferences.extraTransferTime || preferences.staffAssistanceNeeded) {
      staffConfirmationItems.push(
        'Request station staff assistance or extra transfer support at the station help desk if needed.',
      );
    }

    const accessibilityNotes: string[] = [];
    if (accessibilityRequested) {
      if (allHaveDocumentedLifts) {
        accessibilityNotes.push(
          'All stations on this route have network-documented lifts and ramps; however, live operational lift status is unconfirmed and must be checked at the station.',
        );
      } else {
        accessibilityNotes.push(
          'Accessibility information is unavailable or unconfirmed for one or more stations on this route; please check with station staff.',
        );
      }
      if (interchanges.length > 0 && (preferences.minimizeWalking || preferences.extraTransferTime)) {
        accessibilityNotes.push(
          `Route includes ${interchanges.length} interchange at ${interchanges.map((i) => i.name).join(', ')}; exact interchange walking distance is unavailable in the verified dataset.`,
        );
      }
      if (preferences.staffAssistanceNeeded) {
        accessibilityNotes.push(
          'Staff assistance preference noted: visit the station help desk or present your Assistance Card.',
        );
      }
    } else {
      accessibilityNotes.push(
        'Standard Pune Metro station accessibility amenities (lifts, ramps, tactile paths) are documented at network level; confirm live availability at stations if needed.',
      );
    }

    const simpleSteps = buildSimpleRouteSteps(
      originStation,
      destinationStation,
      segments,
      interchanges,
      preferences.extraTransferTime,
    );

    const limitations = [
      meta.limitations.note,
      'Verified train arrival times, fares, and station walking distances are not included in this dataset.',
    ];

    return {
      reachable: true,
      sameStation: false,
      origin: {
        stationId: originStation.stationId,
        name: originStation.name,
        operationalStatus: originStation.operationalStatus,
      },
      destination: {
        stationId: destinationStation.stationId,
        name: destinationStation.name,
        operationalStatus: destinationStation.operationalStatus,
      },
      totalStops,
      interchangeCount: interchanges.length,
      interchanges,
      segments,
      orderedStations,
      skippedNonOperationalStations,
      travelTimeMinutes: null,
      fareInr: null,
      walkingDistanceMeters: null,
      accessibilityAssessment: {
        preferenceApplied: accessibilityRequested,
        documentedStepFreeSupport: accessibilityRequested
          ? allHaveDocumentedLifts
            ? 'documented'
            : 'unavailable'
          : 'not_requested',
        liveStatusConfirmationRequired: true,
        notes: accessibilityNotes,
        confirmedFeatures,
        unavailableData,
        staffConfirmationItems,
      },
      simpleSteps,
      limitations,
      sourceRef: `pune-metro:route:${originStation.stationId}->${destinationStation.stationId}`,
      sourceUrl: meta.sourceUrl,
      verificationDate: meta.verificationDate,
    };
  }
}
