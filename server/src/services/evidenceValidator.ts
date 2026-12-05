import fs from 'node:fs';
import path from 'node:path';
import type { EvidenceItem, StructuredMobilityGuidance, SupportedLanguage } from '../../../shared/types.js';

interface TransitManifestDataset {
  id?: string;
  verified?: boolean;
}

interface TransitManifest {
  datasets?: TransitManifestDataset[];
}

export function loadVerifiedSourceRefs(rootDir: string): Set<string> {
  const refs = new Set<string>();
  try {
    const manifestPath = path.join(rootDir, 'data', 'transit-manifest.json');
    if (fs.existsSync(manifestPath)) {
      const raw = fs.readFileSync(manifestPath, 'utf8');
      const parsed = JSON.parse(raw) as TransitManifest;
      if (Array.isArray(parsed.datasets)) {
        for (const ds of parsed.datasets) {
          if (ds && typeof ds.id === 'string' && ds.id.trim() && ds.verified !== false) {
            refs.add(ds.id.trim());
          }
        }
      }
    }

    const networkPath = path.join(rootDir, 'data', 'pune-metro.json');
    if (fs.existsSync(networkPath)) {
      const rawNet = fs.readFileSync(networkPath, 'utf8');
      const net = JSON.parse(rawNet) as {
        datasetId?: string;
        stations?: Array<{ stationId?: string }>;
        lines?: Array<{ lineId?: string }>;
      };
      if (typeof net.datasetId === 'string') {
        refs.add(net.datasetId);
      }
      if (Array.isArray(net.stations)) {
        for (const s of net.stations) {
          if (typeof s.stationId === 'string') {
            refs.add(`pune-metro:station:${s.stationId}`);
          }
        }
      }
      if (Array.isArray(net.lines)) {
        for (const l of net.lines) {
          if (typeof l.lineId === 'string') {
            refs.add(`pune-metro:line:${l.lineId}`);
          }
        }
      }
    }
  } catch {
    return refs;
  }
  return refs;
}

export function stripFabricatedConfidence(text: string): string {
  return text
    .replace(/\b\d{1,3}(?:\.\d+)?%\s*(?:confidence|certainty|sure|accurate)\b/gi, '')
    .replace(/\((?:confidence|certainty)\s*[:=]?\s*\d{1,3}(?:\.\d+)?%\)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function normalizeEvidenceList(
  rawEvidence: EvidenceItem[],
  verifiedSourceRefs: Set<string>,
): { evidence: EvidenceItem[]; downgradedVerifiedClaims: number } {
  let downgradedVerifiedClaims = 0;

  const evidence: EvidenceItem[] = rawEvidence.map((item) => {
    const cleanDetail = stripFabricatedConfidence(item.detail) || item.detail.trim();
    const cleanRef = item.sourceRef?.trim() || undefined;

    if (item.category === 'VERIFIED') {
      if (cleanRef && verifiedSourceRefs.has(cleanRef)) {
        return {
          category: 'VERIFIED',
          detail: cleanDetail,
          sourceRef: cleanRef,
        };
      }
      downgradedVerifiedClaims += 1;
      return {
        category: 'UNCONFIRMED',
        detail: cleanDetail,
        ...(cleanRef ? { sourceRef: `unverified:${cleanRef}` } : {}),
      };
    }

    return {
      category: item.category,
      detail: cleanDetail,
      ...(cleanRef ? { sourceRef: cleanRef } : {}),
    };
  });

  return { evidence, downgradedVerifiedClaims };
}

export const UNVERIFIED_CLAIM_FALLBACK_NOTE: Record<SupportedLanguage, string> = {
  en: 'Some operational or transit details could not be matched against a verified dataset or tool result and must be confirmed at the station or via official transit sources.',
  mr: 'काही वाहतूक किंवा स्थानक तपशील प्रमाणित डेटाशी किंवा टूल निकालाशी जुळले नाहीत; कृपया स्थानक कर्मचारी किंवा अधिकृत स्रोतांकडून खात्री करा.',
  hi: 'कुछ परिवहन या स्टेशन विवरण सत्यापित डेटासेट या टूल परिणाम से मेल नहीं खाते; कृपया स्टेशन कर्मचारियों या आधिकारिक स्रोतों से पुष्टि करें।',
};

export interface ValidatedGuidanceResult {
  guidance: StructuredMobilityGuidance;
  downgradedVerifiedClaims: number;
}

/**
 * Enforces evidence integrity on Gemini outputs:
 * - Never allows Gemini to mark claims as VERIFIED without a matching verified sourceRef.
 * - Strips fabricated confidence percentages.
 * - Marks requiresStaffConfirmation when unverified claims were downgraded.
 */
export function validateAndNormalizeGuidance(
  rawGuidance: StructuredMobilityGuidance,
  requestedLanguage: SupportedLanguage,
  verifiedSourceRefs: Set<string>,
): ValidatedGuidanceResult {
  const { evidence: normalizedEvidence, downgradedVerifiedClaims } = normalizeEvidenceList(
    rawGuidance.evidence,
    verifiedSourceRefs,
  );

  const unknownInformation = rawGuidance.unknownInformation
    .map(stripFabricatedConfidence)
    .filter(Boolean);

  if (downgradedVerifiedClaims > 0) {
    const note = UNVERIFIED_CLAIM_FALLBACK_NOTE[requestedLanguage];
    if (!unknownInformation.includes(note)) {
      unknownInformation.push(note);
    }
  }

  const hasUnconfirmed = normalizedEvidence.some((e) => e.category === 'UNCONFIRMED');

  return {
    downgradedVerifiedClaims,
    guidance: {
      intent: rawGuidance.intent.trim(),
      language: requestedLanguage,
      observations: rawGuidance.observations.map(stripFabricatedConfidence).filter(Boolean),
      summary: stripFabricatedConfidence(rawGuidance.summary) || rawGuidance.summary.trim(),
      nextActions: rawGuidance.nextActions.map(stripFabricatedConfidence).filter(Boolean),
      accessibilityNotes: rawGuidance.accessibilityNotes
        .map(stripFabricatedConfidence)
        .filter(Boolean),
      evidence: normalizedEvidence,
      unknownInformation,
      clarificationQuestion: rawGuidance.clarificationQuestion
        ? stripFabricatedConfidence(rawGuidance.clarificationQuestion)
        : null,
      requiresStaffConfirmation:
        rawGuidance.requiresStaffConfirmation || downgradedVerifiedClaims > 0 || hasUnconfirmed,
    },
  };
}
