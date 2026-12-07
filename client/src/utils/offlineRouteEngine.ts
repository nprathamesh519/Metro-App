import type {
  DeterministicRouteResult,
  RecoveryAssessment,
  RecoveryScenario,
  RouteSegment,
  SupportedLanguage,
  TransitLine,
  TransitLineId,
  TransitStation,
} from '@shared/types';
import type { CachedDatasetMeta } from '@/utils/offlineStorage';

export interface OfflineRoutePreferencesInput {
  avoidStairs?: boolean;
  preferStepFree?: boolean;
  minimizeWalking?: boolean;
  wheelchairUser?: boolean;
  extraTransferTime?: boolean;
  staffAssistanceNeeded?: boolean;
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

function buildSimpleStepsOffline(
  origin: TransitStation,
  destination: TransitStation,
  segments: RouteSegment[],
  interchanges: DeterministicRouteResult['interchanges'],
): Record<SupportedLanguage, string[]> {
  if (segments.length === 0) {
    return {
      en: [`You are already at ${origin.name}. Ask station staff if you need exit or lift help.`],
      mr: [`तुम्ही आधीच ${origin.name} स्थानकावर आहात. लिफ्ट किंवा बाहेर पडण्यासाठी कर्मचाऱ्यांची मदत घ्या.`],
      hi: [`आप पहले से ${origin.name} स्टेशन पर हैं। लिफ़्ट या बाहर निकलने के लिए स्टाफ से पूछें।`],
    };
  }

  const en: string[] = [];
  const mr: string[] = [];
  const hi: string[] = [];

  en.push(`Enter ${origin.name}. Confirm the ${segments[0].lineName} platform on station displays.`);
  mr.push(`${origin.name} स्थानकात या. ${segments[0].lineName} च्या प्लॅटफॉर्मसाठी स्थानक फलक पहा.`);
  hi.push(`${origin.name} स्टेशन में प्रवेश करें। ${segments[0].lineName} के प्लेटफ़ॉर्म के लिए बोर्ड देखें।`);

  segments.forEach((seg, idx) => {
    en.push(`Travel on ${seg.lineName} from ${seg.fromStationName} to ${seg.toStationName} (${seg.stopCount} stops).`);
    mr.push(`${seg.fromStationName} पासून ${seg.toStationName} पर्यंत ${seg.lineName} ने जा (${seg.stopCount} थांबे).`);
    hi.push(`${seg.fromStationName} से ${seg.toStationName} तक ${seg.lineName} लें (${seg.stopCount} स्टॉप).`);

    if (idx < interchanges.length) {
      const ix = interchanges[idx];
      const nextSeg = segments[idx + 1];
      en.push(`Change at ${ix.name} toward ${nextSeg.lineName}. Follow signs or ask staff for the lift.`);
      mr.push(`${ix.name} येथे उतरून ${nextSeg.lineName} ची गाडी पकडा. लिफ्टसाठी फलक पहा किंवा कर्मचाऱ्यांना विचारा.`);
      hi.push(`${ix.name} पर उतरकर ${nextSeg.lineName} की ट्रेन लें। लिफ़्ट के लिए साइन देखें या स्टाफ से पूछें।`);
    }
  });

  en.push(`Exit at ${destination.name}. Check station signs or confirm accessible exits with staff.`);
  mr.push(`${destination.name} येथे उतरा. बाहेर जाण्यासाठी पाट्या पहा किंवा कर्मचाऱ्यांना विचारा.`);
  hi.push(`${destination.name} पर उतरें। बाहर निकलने के लिए साइन देखें या स्टाफ से पूछें।`);

  return { en, mr, hi };
}

export function calculateOfflineRoute(params: {
  lines: TransitLine[];
  stations: TransitStation[];
  datasetMeta: CachedDatasetMeta | null;
  originId: string;
  destinationId: string;
  preferences?: OfflineRoutePreferencesInput;
}): DeterministicRouteResult {
  const { lines, stations, datasetMeta, originId, destinationId, preferences = {} } = params;
  const stationById = new Map(stations.map((s) => [s.stationId, s]));
  const lineById = new Map(lines.map((l) => [l.lineId, l]));

  const origin = stationById.get(originId);
  const destination = stationById.get(destinationId);
  const accessibilityRequested = Boolean(
    preferences.avoidStairs ||
      preferences.preferStepFree ||
      preferences.minimizeWalking ||
      preferences.wheelchairUser ||
      preferences.extraTransferTime ||
      preferences.staffAssistanceNeeded,
  );

  if (!origin || !destination || lines.length === 0) {
    throw new Error('Cached station or line dataset is missing. Connect online once to download Pune Metro data.');
  }

  const verificationDate = datasetMeta?.verificationDate ?? 'cached-local';
  const sourceUrl = datasetMeta?.sourceUrl ?? 'https://www.punemetrorail.org';

  if (origin.operationalStatus !== 'operational' || destination.operationalStatus !== 'operational') {
    const closed = origin.operationalStatus !== 'operational' ? origin : destination;
    return {
      reachable: false,
      sameStation: origin.stationId === destination.stationId,
      origin: { stationId: origin.stationId, name: origin.name, operationalStatus: origin.operationalStatus },
      destination: { stationId: destination.stationId, name: destination.name, operationalStatus: destination.operationalStatus },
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
        notes: ['Accessibility information is not available offline. Please confirm with station staff.'],
        confirmedFeatures: [],
        unavailableData: ['Live station status, lifts, and schedules unavailable offline.'],
        staffConfirmationItems: [`Confirm operational status of ${closed.name} with station staff.`],
      },
      limitations: ['Calculated offline from cached dataset.'],
      sourceRef: `pune-metro:station:${closed.stationId}`,
      sourceUrl,
      verificationDate,
      reasonIfUnreachable: `${closed.name} is marked non-operational in the cached dataset.`,
    };
  }

  if (origin.stationId === destination.stationId) {
    return {
      reachable: true,
      sameStation: true,
      origin: { stationId: origin.stationId, name: origin.name, operationalStatus: origin.operationalStatus },
      destination: { stationId: destination.stationId, name: destination.name, operationalStatus: destination.operationalStatus },
      totalStops: 0,
      interchangeCount: 0,
      interchanges: [],
      segments: [],
      orderedStations: [
        {
          stationId: origin.stationId,
          name: origin.name,
          lines: origin.lines,
          isInterchange: origin.isInterchange,
        },
      ],
      skippedNonOperationalStations: [],
      travelTimeMinutes: null,
      fareInr: null,
      walkingDistanceMeters: null,
      accessibilityAssessment: {
        preferenceApplied: accessibilityRequested,
        documentedStepFreeSupport:
          origin.documentedAccessibility.liftsDocumented === true ? 'documented' : 'unavailable',
        liveStatusConfirmationRequired: true,
        notes: [
          `You are already at ${origin.name}.`,
          'Live lift availability is not available offline. Please confirm with station staff.',
        ],
        confirmedFeatures:
          origin.documentedAccessibility.liftsDocumented === true
            ? ['Lifts documented on cached station record (live status requires confirmation)']
            : [],
        unavailableData: ['Live lift operation unavailable offline.'],
        staffConfirmationItems: [`Ask station staff at ${origin.name} for accessible exits or lifts.`],
      },
      simpleSteps: buildSimpleStepsOffline(origin, destination, [], []),
      limitations: ['Calculated offline from cached station dataset.'],
      sourceRef: `pune-metro:station:${origin.stationId}`,
      sourceUrl,
      verificationDate,
    };
  }

  // Dijkstra graph over operational nodes minimizing interchanges then hop count
  const adj = new Map<string, Array<{ to: GraphNode; weight: number }>>();
  const addEdge = (from: GraphNode, to: GraphNode, weight: number) => {
    const key = nodeKey(from);
    const list = adj.get(key) ?? [];
    list.push({ to, weight });
    adj.set(key, list);
  };

  for (const line of lines) {
    const opStations = line.stationOrder
      .map((id) => stationById.get(id))
      .filter((s): s is TransitStation => Boolean(s && s.operationalStatus === 'operational'));

    for (let i = 0; i < opStations.length - 1; i += 1) {
      addEdge({ stationId: opStations[i].stationId, lineId: line.lineId }, { stationId: opStations[i + 1].stationId, lineId: line.lineId }, 1);
      addEdge({ stationId: opStations[i + 1].stationId, lineId: line.lineId }, { stationId: opStations[i].stationId, lineId: line.lineId }, 1);
    }
  }

  for (const station of stations) {
    if (station.operationalStatus === 'operational' && station.lines.length > 1) {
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

  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const nodesByKey = new Map<string, GraphNode>();
  const queue: DijkstraState[] = [];

  for (const lineId of origin.lines) {
    const node: GraphNode = { stationId: origin.stationId, lineId };
    const key = nodeKey(node);
    dist.set(key, 0);
    prev.set(key, null);
    nodesByKey.set(key, node);
    queue.push({ key, node, cost: 0 });
  }

  let bestKey: string | null = null;
  let bestCost = Number.POSITIVE_INFINITY;

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const curr = queue.shift()!;
    if (curr.cost > (dist.get(curr.key) ?? Number.POSITIVE_INFINITY)) continue;
    if (curr.node.stationId === destination.stationId && curr.cost < bestCost) {
      bestCost = curr.cost;
      bestKey = curr.key;
    }
    for (const edge of adj.get(curr.key) ?? []) {
      const nextKey = nodeKey(edge.to);
      nodesByKey.set(nextKey, edge.to);
      const nextCost = curr.cost + edge.weight;
      if (nextCost < (dist.get(nextKey) ?? Number.POSITIVE_INFINITY)) {
        dist.set(nextKey, nextCost);
        prev.set(nextKey, curr.key);
        queue.push({ key: nextKey, node: edge.to, cost: nextCost });
      }
    }
  }

  if (!bestKey) {
    return {
      reachable: false,
      sameStation: false,
      origin: { stationId: origin.stationId, name: origin.name, operationalStatus: origin.operationalStatus },
      destination: { stationId: destination.stationId, name: destination.name, operationalStatus: destination.operationalStatus },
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
        notes: ['No connected operational route was found in cached station data.'],
      },
      limitations: ['Calculated offline from cached dataset.'],
      sourceRef: `pune-metro:route:${origin.stationId}->${destination.stationId}`,
      sourceUrl,
      verificationDate,
      reasonIfUnreachable: `No connected operational path found offline between ${origin.name} and ${destination.name}.`,
    };
  }

  const nodePath: GraphNode[] = [];
  let cursor: string | null = bestKey;
  while (cursor) {
    const n = nodesByKey.get(cursor);
    if (n) nodePath.unshift(n);
    cursor = prev.get(cursor) ?? null;
  }

  const segments: RouteSegment[] = [];
  const interchanges: DeterministicRouteResult['interchanges'] = [];
  let currentLineId = nodePath[0].lineId;
  let segStations: TransitStation[] = [];

  const flushSeg = (lineId: TransitLineId, list: TransitStation[]) => {
    if (list.length < 2) return;
    const line = lineById.get(lineId);
    const from = list[0];
    const to = list[list.length - 1];
    const fromIdx = line?.stationOrder.indexOf(from.stationId) ?? -1;
    const toIdx = line?.stationOrder.indexOf(to.stationId) ?? -1;
    const terminalId =
      line && fromIdx !== -1 && toIdx !== -1
        ? toIdx > fromIdx
          ? line.stationOrder[line.stationOrder.length - 1]
          : line.stationOrder[0]
        : undefined;
    const terminal = terminalId ? stationById.get(terminalId) : undefined;

    segments.push({
      lineId,
      lineName: line?.name ?? lineId,
      lineColorHex: line?.colorHex ?? '#7C3AED',
      fromStationId: from.stationId,
      fromStationName: from.name,
      toStationId: to.stationId,
      toStationName: to.name,
      directionLabel: terminal ? `Toward ${terminal.name}` : line?.corridor ?? '',
      stations: list.map((s) => ({
        stationId: s.stationId,
        name: s.name,
        isInterchange: s.isInterchange,
      })),
      stopCount: list.length - 1,
    });
  };

  for (const node of nodePath) {
    const st = stationById.get(node.stationId)!;
    if (node.lineId !== currentLineId) {
      flushSeg(currentLineId, segStations);
      interchanges.push({
        stationId: st.stationId,
        name: st.name,
        fromLineId: currentLineId,
        toLineId: node.lineId,
      });
      currentLineId = node.lineId;
      segStations = [st];
    } else if (segStations.length === 0 || segStations[segStations.length - 1].stationId !== st.stationId) {
      segStations.push(st);
    }
  }
  flushSeg(currentLineId, segStations);

  const orderedStations: DeterministicRouteResult['orderedStations'] = [];
  for (const node of nodePath) {
    const st = stationById.get(node.stationId)!;
    if (orderedStations.length === 0 || orderedStations[orderedStations.length - 1].stationId !== st.stationId) {
      orderedStations.push({
        stationId: st.stationId,
        name: st.name,
        lines: st.lines,
        isInterchange: st.isInterchange,
      });
    }
  }

  const totalStops = segments.reduce((sum, s) => sum + s.stopCount, 0);
  const allLifts = orderedStations.every(
    (s) => stationById.get(s.stationId)?.documentedAccessibility.liftsDocumented === true,
  );

  return {
    reachable: true,
    sameStation: false,
    origin: { stationId: origin.stationId, name: origin.name, operationalStatus: origin.operationalStatus },
    destination: { stationId: destination.stationId, name: destination.name, operationalStatus: destination.operationalStatus },
    totalStops,
    interchangeCount: interchanges.length,
    interchanges,
    segments,
    orderedStations,
    skippedNonOperationalStations: [],
    travelTimeMinutes: null,
    fareInr: null,
    walkingDistanceMeters: null,
    accessibilityAssessment: {
      preferenceApplied: accessibilityRequested,
      documentedStepFreeSupport: accessibilityRequested
        ? allLifts
          ? 'documented'
          : 'unavailable'
        : 'not_requested',
      liveStatusConfirmationRequired: true,
      notes: [
        'Route calculated locally from cached station data.',
        allLifts
          ? 'Lifts are documented in cached station records; live lift availability is unavailable offline — please confirm with station staff.'
          : 'Accessibility information is not available offline. Please confirm with station staff.',
      ],
      confirmedFeatures: allLifts ? ['Lifts documented in cached station dataset'] : [],
      unavailableData: [
        'Live lift and escalator operational status (offline)',
        'Live train schedules, platforms, and fares (offline)',
      ],
      staffConfirmationItems: [
        `Confirm live lift/ramp access at ${origin.name} and ${destination.name} with station staff.`,
        'Verify your boarding platform on station display boards.',
      ],
    },
    simpleSteps: buildSimpleStepsOffline(origin, destination, segments, interchanges),
    limitations: ['Calculated offline from cached Pune Metro station dataset.'],
    sourceRef: `pune-metro:route:${origin.stationId}->${destination.stationId}`,
    sourceUrl,
    verificationDate,
  };
}

export function calculateOfflineRecoveryAssessment(params: {
  scenario: RecoveryScenario;
  route: DeterministicRouteResult | null;
  currentStation: TransitStation;
  language: SupportedLanguage;
}): RecoveryAssessment {
  const { scenario, route, currentStation, language } = params;
  const isDisruption = scenario === 'disruption';
  const headline =
    route && route.reachable
      ? language === 'mr'
        ? `ऑफलाइन जतन केलेल्या माहितीवरून ${route.origin.name} ते ${route.destination.name} मार्ग (${route.totalStops} थांबे) काढला आहे.`
        : language === 'hi'
          ? `ऑफ़लाइन सहेजे डेटा से ${route.origin.name} से ${route.destination.name} (${route.totalStops} स्टॉप) का रास्ता निकाला गया है।`
          : `Offline recovery route calculated from cached data: ${route.origin.name} → ${route.destination.name} (${route.totalStops} stops).`
      : language === 'mr'
        ? `${currentStation.name} स्थानकासाठी ऑफलाइन मार्गदर्शन खाली दिले आहे.`
        : language === 'hi'
          ? `${currentStation.name} स्टेशन के लिए ऑफ़लाइन मार्गदर्शन नीचे दिया गया है।`
          : `Offline station guidance for ${currentStation.name} (confirm platform & live status with staff).`;

  const steps = route?.simpleSteps?.[language] ?? [
    language === 'mr'
      ? `तुम्ही ${currentStation.name} स्थानकावर आहात. कृपया अधिकृत फलक किंवा कर्मचाऱ्यांकडून प्लॅटफॉर्मची खात्री करा.`
      : language === 'hi'
        ? `आप ${currentStation.name} स्टेशन पर हैं। कृपया आधिकारिक बोर्ड या स्टाफ से प्लेटफ़ॉर्म की पुष्टि करें।`
        : `You are at ${currentStation.name}. Check station displays or ask metro staff for platform directions.`,
  ];

  return {
    scenario,
    statusLabel: isDisruption ? 'staff_confirmation_recommended' : route ? 'route_calculated' : 'passenger_information_needed',
    headline,
    nextAction: steps[0] ?? headline,
    recoverySteps: steps,
    verifiedFacts: [
      `Cached station data: ${currentStation.name} (${currentStation.lines.join(' & ')}).`,
      ...(route?.reachable ? [`Offline Dijkstra path: ${route.totalStops} stops.`] : []),
    ],
    staffConfirmationNotes: [
      'Offline recovery cannot check live service disruptions, train arrival times, or live lift status. Confirm at the station.',
    ],
    missingInformation: route ? [] : ['destination'],
    ...(isDisruption
      ? {
          liveDisruptionNote:
            'Offline recovery cannot verify live service disruptions or train timings. Check station displays or official staff.',
        }
      : {}),
  };
}
