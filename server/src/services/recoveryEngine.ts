import type {
  DeterministicRouteResult,
  PassengerMobilityContext,
  RecoveryAssessment,
  RecoveryComparisonSummary,
  RecoveryScenario,
  RecoveryStatusLabel,
  SupportedLanguage,
  TransitLineId,
  TransitStation,
} from '../../../shared/types.js';
import { AppError } from '../middleware/errorHandler.js';
import type { RouteEngine } from './routeEngine.js';
import type { TransitRepository } from './transitRepository.js';

export interface RecoveryPlanInput {
  currentStationId: string;
  destinationId?: string;
  originalOriginId?: string;
  originalDestinationId?: string;
  currentLineId?: TransitLineId;
  travelDirection?: string;
  lastKnownStationId?: string;
  customNote?: string;
  scenario: RecoveryScenario;
  context: PassengerMobilityContext;
}

export interface RecoveryPlanOutput {
  scenario: RecoveryScenario;
  stationInfo: TransitStation;
  route: DeterministicRouteResult | null;
  recovery: RecoveryAssessment;
}

const SCENARIOS_ALLOWING_NO_DESTINATION = new Set<RecoveryScenario>([
  'platform_confusion',
  'disruption',
  'other',
]);

function localize(
  lang: SupportedLanguage,
  en: string,
  mr: string,
  hi: string,
): string {
  return lang === 'mr' ? mr : lang === 'hi' ? hi : en;
}

export class RecoveryEngine {
  private readonly repo: TransitRepository;
  private readonly routeEngine: RouteEngine;

  constructor(repo: TransitRepository, routeEngine: RouteEngine) {
    this.repo = repo;
    this.routeEngine = routeEngine;
  }

  public buildRecoveryPlan(input: RecoveryPlanInput): RecoveryPlanOutput {
    const lang = input.context.language;
    const currentStation = this.repo.resolveStation(input.currentStationId);
    if (!currentStation) {
      throw new AppError(
        `Current station "${input.currentStationId}" was not found in the verified Pune Metro dataset.`,
        400,
        'INVALID_CURRENT_STATION',
      );
    }

    const rawDest =
      input.destinationId?.trim() ||
      input.context.journey.destinationId?.trim() ||
      input.context.journey.destination?.trim() ||
      '';

    let destStation: TransitStation | undefined;
    if (rawDest) {
      destStation = this.repo.resolveStation(rawDest);
      if (!destStation) {
        throw new AppError(
          `Destination station "${rawDest}" was not found in the verified Pune Metro dataset.`,
          400,
          'INVALID_DESTINATION_STATION',
        );
      }
    }

    const prefs = {
      avoidStairs: input.context.accessibility.avoidStairs,
      preferStepFree: input.context.accessibility.preferStepFree,
      minimizeWalking: input.context.accessibility.minimizeWalking,
      wheelchairUser: input.context.accessibility.wheelchairUser,
      extraTransferTime: input.context.accessibility.extraTransferTime,
      staffAssistanceNeeded: input.context.accessibility.staffAssistanceNeeded,
    };

    const accessibilityRequested = Boolean(
      prefs.avoidStairs ||
        prefs.preferStepFree ||
        prefs.minimizeWalking ||
        prefs.wheelchairUser ||
        prefs.extraTransferTime ||
        prefs.staffAssistanceNeeded,
    );

    const neighbors = this.repo.getOperationalNeighbors(currentStation.stationId);
    const verifiedFacts: string[] = [
      `${currentStation.name}: ${currentStation.lines
        .map((l) => (l === 'purple' ? 'Purple Line' : 'Aqua Line'))
        .join(' & ')} (${currentStation.operationalStatus}).`,
    ];
    if (neighbors.length > 0) {
      verifiedFacts.push(
        `Adjacent operational stations: ${neighbors.map((n) => `${n.name} (${n.lineName})`).join(', ')}.`,
      );
    }

    const staffConfirmationNotes: string[] = [
      localize(
        lang,
        'Verify your boarding platform on official station display boards or ask metro staff before boarding.',
        'गाडीत बसण्यापूर्वी अधिकृत स्थानक फलकावर प्लॅटफॉर्म पहा किंवा कर्मचाऱ्यांना विचारा.',
        'चढ़ने से पहले आधिकारिक स्टेशन डिस्प्ले बोर्ड पर प्लेटफ़ॉर्म देखें या स्टाफ से पूछें।',
      ),
      localize(
        lang,
        'Live train arrival timings, platform numbers, and real-time lift/escalator status are unavailable and require confirmation at the station.',
        'गाड्यांच्या वेळा, प्लॅटफॉर्म क्रमांक आणि लिफ्टची सद्यस्थिती येथे उपलब्ध नाही; कृपया स्थानकावर खात्री करा.',
        'ट्रेन का लाइव समय, प्लेटफ़ॉर्म नंबर और लिफ़्ट की वर्तमान स्थिति उपलब्ध नहीं है; कृपया स्टेशन पर पुष्टि करें।',
      ),
    ];

    if (currentStation.operationalStatus !== 'operational') {
      return {
        scenario: input.scenario,
        stationInfo: currentStation,
        route: destStation
          ? this.routeEngine.calculateRoute(currentStation.stationId, destStation.stationId, prefs)
          : null,
        recovery: {
          scenario: input.scenario,
          statusLabel: 'information_unavailable',
          headline: localize(
            lang,
            `${currentStation.name} is documented as non-operational.`,
            `${currentStation.name} स्थानक सध्या प्रवाशांसाठी बंद नोंदवलेले आहे.`,
            `${currentStation.name} स्टेशन अभी गैर-संचालित दर्ज है।`,
          ),
          nextAction: localize(
            lang,
            'Confirm your actual current station with nearby signage or station staff.',
            'तुम्ही नेमक्या कोणत्या सुरू असलेल्या स्थानकावर आहात याची खात्री करा.',
            'पास के बोर्ड या स्टाफ से अपने वर्तमान चालू स्टेशन की पुष्टि करें।',
          ),
          recoverySteps: [
            localize(
              lang,
              `Verify your current operational station (${currentStation.statusNote ?? 'selected station is non-operational'}).`,
              'सुरू असलेल्या जवळच्या स्थानकाचे नाव तपासा.',
              'अपने निकटतम चालू स्टेशन का नाम सत्यापित करें।',
            ),
            staffConfirmationNotes[0],
          ],
          verifiedFacts,
          staffConfirmationNotes,
          missingInformation: ['operationalCurrentStation'],
        },
      };
    }

    // Platform confusion or missing destination handling without inventing routes
    if (!destStation) {
      const missingDestination = !SCENARIOS_ALLOWING_NO_DESTINATION.has(input.scenario);
      const isPlatformConfusion = input.scenario === 'platform_confusion';
      const isDisruption = input.scenario === 'disruption';

      return {
        scenario: input.scenario,
        stationInfo: currentStation,
        route: null,
        recovery: {
          scenario: input.scenario,
          statusLabel: missingDestination
            ? 'passenger_information_needed'
            : isPlatformConfusion || isDisruption
              ? 'staff_confirmation_recommended'
              : 'passenger_information_needed',
          headline: isPlatformConfusion
            ? localize(
                lang,
                `Platform guidance for ${currentStation.name}: confirm platform numbers on official station displays.`,
                `${currentStation.name} स्थानकावरील प्लॅटफॉर्म क्रमांक अधिकृत फलकावर किंवा कर्मचाऱ्यांकडून पहा.`,
                `${currentStation.name} स्टेशन पर प्लेटफ़ॉर्म नंबर आधिकारिक डिस्प्ले बोर्ड या स्टाफ से जांचें।`,
              )
            : isDisruption
              ? localize(
                  lang,
                  `No live disruption feed is connected for ${currentStation.name}.`,
                  `${currentStation.name} साठी थेट सेवा अडथळा माहिती उपलब्ध नाही.`,
                  `${currentStation.name} के लिए कोई लाइव सेवा बाधा फ़ीड उपलब्ध नहीं है।`,
                )
              : localize(
                  lang,
                  `Please select your intended destination to compute a recovery route from ${currentStation.name}.`,
                  `${currentStation.name} पासून पुढचा मार्ग काढण्यासाठी कृपया तुमचे शेवटचे स्थानक निवडा.`,
                  `${currentStation.name} से नया मार्ग निकालने के लिए कृपया अपनी मंज़िल चुनें।`,
                ),
          nextAction: isPlatformConfusion
            ? localize(
                lang,
                'Check the overhead direction boards at the concourse or ask metro staff with your destination.',
                'स्थानकातील वरच्या दिशा फलकाकडे पहा किंवा कर्मचाऱ्यांना तुमचे शेवटचे स्थानक सांगा.',
                'कॉनकोर्स में लगे दिशा बोर्ड देखें या स्टाफ को अपनी मंज़िल बताकर सही प्लेटफ़ॉर्म पूछें।',
              )
            : localize(
                lang,
                'Select your destination station or ask station staff at the help desk.',
                'कृपया तुमचे शेवटचे स्थानक निवडा किंवा मदत कक्षात विचारा.',
                'अपना गंतव्य स्टेशन चुनें या स्टेशन हेल्प डेस्क पर पूछें।',
              ),
          recoverySteps: [
            localize(
              lang,
              `You are at ${currentStation.name} (${currentStation.lines.map((l) => (l === 'purple' ? 'Purple Line' : 'Aqua Line')).join(' & ')}).`,
              `तुम्ही सध्या ${currentStation.name} स्थानकावर आहात.`,
              `आप अभी ${currentStation.name} स्टेशन पर हैं।`,
            ),
            ...(isDisruption
              ? [
                  localize(
                    lang,
                    'Check official Pune Metro announcements and ask staff whether trains are operating on your line.',
                    'अधिकृत पुणे मेट्रो घोषणा ऐका आणि तुमच्या लाइनवर गाड्या सुरू आहेत का ते कर्मचाऱ्यांना विचारा.',
                    'आधिकारिक पुणे मेट्रो घोषणाएं सुनें और स्टाफ से पूछें कि आपकी लाइन पर ट्रेनें चल रही हैं या नहीं।',
                  ),
                ]
              : [
                  localize(
                    lang,
                    'Follow overhead line signs or confirm the terminal station direction on display boards (do not rely on guessed platform numbers).',
                    'वरच्या लाइन फलकांची दिशा पहा किंवा स्थानक कर्मचाऱ्यांकडून प्लॅटफॉर्मची खात्री करा.',
                    'ऊपर लगे लाइन साइन देखें या बोर्ड पर अंतिम स्टेशन की दिशा देखकर ही प्लेटफ़ॉर्म पर जाएं।',
                  ),
                ]),
            ...(accessibilityRequested
              ? [
                  localize(
                    lang,
                    'Ask staff or follow elevator/lift signage for a step-free route.',
                    'पायऱ्या टाळण्यासाठी लिफ्ट चिन्हे पहा किंवा कर्मचाऱ्यांची मदत घ्या.',
                    'सीढ़ी-मुक्त रास्ते के लिए लिफ़्ट साइन देखें या स्टाफ की सहायता लें।',
                  ),
                ]
              : []),
          ],
          verifiedFacts,
          staffConfirmationNotes,
          missingInformation: ['destination'],
          ...(isDisruption
            ? {
                liveDisruptionNote: localize(
                  lang,
                  'Real-time service disruption status is not available in MetroMitra AI. Confirm live updates via official Pune Metro staff or announcements.',
                  'पुणे मेट्रोची थेट सेवा अडथळा स्थिती येथे उपलब्ध नाही. अधिकृत घोषणा किंवा कर्मचाऱ्यांकडून खात्री करा.',
                  'पुणे मेट्रो की लाइव सेवा बाधा स्थिति यहाँ उपलब्ध नहीं है। आधिकारिक घोषणाओं या स्टाफ से पुष्टि करें।',
                ),
              }
            : {}),
        },
      };
    }

    // Calculate deterministic recovery route from currentStation -> destStation
    const route = this.routeEngine.calculateRoute(currentStation.stationId, destStation.stationId, prefs);
    verifiedFacts.push(
      `Computed route: ${route.origin.name} → ${route.destination.name} (${route.totalStops} stops, ${route.interchangeCount} interchange(s)).`,
    );

    // Compute comparison against original journey if both endpoints exist
    let comparison: RecoveryComparisonSummary | undefined;
    const origOriginId = input.originalOriginId?.trim() || input.context.journey.originId?.trim();
    const origDestId = input.originalDestinationId?.trim() || input.context.journey.destinationId?.trim();
    if (origOriginId && origDestId) {
      const origOrigin = this.repo.resolveStation(origOriginId);
      const origDest = this.repo.resolveStation(origDestId);
      if (
        origOrigin &&
        origDest &&
        origOrigin.operationalStatus === 'operational' &&
        origDest.operationalStatus === 'operational'
      ) {
        const origRoute = this.routeEngine.calculateRoute(origOrigin.stationId, origDest.stationId, prefs);
        comparison = {
          originalOriginName: origOrigin.name,
          originalDestinationName: origDest.name,
          originalTotalStops: origRoute.totalStops,
          newTotalStops: route.totalStops,
          stopDifference: route.totalStops - origRoute.totalStops,
          destinationChanged: origDest.stationId !== destStation.stationId,
        };
      }
    }

    const simpleBase = route.simpleSteps?.[lang] ?? [];
    const steps: string[] = [];

    if (route.sameStation) {
      steps.push(
        localize(
          lang,
          `You are already at your destination (${destStation.name}).`,
          `तुम्ही आधीच तुमच्या इच्छित स्थानकावर (${destStation.name}) आहात.`,
          `आप पहले से ही अपने गंतव्य स्टेशन (${destStation.name}) पर हैं।`,
        ),
        localize(
          lang,
          'Follow exit signs or ask station staff for the nearest accessible exit/lift.',
          'बाहेर पडण्यासाठी फलक पहा किंवा लिफ्टसाठी कर्मचाऱ्यांची मदत घ्या.',
          'बाहर निकलने के लिए एग्ज़िट साइन देखें या लिफ़्ट के लिए स्टाफ से पूछें।',
        ),
      );
    } else {
      const scenarioIntro: Record<RecoveryScenario, string> = {
        missed_train: localize(
          lang,
          `You missed your train at ${currentStation.name}. Stay calm and take the next train heading ${route.segments[0]?.directionLabel ?? 'toward your destination'}.`,
          `${currentStation.name} येथे तुमची गाडी सुटली आहे. काळजी न करता पुढच्या योग्य दिशेच्या गाडीने ${destStation.name} कडे जा.`,
          `${currentStation.name} पर आपकी ट्रेन छूट गई है। चिंता न करें, अगली सही दिशा वाली ट्रेन से ${destStation.name} जाएं।`,
        ),
        wrong_train: localize(
          lang,
          `If you are on the wrong train, get off safely at ${currentStation.name} and switch to ${route.segments[0]?.lineName ?? 'the correct line'} (${route.segments[0]?.directionLabel ?? ''}).`,
          `चुकीच्या गाडीत असल्यास ${currentStation.name} येथे सुरक्षित उतरा आणि ${route.segments[0]?.lineName ?? 'योग्य मार्गाची गाडी'} पकडा.`,
          `यदि आप गलत ट्रेन में हैं, तो ${currentStation.name} पर सुरक्षित उतरें और ${route.segments[0]?.lineName ?? 'सही लाइन की ट्रेन'} पकड़ें।`,
        ),
        wrong_direction: localize(
          lang,
          `You are travelling the wrong way. Get off at ${currentStation.name} and change to the opposite direction (${route.segments[0]?.directionLabel ?? ''}).`,
          `तुम्ही विरुद्ध दिशेने जात आहात. ${currentStation.name} येथे उतरून विरुद्ध दिशेच्या (${route.segments[0]?.directionLabel ?? ''}) गाडीत बसा.`,
          `आप उल्टी दिशा में जा रहे हैं। ${currentStation.name} पर उतरकर विपरीत दिशा (${route.segments[0]?.directionLabel ?? ''}) की ट्रेन लें।`,
        ),
        missed_interchange: localize(
          lang,
          `Missed interchange noted at ${currentStation.name}. Follow the ${route.totalStops}-stop recovery path below to reach ${destStation.name}.`,
          `तुमचा इंटरचेंज चुकला आहे. ${currentStation.name} पासून खालील ${route.totalStops} थांब्यांचा मार्ग वापरून ${destStation.name} येथे पोहोचा.`,
          `आपका इंटरचेंज छूट गया है। ${currentStation.name} से नीचे दिए ${route.totalStops} स्टॉप वाले रास्ते से ${destStation.name} पहुंचें।`,
        ),
        missed_stop: localize(
          lang,
          `Missed stop recovery from ${currentStation.name} back to ${destStation.name} (${route.totalStops} stops).`,
          `${currentStation.name} येथून ${destStation.name} कडे परत जाण्याचा ${route.totalStops} थांब्यांचा मार्ग तयार आहे.`,
          `${currentStation.name} से ${destStation.name} वापस जाने का ${route.totalStops} स्टॉप का रास्ता तैयार है।`,
        ),
        wrong_station: localize(
          lang,
          `You got off at ${currentStation.name}. Continue from here to ${destStation.name} in ${route.totalStops} stops.`,
          `तुम्ही चुकीने ${currentStation.name} येथे उतरलात. येथून ${destStation.name} फक्त ${route.totalStops} थांब्यांवर आहे.`,
          `आप गलती से ${currentStation.name} पर उतर गए हैं। यहाँ से ${destStation.name} के लिए ${route.totalStops} स्टॉप का मार्ग नीचे है।`,
        ),
        wrong_route: localize(
          lang,
          `Updated recovery route from ${currentStation.name} to ${destStation.name} calculated.`,
          `${currentStation.name} पासून ${destStation.name} कडे जाणारा अचूक मार्ग तयार आहे.`,
          `${currentStation.name} से ${destStation.name} के लिए अपडेटेड रिकवरी मार्ग तैयार है।`,
        ),
        destination_change: localize(
          lang,
          `Destination updated to ${destStation.name}. Follow this ${route.totalStops}-stop route from ${currentStation.name}.`,
          `नवीन अंतिम स्थानक ${destStation.name} निवडले आहे. ${currentStation.name} पासून ${route.totalStops} थांब्यांचा रस्ता पहा.`,
          `आपकी नई मंज़िल ${destStation.name} है। ${currentStation.name} से ${route.totalStops} स्टॉप का नया रास्ता देखें।`,
        ),
        platform_confusion: localize(
          lang,
          `At ${currentStation.name}, check official station boards for ${route.segments[0]?.lineName ?? 'your line'} (${route.segments[0]?.directionLabel ?? ''}) towards ${destStation.name}.`,
          `${currentStation.name} स्थानकावर ${destStation.name} साठी ${route.segments[0]?.lineName ?? ''} फलक पहा.`,
          `${currentStation.name} स्टेशन पर ${destStation.name} जाने वाली ${route.segments[0]?.lineName ?? ''} का बोर्ड देखें।`,
        ),
        accessible_alternative: localize(
          lang,
          `Accessibility-aware route from ${currentStation.name} to ${destStation.name} calculated (${route.interchangeCount === 0 ? 'direct line' : `${route.interchangeCount} interchange`}). Confirm live lift status with staff.`,
          `सुलभतेच्या पसंतीनुसार ${currentStation.name} ते ${destStation.name} मार्ग तयार आहे. लिफ्टची थेट स्थिती कर्मचाऱ्यांकडून तपासा.`,
          `सुलभता प्राथमिकताओं के साथ ${currentStation.name} से ${destStation.name} का मार्ग तैयार है। कृपया लिफ़्ट की लाइव स्थिति स्टाफ से पुष्टि करें।`,
        ),
        disruption: localize(
          lang,
          `Planned dataset route from ${currentStation.name} to ${destStation.name} (${route.totalStops} stops). Live service disruption status cannot be checked here; confirm with staff.`,
          `${currentStation.name} ते ${destStation.name} मार्ग उपलब्ध आहे, परंतु थेट सेवा अडथळ्याची माहिती येथे नाही — कर्मचाऱ्यांकडून खात्री करा.`,
          `${currentStation.name} से ${destStation.name} का नक्शा मार्ग नीचे है। लाइव सेवा बाधा जानकारी उपलब्ध नहीं है; स्टाफ से पुष्टि करें।`,
        ),
        other: localize(
          lang,
          `Updated route from ${currentStation.name} to ${destStation.name} (${route.totalStops} stops) computed from verified data.`,
          `${currentStation.name} ते ${destStation.name} (${route.totalStops} थांबे) मार्ग तयार आहे.`,
          `${currentStation.name} से ${destStation.name} (${route.totalStops} स्टॉप) का मार्ग नीचे दिया गया है।`,
        ),
      };

      steps.push(scenarioIntro[input.scenario]);
      steps.push(...simpleBase);
    }

    if (accessibilityRequested && route.accessibilityAssessment.documentedStepFreeSupport !== 'documented') {
      staffConfirmationNotes.unshift(
        localize(
          lang,
          'Documented lift availability could not be confirmed for all stations on this recovery route; confirm step-free access with staff.',
          'या मार्गावरील सर्व स्थानकांवर लिफ्टची खात्री उपलब्ध नाही; कृपया कर्मचाऱ्यांना विचारा.',
          'इस रिकवरी मार्ग के सभी स्टेशनों पर लिफ़्ट की पुष्टि उपलब्ध नहीं है; स्टाफ से पूछें।',
        ),
      );
    }

    const statusLabel: RecoveryStatusLabel =
      input.scenario === 'disruption' ||
      input.scenario === 'platform_confusion' ||
      (accessibilityRequested && route.accessibilityAssessment.documentedStepFreeSupport !== 'documented')
        ? 'staff_confirmation_recommended'
        : 'route_calculated';

    return {
      scenario: input.scenario,
      stationInfo: currentStation,
      route,
      recovery: {
        scenario: input.scenario,
        statusLabel,
        headline: steps[0] ?? `${route.origin.name} → ${route.destination.name}`,
        nextAction:
          route.sameStation
            ? steps[1] ?? steps[0]
            : localize(
                lang,
                `Check the station display at ${currentStation.name} for ${route.segments[0]?.lineName ?? 'your line'} (${route.segments[0]?.directionLabel ?? ''}).`,
                `${currentStation.name} स्थानकावर ${route.segments[0]?.lineName ?? ''} चा फलक पहा.`,
                `${currentStation.name} स्टेशन पर ${route.segments[0]?.lineName ?? ''} के लिए डिस्प्ले बोर्ड देखें।`,
              ),
        recoverySteps: steps,
        verifiedFacts,
        staffConfirmationNotes,
        missingInformation: [],
        comparison,
        ...(input.scenario === 'disruption'
          ? {
              liveDisruptionNote: localize(
                lang,
                'No live Pune Metro disruption feed is integrated. Confirm live train status at the station before travelling.',
                'पुणे मेट्रोची थेट सेवा अडथळा माहिती उपलब्ध नाही. प्रवासापूर्वी स्थानकावर खात्री करा.',
                'पुणे मेट्रो का कोई लाइव बाधा फ़ीड जुड़ा नहीं है। सफर से पहले स्टेशन पर पुष्टि करें।',
              ),
            }
          : {}),
      },
    };
  }
}
