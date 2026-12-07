import type {
  SupportedLanguage,
  TransitLineId,
  TransitStation,
  VisualNavigatorAnalysis,
} from '../../../shared/types.js';
import { stripFabricatedConfidence } from './evidenceValidator.js';
import type { TransitRepository } from './transitRepository.js';

function detectLineIdsFromText(rawLineText: string | null): TransitLineId[] {
  if (!rawLineText) {
    return [];
  }
  const lower = rawLineText.toLowerCase();
  const found: TransitLineId[] = [];
  if (lower.includes('purple') || lower.includes('line 1') || lower.includes('पर्पल') || lower.includes('जांभळ')) {
    found.push('purple');
  }
  if (lower.includes('aqua') || lower.includes('line 2') || lower.includes('अ‍ॅक्वा') || lower.includes('एक्वा') || lower.includes('निळ')) {
    found.push('aqua');
  }
  return found;
}

function isFacilityDocumentedOnStation(
  station: TransitStation,
  facilityType: VisualNavigatorAnalysis['detectedFacilities'][number]['facilityType'],
): boolean {
  const acc = station.documentedAccessibility;
  switch (facilityType) {
    case 'lift':
      return acc.liftsDocumented === true;
    case 'wheelchair_accessible':
      return acc.liftsDocumented === true || acc.rampsDocumented === true;
    case 'toilet':
      return acc.accessibleRestroomsDocumented === true;
    case 'tactile_guidance':
      return acc.tactilePathwaysDocumented === true;
    default:
      return false;
  }
}

export function verifyVisionAnalysisWithTransitData(params: {
  rawAnalysis: VisualNavigatorAnalysis;
  transitRepo?: TransitRepository;
  contextStationId?: string;
  language: SupportedLanguage;
}): {
  visualAnalysis: VisualNavigatorAnalysis;
  verifiedSourceRefs: string[];
  conflictDetected: boolean;
  conflictWarningMessage: string | null;
} {
  const { rawAnalysis, transitRepo, contextStationId, language } = params;
  const verifiedSourceRefs: string[] = [];

  const sanitizedExtracted = rawAnalysis.extractedText.map((item) => ({
    ...item,
    originalText: stripFabricatedConfidence(item.originalText),
    translatedText: stripFabricatedConfidence(item.translatedText),
  }));

  const sanitizedSigns = rawAnalysis.detectedSigns.map((sign) => ({
    ...sign,
    title: stripFabricatedConfidence(sign.title),
    rawText: stripFabricatedConfidence(sign.rawText),
    meaning: stripFabricatedConfidence(sign.meaning),
  }));

  const sanitizedArrows = rawAnalysis.detectedArrows.map((arrow) => ({
    ...arrow,
    associatedText: stripFabricatedConfidence(arrow.associatedText),
    evidence: stripFabricatedConfidence(arrow.evidence),
  }));

  let matchedStation: TransitStation | undefined;
  if (transitRepo && transitRepo.isLoaded()) {
    const candidateName = rawAnalysis.platformInformation.detectedStationName?.trim();
    if (candidateName) {
      matchedStation = transitRepo.resolveStation(candidateName);
    } else if (contextStationId?.trim()) {
      matchedStation = transitRepo.resolveStation(contextStationId);
    }
  }

  let datasetVerificationStatus = rawAnalysis.platformInformation.datasetVerificationStatus;
  let datasetWarning = rawAnalysis.platformInformation.datasetWarning
    ? stripFabricatedConfidence(rawAnalysis.platformInformation.datasetWarning)
    : null;
  let conflictDetected = false;

  if (matchedStation) {
    verifiedSourceRefs.push(`pune-metro:station:${matchedStation.stationId}`);
    const detectedLines = detectLineIdsFromText(rawAnalysis.platformInformation.detectedLine);
    const hasLineConflict =
      detectedLines.length > 0 &&
      detectedLines.some((lineId) => !matchedStation!.lines.includes(lineId));

    if (hasLineConflict) {
      conflictDetected = true;
      datasetVerificationStatus = 'conflict_warning';
      const expectedLines = matchedStation.lines
        .map((l) => (l === 'purple' ? 'Purple Line' : 'Aqua Line'))
        .join(' & ');
      datasetWarning =
        language === 'mr'
          ? `नोंदवलेला मार्ग विसंगत आहे: प्रमाणित पुणे मेट्रो डेटानुसार ${matchedStation.name} स्थानक फक्त ${expectedLines} वर आहे. कृपया स्थानकावर खात्री करा.`
          : language === 'hi'
            ? `लाइन जानकारी में अंतर: सत्यापित पुणे मेट्रो डेटा के अनुसार ${matchedStation.name} स्टेशन केवल ${expectedLines} पर है। कृपया स्टेशन पर पुष्टि करें।`
            : `Line conflict with verified dataset: ${matchedStation.name} serves ${expectedLines} on punemetrorail.org, not "${rawAnalysis.platformInformation.detectedLine}". Please confirm with station staff.`;
    } else if (matchedStation.operationalStatus !== 'operational') {
      conflictDetected = true;
      datasetVerificationStatus = 'conflict_warning';
      datasetWarning =
        language === 'mr'
          ? `सावधान: ${matchedStation.name} स्थानक सध्या प्रवाशांसाठी बंद (अकार्यरत) नोंदवलेले आहे.`
          : language === 'hi'
            ? `चेतावनी: ${matchedStation.name} स्टेशन अभी यात्रियों के लिए बंद (गैर-संचालित) दर्ज है।`
            : `Operational notice: ${matchedStation.name} is documented as non-operational in the verified Pune Metro dataset.`;
    } else {
      datasetVerificationStatus = 'verified_match';
    }
  } else if (
    rawAnalysis.platformInformation.detectedStationName ||
    rawAnalysis.platformInformation.detectedLine ||
    rawAnalysis.platformInformation.platformNumbers.length > 0
  ) {
    datasetVerificationStatus = 'unconfirmed';
  } else {
    datasetVerificationStatus = 'not_applicable';
  }

  const sanitizedFacilities = rawAnalysis.detectedFacilities.map((facility) => {
    let status = facility.recognitionStatus;
    if (status === 'verified_station_data') {
      if (!matchedStation || !isFacilityDocumentedOnStation(matchedStation, facility.facilityType)) {
        status = 'visually_observed';
      }
    } else if (
      status === 'visually_observed' &&
      matchedStation &&
      isFacilityDocumentedOnStation(matchedStation, facility.facilityType)
    ) {
      status = 'verified_station_data';
    }

    return {
      ...facility,
      name: stripFabricatedConfidence(facility.name),
      recognitionStatus: status,
      visualEvidence: stripFabricatedConfidence(facility.visualEvidence),
      extractedSignText: stripFabricatedConfidence(facility.extractedSignText),
      explanation: stripFabricatedConfidence(facility.explanation),
    };
  });

  return {
    verifiedSourceRefs,
    conflictDetected,
    conflictWarningMessage: datasetWarning,
    visualAnalysis: {
      detectedLanguage: stripFabricatedConfidence(rawAnalysis.detectedLanguage) || 'Unknown',
      extractedText: sanitizedExtracted,
      detectedSigns: sanitizedSigns,
      detectedArrows: sanitizedArrows,
      detectedFacilities: sanitizedFacilities,
      platformInformation: {
        detectedStationName: matchedStation?.name ?? rawAnalysis.platformInformation.detectedStationName,
        detectedLine: rawAnalysis.platformInformation.detectedLine,
        platformNumbers: rawAnalysis.platformInformation.platformNumbers.map(stripFabricatedConfidence),
        directionBoards: rawAnalysis.platformInformation.directionBoards.map(stripFabricatedConfidence),
        datasetVerificationStatus,
        datasetWarning,
      },
      imageQuality: {
        assessment: rawAnalysis.imageQuality.assessment,
        warnings: rawAnalysis.imageQuality.warnings.map(stripFabricatedConfidence).filter(Boolean),
        suggestions: rawAnalysis.imageQuality.suggestions.map(stripFabricatedConfidence).filter(Boolean),
      },
    },
  };
}
