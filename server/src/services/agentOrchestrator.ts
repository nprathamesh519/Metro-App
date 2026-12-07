import type {
  AgentIntent,
  AgentIntentAnalysis,
  AiApiResponse,
  AiDecisionTrace,
  AiToolExecutionEvent,
  DeterministicRouteResult,
  EvidenceItem,
  PassengerMobilityContext,
  SupportedLanguage,
  TransitStation,
} from '../../../shared/types.js';
import type { IndoorRouteResult } from '../../../shared/indoorTypes.js';
import type { TransitRepository } from './transitRepository.js';
import {
  EMERGENCY_GUIDANCE_LIBRARY,
  EMERGENCY_SERVICE_DISCLAIMER,
  VERIFIED_STATIC_EMERGENCY_CONTACTS,
  classifyEmergencyMessage,
} from '../../../shared/emergency.js';

const EXTRA_DEVANAGARI_STATION_ALIASES: Record<string, string[]> = {
  'pcmc-bhavan': ['पीसीएमसी', 'पिंपरी', 'पिंपरी चिंचवड'],
  'sant-tukaram-nagar': ['संत तुकाराम', 'तुकाराम नगर'],
  bhosari: ['भोसरी', 'नाशिक फाटा'],
  kasarwadi: ['कासारवाडी', 'कासरवाडी'],
  phugewadi: ['फुगेवाडी'],
  dapodi: ['दापोडी'],
  bopodi: ['बोपोडी'],
  khadki: ['खडकी', 'खड़की'],
  'range-hill': ['रेंज हिल', 'रेंज हिल्स'],
  'shivaji-nagar': ['शिवाजीनगर', 'शिवाजी नगर'],
  'district-court': ['जिल्हा न्यायालय', 'ज़िला न्यायालय', 'डिस्ट्रिक्ट कोर्ट', 'सिव्हिल कोर्ट', 'सिविल कोर्ट'],
  'kasba-peth': ['कसबा पेठ', 'बुधवार पेठ'],
  mandai: ['मंडई', 'मंडी'],
  swargate: ['स्वारगेट'],
  vanaz: ['वनाझ', 'वनाज़', 'वनाज'],
  'anand-nagar': ['आनंद नगर', 'आनंदनगर'],
  'ideal-colony': ['आयडियल कॉलनी', 'आइडियल कॉलोनी'],
  'nal-stop': ['नळ स्टॉप', 'नल स्टॉप'],
  'garware-college': ['गरवारे कॉलेज', 'गरवारे'],
  'deccan-gymkhana': ['डेक्कन', 'डेक्कन जिमखाना'],
  'chhatrapati-sambhaji-udyan': ['संभाजी उद्यान', 'छत्रपती संभाजी उद्यान', 'छत्रपति संभाजी उद्यान'],
  pmc: ['पीएमसी', 'महापालिका', 'महानगरपालिका'],
  'mangalwar-peth': ['मंगळवार पेठ', 'मंगलवार पेठ'],
  'pune-railway-station': ['पुणे रेल्वे स्टेशन', 'पुणे रेलवे स्टेशन', 'पुणे स्टेशन'],
  'ruby-hall-clinic': ['रुबी हॉल', 'रूबी हॉल'],
  'bund-garden': ['बंड गार्डन'],
  yerwada: ['येरवडा', 'येरवड़ा'],
  'kalyani-nagar': ['कल्याणी नगर', 'कल्याणीनगर'],
  ramwadi: ['रामवाडी', 'रामवाड़ी'],
};

function findStationsMentionedInMessage(
  message: string,
  stations: TransitStation[],
): Array<{ station: TransitStation; index: number }> {
  const lower = message.toLowerCase();
  const matches: Array<{ station: TransitStation; index: number }> = [];
  const seenIds = new Set<string>();

  for (const station of stations) {
    const terms = [
      station.name,
      station.stationId.replace(/-/g, ' '),
      ...station.aliases,
      ...(EXTRA_DEVANAGARI_STATION_ALIASES[station.stationId] ?? []),
    ];

    let earliestIdx = Number.POSITIVE_INFINITY;
    for (const term of terms) {
      const clean = term.trim().toLowerCase();
      if (clean.length < 3) {
        continue;
      }
      const idx = lower.indexOf(clean);
      if (idx >= 0 && idx < earliestIdx) {
        earliestIdx = idx;
      }
    }

    if (Number.isFinite(earliestIdx) && !seenIds.has(station.stationId)) {
      seenIds.add(station.stationId);
      matches.push({ station, index: earliestIdx });
    }
  }

  return matches.sort((a, b) => a.index - b.index);
}

function getAccessibilityRequirementList(context: PassengerMobilityContext): string[] {
  const labels: string[] = [];
  if (context.accessibility.wheelchairUser) labels.push('wheelchairUser');
  if (context.accessibility.avoidStairs) labels.push('avoidStairs');
  if (context.accessibility.preferStepFree) labels.push('preferStepFree');
  if (context.accessibility.minimizeWalking) labels.push('minimizeWalking');
  if (context.accessibility.extraTransferTime) labels.push('extraTransferTime');
  if (context.accessibility.staffAssistanceNeeded) labels.push('staffAssistanceNeeded');
  if (context.accessibility.simplifiedInstructions) labels.push('simplifiedInstructions');
  if (context.accessibility.largeText) labels.push('largeText');
  if (context.accessibility.highContrast) labels.push('highContrast');
  if (context.accessibility.screenReaderFriendly) labels.push('screenReaderFriendly');
  if (context.accessibility.hearingImpaired) labels.push('hearingImpaired');
  if (context.accessibility.visualAlerts) labels.push('visualAlerts');
  if (context.accessibility.voiceAssistance) labels.push('voiceAssistance');
  return labels;
}

export function classifyPassengerRequest(params: {
  message: string;
  hasImage: boolean;
  hasAudio: boolean;
  context: PassengerMobilityContext;
  transitRepo?: TransitRepository;
}): AgentIntentAnalysis {
  const { message, hasImage, hasAudio, context, transitRepo } = params;
  const lower = message.toLowerCase();
  const stations = transitRepo?.listStations({ includeNonOperational: true }) ?? [];
  const mentioned = findStationsMentionedInMessage(message, stations);

  let currentStation: string | null =
    context.journey.currentStation?.trim() ||
    context.journey.origin?.trim() ||
    null;
  let destination: string | null = context.journey.destination?.trim() || null;

  if (mentioned.length >= 2) {
    currentStation = mentioned[0].station.name;
    destination = mentioned[1].station.name;
  } else if (mentioned.length === 1) {
    const stationName = mentioned[0].station.name;
    const beforeLower = lower.slice(Math.max(0, mentioned[0].index - 28), mentioned[0].index);
    const beforeRaw = message.slice(Math.max(0, mentioned[0].index - 28), mentioned[0].index);
    const explicitOriginBefore =
      /\b(?:at|from|near|passed|missed)\s*$/i.test(beforeLower) ||
      /(?:स्थानकात|पासून|जवळ|सुटले|पर|से|छूट गया)\s*$/u.test(beforeRaw);
    const explicitDestBefore =
      /\b(?:to|towards|for|reach|go to)\s*$/i.test(beforeLower) ||
      /(?:कडे|पर्यंत|ला|तक|को)\s*$/u.test(beforeRaw);

    if (explicitOriginBefore) {
      currentStation = stationName;
    } else if (explicitDestBefore) {
      destination = stationName;
    } else if (!currentStation) {
      currentStation = stationName;
    } else if (!destination && currentStation.toLowerCase() !== stationName.toLowerCase()) {
      destination = stationName;
    } else {
      currentStation = stationName;
    }
  }

  const isOffTopic =
    !hasImage &&
    !hasAudio &&
    /\b(?:weather|cricket|recipe|movie|bitcoin|stock price|homework|poem|joke)\b/i.test(lower) &&
    !/\b(?:metro|station|train|route|lift|platform|ticket|pune|swargate|vanaz|ramwadi|pcmc)\b/i.test(
      lower,
    );

  let intent: AgentIntent = 'general_metro_information';
  if (isOffTopic) {
    intent = 'off_topic_redirect';
  } else if (
    /\b(?:emergency|medical|unwell|dizzy|faint|fainted|fallen|fell|injured|injury|bleeding|accident|harass|harassing|stalk|threaten|security|police|sos|ambulance|fire|smoke|suspicious|unattended|lost my child|lost child|missing child|separated|wheelchair assistance urgently|urgent wheelchair|help me urgently)\b/i.test(
      lower,
    ) ||
    /(?:आणीबाणी|अपघात|मदत हवी तातडी|इमरजेंसी|आपातकाल|पडले|पडला|अस्वस्थ|धूर|आग|संशयास्पद|बेवारस|मूल हरवले|छेडछाड|त्रास|गिर गया|तबीयत|धुआं|लावारिस|संदिग्ध|बच्चा खो|उत्पीड़न)/u.test(
      message,
    )
  ) {
    intent = 'emergency_assistance';
  } else if (
    /\b(?:missed my stop|missed stop|missed station|missed my train|missed train|missed my interchange|missed interchange|got off at the wrong|got down at the wrong|wrong station|passed my stop|overshot|missed the stop)\b/i.test(
      lower,
    ) ||
    /(?:स्थानक सुटले|स्टॉप चुकला|गाडी सुटली|ट्रेन सुटली|स्टेशन निकल गया|स्टेशन छूट गया|ट्रेन छूट गई|इंटरचेंज छूट)/u.test(
      message,
    )
  ) {
    intent = 'missed_stop_recovery';
  } else if (
    /\b(?:wrong train|wrong route|wrong line|wrong direction|opposite direction|boarded the wrong|wrong way)\b/i.test(
      lower,
    ) ||
    /(?:चुकीची ट्रेन|चुकीची गाडी|चुकीचा रस्ता|विरुद्ध दिशे|गलत ट्रेन|गलत दिशा|उल्टी दिशा)/u.test(
      message,
    )
  ) {
    intent = 'wrong_route_recovery';
  } else if (
    /\b(?:disruption|cancelled|suspended|delayed|stuck|stopped service)\b/i.test(lower) ||
    /(?:बंद आहे का सेवा|अडथळा|बाधित)/u.test(message)
  ) {
    intent = 'journey_disruption';
  } else if (
    hasAudio ||
    /\b(?:announcement|loudspeaker|speaker said|pa system|audio clip)\b/i.test(lower) ||
    /(?:घोषणा|उद्घोषणा|ऐकू आले नाही|अनाउंसमेंट)/u.test(message)
  ) {
    intent = 'announcement_translation';
  } else if (
    hasImage ||
    /\b(?:this sign|photo|picture|board say|what does this board|signboard|image)\b/i.test(lower) ||
    /(?:ही पाटी|फोटो|बोर्ड का अर्थ|लिखा है)/u.test(message)
  ) {
    intent = 'visual_sign_interpretation';
  } else if (
    /\b(?:staff card|assistance card|show guard|talk to staff|help desk|staff help)\b/i.test(
      lower,
    ) ||
    /(?:मदत कार्ड|कर्मचारी कार्ड|स्टाफ कार्ड|कर्मचारी मदत)/u.test(message)
  ) {
    intent = 'staff_assistance';
  } else if (
    /\b(?:wheelchair|lift|elevator|step-free|step free|ramp|stairs|accessible|accessibility|tactile|restroom|toilet)\b/i.test(
      lower,
    ) ||
    /(?:लिफ्ट|लिफ़्ट|व्हीलचेअर|व्हीलचेयर|जिना|रॅम्प|अपंग|दिव्यांग)/u.test(message)
  ) {
    intent =
      /\b(?:go|reach|travel|route|plan|easiest route|directions|to)\b/i.test(lower)
        ? 'route_planning'
        : 'accessibility_assistance';
  } else if (/\b(?:which platform|platform|board|boarding|interchange)\b/i.test(lower)) {
    intent = 'platform_guidance';
  } else if (
    /\b(?:go from|how do i go|how to reach|route|directions|travel|way to|get to|from)\b/i.test(
      lower,
    ) ||
    /(?:कसे जायचे|कसे जावे|रस्ता|मार्ग|कैसे जाएं|कैसे पहुँचें)/u.test(message)
  ) {
    intent = 'route_planning';
  } else if (
    mentioned.length > 0 ||
    /\b(?:open|operational|station info|status|facilities)\b/i.test(lower) ||
    /(?:स्थानक|स्टेशन|सुरू आहे का|खुला है)/u.test(message)
  ) {
    intent = 'station_information';
  }

  const requiredInformation: string[] = [];
  const missingInformation: string[] = [];

  if (
    intent === 'route_planning' ||
    intent === 'missed_stop_recovery' ||
    intent === 'wrong_route_recovery'
  ) {
    requiredInformation.push('currentStation', 'destination');
    if (!currentStation) missingInformation.push('currentStation');
    if (!destination) missingInformation.push('destination');
  } else if (intent === 'station_information' || intent === 'accessibility_assistance') {
    requiredInformation.push('currentStation');
    if (!currentStation) missingInformation.push('currentStation');
  } else if (intent === 'announcement_translation' && !hasAudio) {
    requiredInformation.push('audioRecording');
    missingInformation.push('audioRecording');
  } else if (intent === 'visual_sign_interpretation' && !hasImage) {
    requiredInformation.push('stationSignPhoto');
    missingInformation.push('stationSignPhoto');
  }

  return {
    intent,
    understoodRequest: message.trim().slice(0, 220),
    currentStation,
    destination,
    preferredLanguage: context.language,
    passengerProfile: context.profile,
    accessibilityRequirements: getAccessibilityRequirementList(context),
    journeyStage: context.journey.journeyStage,
    requiredInformation,
    missingInformation,
  };
}

function localizedFallbackText(
  lang: SupportedLanguage,
  key: 'routePrefix' | 'recoveryPrefix' | 'staffConfirm' | 'geminiFallbackNote' | 'stopsWord' | 'interchangeWord' | 'noInterchangeWord',
): string {
  const dict: Record<SupportedLanguage, Record<typeof key, string>> = {
    en: {
      routePrefix: 'Verified Pune Metro route computed:',
      recoveryPrefix: 'Verified recovery route computed:',
      staffConfirm:
        'Live lift, escalator, and platform assignments are not available offline; please confirm with station staff.',
      geminiFallbackNote:
        'AI narrative assistant encountered a temporary interruption; verified deterministic transit results are shown below.',
      stopsWord: 'stops',
      interchangeWord: 'interchanges',
      noInterchangeWord: 'Direct route (no interchange)',
    },
    mr: {
      routePrefix: 'प्रमाणित पुणे मेट्रो मार्ग तयार आहे:',
      recoveryPrefix: 'पुढील प्रवासासाठी प्रमाणित मार्ग तयार आहे:',
      staffConfirm:
        'लिफ्ट, एस्कलेटर व प्लॅटफॉर्मची सद्यस्थिती येथे उपलब्ध नाही; कृपया स्थानक कर्मचाऱ्यांकडून खात्री करा.',
      geminiFallbackNote:
        'तात्पुरत्या तांत्रिक अडचणीमुळे एआय स्पष्टीकरण उपलब्ध झाले नाही; प्रमाणित मेट्रो माहिती खाली दिली आहे.',
      stopsWord: 'थांबे',
      interchangeWord: 'बदल',
      noInterchangeWord: 'थेट मार्ग (लाइन बदल नाही)',
    },
    hi: {
      routePrefix: 'सत्यापित पुणे मेट्रो मार्ग तैयार है:',
      recoveryPrefix: 'सत्यापित रिकवरी मार्ग तैयार है:',
      staffConfirm:
        'लिफ़्ट, एस्केलेटर और प्लेटफ़ॉर्म की लाइव स्थिति उपलब्ध नहीं है; कृपया स्टेशन स्टाफ से पुष्टि करें।',
      geminiFallbackNote:
        'अस्थायी रुकावट के कारण AI विवरण उपलब्ध नहीं हो सका; सत्यापित मेट्रो मार्ग नीचे दिया गया है।',
      stopsWord: 'स्टॉप',
      interchangeWord: 'इंटरचेंज',
      noInterchangeWord: 'सीधा मार्ग (कोई बदलाव नहीं)',
    },
  };
  return dict[lang][key];
}

export interface DeterministicStationFallbackInfo {
  stationName: string;
  sourceRef: string;
  operationalStatus: string;
  lines?: string[];
  documentedAccessibility?: {
    liftsDocumented: boolean | null;
    rampsDocumented: boolean | null;
    tactilePathwaysDocumented: boolean | null;
    accessibleRestroomsDocumented: boolean | null;
    audioAnnouncementsDocumented: boolean | null;
    note?: string;
  };
}

export function buildDeterministicAssistantFallback(params: {
  intentAnalysis: AgentIntentAnalysis;
  context: PassengerMobilityContext;
  routeResult?: DeterministicRouteResult | null;
  indoorRoute?: IndoorRouteResult | null;
  stationInfo?: DeterministicStationFallbackInfo | null;
  toolsExecuted: AiToolExecutionEvent[];
  verifiedRefs: string[];
  latencyMs: number;
  model: string;
  provider: 'gemini-api' | 'vertex-ai';
  requestId: string;
}): AiApiResponse | null {
  const lang = params.context.language;

  if (params.intentAnalysis.intent === 'emergency_assistance') {
    const classified = classifyEmergencyMessage(params.intentAnalysis.understoodRequest);
    const guidanceItem = EMERGENCY_GUIDANCE_LIBRARY[classified.situationId];
    const emergencySteps = [...guidanceItem.steps[lang], ...guidanceItem.doNotList[lang]];
    const helpline112 = VERIFIED_STATIC_EMERGENCY_CONTACTS[0]?.fallbackGuidance[lang] ?? 'Call 112.';
    const activeFlags = getAccessibilityRequirementList(params.context);
    const trace: AiDecisionTrace = {
      understoodRequest: params.intentAnalysis.understoodRequest,
      intentAnalysis: params.intentAnalysis,
      preferencesApplied: {
        profile: params.context.profile,
        language: lang,
        activeAccessibilityFlags: activeFlags,
      },
      toolsExecuted: params.toolsExecuted,
      verifiedInformation: ['112 National Emergency Response Helpline (india:erms:112)'],
      unknownsIdentified: [EMERGENCY_SERVICE_DISCLAIMER[lang]],
      recommendedNextAction: guidanceItem.immediateAction[lang],
      stagesCompleted: ['understand_request', 'execute_tools', 'deterministic_safety_fallback'],
    };

    return {
      guidance: {
        intent: 'emergency_assistance',
        language: lang,
        observations: [guidanceItem.title[lang]],
        summary: `${guidanceItem.immediateAction[lang]} ${helpline112}`,
        nextActions: emergencySteps,
        accessibilityNotes: [EMERGENCY_SERVICE_DISCLAIMER[lang]],
        evidence: [
          {
            category: 'OBSERVED',
            detail: `${guidanceItem.title[lang]} safety guidance (deterministic fallback)`,
          },
          {
            category: 'UNCONFIRMED',
            detail: EMERGENCY_SERVICE_DISCLAIMER[lang],
          },
        ],
        unknownInformation: [EMERGENCY_SERVICE_DISCLAIMER[lang]],
        clarificationQuestion: null,
        requiresStaffConfirmation: true,
      },
      agentResponse: {
        intent: 'emergency_assistance',
        understoodRequest: params.intentAnalysis.understoodRequest,
        summary: `${guidanceItem.immediateAction[lang]} ${helpline112}`,
        recommendedActions: emergencySteps,
        routeInformation: null,
        accessibilityInformation: [EMERGENCY_SERVICE_DISCLAIMER[lang]],
        toolsExecuted: params.toolsExecuted,
        preferencesApplied: [params.context.profile, `language:${lang}`, ...activeFlags],
        verifiedInformation: trace.verifiedInformation ?? [],
        unknownInformation: [EMERGENCY_SERVICE_DISCLAIMER[lang]],
        requiresStaffConfirmation: true,
        clarificationQuestion: null,
        language: lang,
        fallbackUsed: true,
      },
      trace,
      meta: {
        requestId: params.requestId,
        model: params.model,
        provider: params.provider,
        latencyMs: params.latencyMs,
        downgradedVerifiedClaims: 0,
      },
    };
  }

  const route = params.routeResult;
  if (route) {
    const isRecovery =
      params.intentAnalysis.intent === 'missed_stop_recovery' ||
      params.intentAnalysis.intent === 'wrong_route_recovery' ||
      params.intentAnalysis.intent === 'journey_disruption';

    const summary = route.reachable
      ? `${localizedFallbackText(lang, isRecovery ? 'recoveryPrefix' : 'routePrefix')} ${route.origin.name} → ${route.destination.name} (${route.totalStops} ${localizedFallbackText(lang, 'stopsWord')}, ${route.interchangeCount === 0 ? localizedFallbackText(lang, 'noInterchangeWord') : `${route.interchangeCount} ${localizedFallbackText(lang, 'interchangeWord')}`}).`
      : route.reasonIfUnreachable ?? localizedFallbackText(lang, 'staffConfirm');

    const nextActions = route.reachable
      ? route.segments.map(
          (seg) =>
            `${seg.lineName}: ${seg.fromStationName} → ${seg.toStationName} (${seg.stopCount} ${localizedFallbackText(lang, 'stopsWord')})`,
        )
      : [localizedFallbackText(lang, 'staffConfirm')];

    const accessibilityNotes = [
      ...route.accessibilityAssessment.notes,
      localizedFallbackText(lang, 'staffConfirm'),
    ];
    const evidence: EvidenceItem[] = [
      {
        category: 'VERIFIED',
        detail: `${route.origin.name} → ${route.destination.name} (${route.totalStops} stops)`,
        sourceRef: route.sourceRef,
      },
      {
        category: 'UNCONFIRMED',
        detail: localizedFallbackText(lang, 'staffConfirm'),
      },
    ];
    const unknownInformation = [
      localizedFallbackText(lang, 'geminiFallbackNote'),
      localizedFallbackText(lang, 'staffConfirm'),
    ];

    const activeFlags = getAccessibilityRequirementList(params.context);
    const trace: AiDecisionTrace = {
      understoodRequest: params.intentAnalysis.understoodRequest,
      intentAnalysis: params.intentAnalysis,
      preferencesApplied: {
        profile: params.context.profile,
        language: lang,
        activeAccessibilityFlags: activeFlags,
      },
      toolsExecuted: params.toolsExecuted,
      verifiedInformation: [`${route.origin.name} → ${route.destination.name} (${route.sourceRef})`],
      unknownsIdentified: unknownInformation,
      recommendedNextAction: nextActions[0] ?? localizedFallbackText(lang, 'staffConfirm'),
      stagesCompleted: ['understand_request', 'execute_tools', 'deterministic_fallback'],
    };

    return {
      guidance: {
        intent: params.intentAnalysis.intent,
        language: lang,
        observations: route.reachable
          ? [`${route.origin.name} → ${route.destination.name} (${route.totalStops} stops)`]
          : [],
        summary,
        nextActions,
        accessibilityNotes,
        evidence,
        unknownInformation,
        clarificationQuestion: route.reachable ? null : localizedFallbackText(lang, 'staffConfirm'),
        requiresStaffConfirmation: true,
      },
      agentResponse: {
        intent: params.intentAnalysis.intent,
        understoodRequest: params.intentAnalysis.understoodRequest,
        summary,
        recommendedActions: nextActions,
        routeInformation: route,
        indoorRouteInformation: params.indoorRoute ?? null,
        accessibilityInformation: accessibilityNotes,
        toolsExecuted: params.toolsExecuted,
        preferencesApplied: [
          params.context.profile,
          `language:${lang}`,
          ...activeFlags,
        ],
        verifiedInformation: trace.verifiedInformation ?? [],
        unknownInformation,
        requiresStaffConfirmation: true,
        clarificationQuestion: route.reachable ? null : localizedFallbackText(lang, 'staffConfirm'),
        language: lang,
        fallbackUsed: true,
      },
      trace,
      meta: {
        requestId: params.requestId,
        model: params.model,
        provider: params.provider,
        latencyMs: params.latencyMs,
        downgradedVerifiedClaims: 0,
      },
    };
  }

  // Deterministic station / accessibility / general metro fallback when AI providers are unavailable
  const station = params.stationInfo;
  const activeFlags = getAccessibilityRequirementList(params.context);
  if (station) {
    const doc = station.documentedAccessibility;
    const liftKnown = doc?.liftsDocumented === true;
    const rampKnown = doc?.rampsDocumented === true;
    const tactileKnown = doc?.tactilePathwaysDocumented === true;
    const restroomKnown = doc?.accessibleRestroomsDocumented === true;

    const featureParts = [
      liftKnown ? (lang === 'mr' ? 'लिफ्ट नोंदवलेली आहे' : lang === 'hi' ? 'लिफ्ट उपलब्ध दर्ज है' : 'Lifts documented') : null,
      rampKnown ? (lang === 'mr' ? 'रॅम्प नोंदवलेला आहे' : lang === 'hi' ? 'रैंप दर्ज है' : 'Ramps documented') : null,
      tactileKnown ? (lang === 'mr' ? 'स्पर्श-पथ नोंदवला आहे' : lang === 'hi' ? 'टैक्टाइल पथ दर्ज है' : 'Tactile pathways documented') : null,
      restroomKnown ? (lang === 'mr' ? 'सुलभ प्रसाधनगृह नोंदवलेले आहे' : lang === 'hi' ? 'सुलभ शौचालय दर्ज है' : 'Accessible restrooms documented') : null,
    ].filter((item): item is string => Boolean(item));

    const indoorNote =
      lang === 'mr'
        ? 'नेमक्या गेट किंवा लिफ्टच्या थेट स्थितीसाठी स्थानकावरील मेट्रो कर्मचाऱ्यांची मदत घ्या.'
        : lang === 'hi'
          ? 'सटीक गेट या लिफ्ट की लाइव स्थिति के लिए स्टेशन पर मेट्रो कर्मचारी से पुष्टि करें।'
          : 'Live lift operating status and exact concourse gate directions must be confirmed with station staff on site.';

    const summary =
      lang === 'mr'
        ? `${station.stationName} स्थानक (${station.operationalStatus}): ${featureParts.length > 0 ? featureParts.join(', ') : 'सत्यापित प्रवेश माहिती मर्यादित आहे'}. ${indoorNote}`
        : lang === 'hi'
          ? `${station.stationName} स्टेशन (${station.operationalStatus}): ${featureParts.length > 0 ? featureParts.join(', ') : 'दस्तावेज़ीकृत सुविधा जानकारी सीमित है'}। ${indoorNote}`
          : `${station.stationName} (${station.operationalStatus}): ${featureParts.length > 0 ? featureParts.join(', ') : 'Limited documented accessibility metadata'}. ${indoorNote}`;

    const nextActions = [
      ...(params.indoorRoute?.steps?.map((s) => s.instruction[lang]) ?? []),
      localizedFallbackText(lang, 'staffConfirm'),
    ];
    const verifiedLine = `${station.stationName}: ${featureParts.join(', ') || station.operationalStatus} (${station.sourceRef})`;
    const evidence: EvidenceItem[] = [
      { category: 'VERIFIED', detail: `${station.stationName} (${station.operationalStatus})`, sourceRef: station.sourceRef },
      { category: 'UNCONFIRMED', detail: indoorNote },
    ];
    const trace: AiDecisionTrace = {
      understoodRequest: params.intentAnalysis.understoodRequest,
      intentAnalysis: params.intentAnalysis,
      preferencesApplied: { profile: params.context.profile, language: lang, activeAccessibilityFlags: activeFlags },
      toolsExecuted: params.toolsExecuted,
      verifiedInformation: [verifiedLine],
      unknownsIdentified: [indoorNote],
      recommendedNextAction: nextActions[0] ?? localizedFallbackText(lang, 'staffConfirm'),
      stagesCompleted: ['understand_request', 'execute_tools', 'deterministic_station_fallback'],
    };

    return {
      guidance: {
        intent: params.intentAnalysis.intent,
        language: lang,
        observations: featureParts,
        summary,
        nextActions,
        accessibilityNotes: [doc?.note || indoorNote, localizedFallbackText(lang, 'staffConfirm')],
        evidence,
        unknownInformation: [indoorNote],
        clarificationQuestion: null,
        requiresStaffConfirmation: true,
      },
      agentResponse: {
        intent: params.intentAnalysis.intent,
        understoodRequest: params.intentAnalysis.understoodRequest,
        summary,
        recommendedActions: nextActions,
        routeInformation: null,
        indoorRouteInformation: params.indoorRoute ?? null,
        accessibilityInformation: [doc?.note || indoorNote, localizedFallbackText(lang, 'staffConfirm')],
        toolsExecuted: params.toolsExecuted,
        preferencesApplied: [params.context.profile, `language:${lang}`, ...activeFlags],
        verifiedInformation: [verifiedLine],
        unknownInformation: [indoorNote],
        requiresStaffConfirmation: true,
        clarificationQuestion: null,
        language: lang,
        fallbackUsed: true,
      },
      trace,
      meta: {
        requestId: params.requestId,
        model: params.model,
        provider: params.provider,
        latencyMs: params.latencyMs,
        downgradedVerifiedClaims: 0,
      },
    };
  }

  // General deterministic Pune Metro fallback for non-route / general queries when upstream AI is unavailable
  const generalSummary =
    lang === 'mr'
      ? 'AI सेवा तात्पुरती उपलब्ध नाही. पुणे मेट्रोच्या दोन मार्गिका कार्यरत आहेत: पर्पल लाईन (PCMC ते स्वारगेट) आणि अ‍ॅक्वा लाईन (वनाज ते रामवाडी). जिल्हा न्यायालय (District Court) हे इंटरचेंज स्थानक आहे.'
      : lang === 'hi'
        ? 'AI सेवा अस्थायी रूप से व्यस्त है। पुणे मेट्रो की दो लाइनें उपलब्ध हैं: पर्पल लाइन (PCMC से स्वारगेट) और एक्वा लाइन (वनाज़ से रामवाड़ी)। डिस्ट्रिक्ट कोर्ट इंटरचेंज स्टेशन है।'
        : 'AI assistant providers are temporarily busy. Verified Pune Metro network: Purple Line (PCMC Bhavan ↔ Swargate) and Aqua Line (Vanaz ↔ Ramwadi), interchanging at District Court. Use the Route Planner or specify your start and destination stations.';

  const generalActions =
    lang === 'mr'
      ? ['प्रारंभ आणि गंतव्य स्थानक निवडा (उदा. वनाज ते स्वारगेट).', 'थेट मदतीसाठी स्थानकावरील कर्मचाऱ्यांशी संपर्क साधा.']
      : lang === 'hi'
        ? ['अपना शुरुआती और गंतव्य स्टेशन लिखें (जैसे वनाज़ से स्वारगेट)।', 'लाइव सहायता के लिए स्टेशन कर्मचारी से संपर्क करें।']
        : ['Mention your start and destination stations (e.g., Vanaz to Swargate).', localizedFallbackText(lang, 'staffConfirm')];

  const generalClarification =
    lang === 'mr'
      ? 'तुम्ही कोणत्या स्थानकावर आहात आणि तुम्हाला कोठे जायचे आहे?'
      : lang === 'hi'
        ? 'आप किस स्टेशन पर हैं और कहाँ जाना चाहते हैं?'
        : 'Which station are you at and where would you like to go?';

  const generalTrace: AiDecisionTrace = {
    understoodRequest: params.intentAnalysis.understoodRequest,
    intentAnalysis: params.intentAnalysis,
    preferencesApplied: { profile: params.context.profile, language: lang, activeAccessibilityFlags: activeFlags },
    toolsExecuted: params.toolsExecuted,
    verifiedInformation: [
      'Purple Line (PCMC Bhavan - Swargate), Aqua Line (Vanaz - Ramwadi), District Court interchange (pune-metro:official:network)',
    ],
    unknownsIdentified: [localizedFallbackText(lang, 'geminiFallbackNote')],
    recommendedNextAction: generalActions[0],
    stagesCompleted: ['understand_request', 'deterministic_general_fallback'],
  };

  return {
    guidance: {
      intent: params.intentAnalysis.intent,
      language: lang,
      observations: ['Pune Metro Purple Line & Aqua Line verified network summary'],
      summary: generalSummary,
      nextActions: generalActions,
      accessibilityNotes: [localizedFallbackText(lang, 'staffConfirm')],
      evidence: [
        {
          category: 'VERIFIED',
          detail: 'Pune Metro operates Purple Line (PCMC–Swargate) and Aqua Line (Vanaz–Ramwadi) connecting at District Court.',
          sourceRef: 'pune-metro:network',
        },
        { category: 'UNCONFIRMED', detail: localizedFallbackText(lang, 'geminiFallbackNote') },
      ],
      unknownInformation: [localizedFallbackText(lang, 'geminiFallbackNote')],
      clarificationQuestion: generalClarification,
      requiresStaffConfirmation: true,
    },
    agentResponse: {
      intent: params.intentAnalysis.intent,
      understoodRequest: params.intentAnalysis.understoodRequest,
      summary: generalSummary,
      recommendedActions: generalActions,
      routeInformation: null,
      accessibilityInformation: [localizedFallbackText(lang, 'staffConfirm')],
      toolsExecuted: params.toolsExecuted,
      preferencesApplied: [params.context.profile, `language:${lang}`, ...activeFlags],
      verifiedInformation: generalTrace.verifiedInformation ?? [],
      unknownInformation: [localizedFallbackText(lang, 'geminiFallbackNote')],
      requiresStaffConfirmation: true,
      clarificationQuestion: generalClarification,
      language: lang,
      fallbackUsed: true,
    },
    trace: generalTrace,
    meta: {
      requestId: params.requestId,
      model: params.model,
      provider: params.provider,
      latencyMs: params.latencyMs,
      downgradedVerifiedClaims: 0,
    },
  };
}
