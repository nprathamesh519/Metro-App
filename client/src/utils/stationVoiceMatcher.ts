import type { TransitStation } from '@shared/types';

/**
 * Verified station spoken/transliterated variants in English, Marathi, and Hindi.
 * Strictly maps only to existing Pune Metro stations in the verified dataset.
 */
const STATION_SPOKEN_VARIANTS: Record<string, string[]> = {
  'pcmc-bhavan': [
    'pcmc bhavan',
    'pcmc',
    'pimpri',
    'pimpri chinchwad',
    'पिंपरी',
    'पिंपरी चिंचवड',
    'पीसीएमसी',
    'पीसीएमसी भवन',
    'पी सी एम सी',
  ],
  'sant-tukaram-nagar': [
    'sant tukaram nagar',
    'sant tukaram',
    'tukaram nagar',
    'संत तुकाराम नगर',
    'संत तुकाराम',
    'तुकाराम नगर',
    'संत तुकारामनगर',
  ],
  bhosari: ['bhosari', 'nashik phata', 'भोसरी', 'नाशिक फाटा', 'भोसरी नाशिक फाटा'],
  kasarwadi: ['kasarwadi', 'कासारवाडी', 'कासरवाडी'],
  phugewadi: ['phugewadi', 'फुगेवाडी'],
  dapodi: ['dapodi', 'दापोडी'],
  bopodi: ['bopodi', 'बोपोडी'],
  khadki: ['khadki', 'खडकी', 'खड़की'],
  'range-hill': ['range hill', 'range hills', 'रेंज हिल', 'रेंज हिल्स'],
  'shivaji-nagar': [
    'shivaji nagar',
    'shivajinagar',
    'शिवाजीनगर',
    'शिवाजी नगर',
  ],
  'district-court': [
    'district court',
    'civil court',
    'जिल्हा न्यायालय',
    'सिव्हिल कोर्ट',
    'डिस्ट्रिक्ट कोर्ट',
    'ज़िला न्यायालय',
    'जिला न्यायालय',
    'सिविल कोर्ट',
  ],
  'kasba-peth': ['kasba peth', 'budhwar peth', 'कसबा पेठ', 'बुधवार पेठ'],
  mandai: ['mandai', 'mahatma phule mandai', 'मंडई', 'मंडी'],
  swargate: ['swargate', 'स्वारगेट'],
  vanaz: ['vanaz', 'वनाझ', 'वनाज़', 'वनाज', 'वनज'],
  'anand-nagar': ['anand nagar', 'आनंद नगर', 'आनंदनगर'],
  'ideal-colony': ['ideal colony', 'आयडियल कॉलनी', 'आइडियल कॉलोनी'],
  'nal-stop': ['nal stop', 'नळ स्टॉप', 'नल स्टॉप'],
  'garware-college': ['garware college', 'garware', 'गरवारे कॉलेज', 'गरवारे'],
  'deccan-gymkhana': ['deccan gymkhana', 'deccan', 'डेक्कन जिमखाना', 'डेक्कन'],
  'chhatrapati-sambhaji-udyan': [
    'chhatrapati sambhaji udyan',
    'sambhaji udyan',
    'संभाजी उद्यान',
    'छत्रपती संभाजी उद्यान',
    'छत्रपति संभाजी उद्यान',
  ],
  pmc: ['pmc', 'pune municipal corporation', 'पीएमसी', 'महानगरपालिका', 'महापालिका'],
  'mangalwar-peth': ['mangalwar peth', 'मंगळवार पेठ', 'मंगलवार पेठ'],
  'pune-railway-station': [
    'pune railway station',
    'pune junction',
    'railway station',
    'पुणे रेल्वे स्टेशन',
    'पुणे रेलवे स्टेशन',
    'रेल्वे स्टेशन',
    'रेलवे स्टेशन',
    'पुणे स्टेशन',
    'पुणे जंक्शन',
  ],
  'ruby-hall-clinic': ['ruby hall clinic', 'ruby hall', 'रुबी हॉल', 'रूबी हॉल', 'रुबी हॉल क्लिनिक'],
  'bund-garden': ['bund garden', 'बंड गार्डन'],
  yerwada: ['yerwada', 'yerawada', 'येरवडा', 'येरवड़ा'],
  'kalyani-nagar': ['kalyani nagar', 'कल्याणी नगर', 'कल्याणीनगर'],
  ramwadi: ['ramwadi', 'रामवाडी', 'रामवाड़ी'],
};

function normalizePhrase(input: string): string {
  return input
    .toLowerCase()
    .replace(/[.,!?।|"'()[\]{}:;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getCandidateTerms(station: TransitStation): string[] {
  const extra = STATION_SPOKEN_VARIANTS[station.stationId] ?? [];
  const raw = [station.name, ...station.aliases, ...extra];
  const unique = new Set<string>();
  for (const term of raw) {
    const clean = normalizePhrase(term);
    if (clean.length >= 2) {
      unique.add(clean);
    }
  }
  return Array.from(unique).sort((a, b) => b.length - a.length);
}

export function stationMatchesQuery(station: TransitStation, rawQuery: string): boolean {
  const q = normalizePhrase(rawQuery);
  if (!q) {
    return true;
  }
  if (station.stationId.toLowerCase().includes(q)) {
    return true;
  }
  return getCandidateTerms(station).some((term) => term.includes(q));
}

export function findMatchingStationFromSpeech(
  transcript: string,
  stations: TransitStation[],
): TransitStation | null {
  const normalized = normalizePhrase(transcript);
  if (!normalized) {
    return null;
  }

  // Exact full phrase match first
  for (const station of stations) {
    for (const term of getCandidateTerms(station)) {
      if (normalized === term) {
        return station;
      }
    }
  }

  // Longest contained phrase match next (prefer longer specific station names)
  let bestMatch: { station: TransitStation; length: number } | null = null;
  for (const station of stations) {
    for (const term of getCandidateTerms(station)) {
      if (normalized.includes(term)) {
        if (!bestMatch || term.length > bestMatch.length) {
          bestMatch = { station, length: term.length };
        }
      }
    }
  }

  return bestMatch?.station ?? null;
}

export interface ParsedVoiceTrip {
  origin: TransitStation | null;
  destination: TransitStation | null;
}

const TRIP_SPLIT_PATTERNS = [
  /\bto\b/i,
  /\btill\b/i,
  /\s+ते\s+/,
  /\s+पासून\s+/,
  /\s+पर्यंत\s*/,
  /\s+से\s+/,
  /\s+तक\s*/,
  /->|→/,
];

export function parseTripFromSpeech(
  transcript: string,
  stations: TransitStation[],
): ParsedVoiceTrip {
  const cleaned = normalizePhrase(
    transcript
      .replace(/^\s*(?:from|कुठून|कहाँ से)\s+/i, '')
      .replace(/\s*(?:जाना है|जायचे आहे|मेट्रो|metro|station|स्टेशन)\s*/gi, ' '),
  );

  // 1. Try splitting around common English/Marathi/Hindi "A to B" connectors
  for (const pattern of TRIP_SPLIT_PATTERNS) {
    const parts = cleaned
      .split(pattern)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      const origin = findMatchingStationFromSpeech(parts[0], stations);
      const destination = findMatchingStationFromSpeech(parts.slice(1).join(' '), stations);
      if (origin && destination && origin.stationId !== destination.stationId) {
        return { origin, destination };
      }
    }
  }

  // 2. Fallback: find distinct mentioned stations sorted by first appearance index
  const foundPositions: Array<{ station: TransitStation; index: number; len: number }> = [];
  for (const station of stations) {
    let earliestIdx = -1;
    let bestLen = 0;
    for (const term of getCandidateTerms(station)) {
      const idx = cleaned.indexOf(term);
      if (idx >= 0 && (earliestIdx === -1 || idx < earliestIdx)) {
        earliestIdx = idx;
        bestLen = term.length;
      }
    }
    if (earliestIdx >= 0) {
      foundPositions.push({ station, index: earliestIdx, len: bestLen });
    }
  }

  foundPositions.sort((a, b) => a.index - b.index || b.len - a.len);

  if (foundPositions.length >= 2) {
    return {
      origin: foundPositions[0].station,
      destination: foundPositions[1].station,
    };
  }

  if (foundPositions.length === 1) {
    return {
      origin: null,
      destination: foundPositions[0].station,
    };
  }

  return { origin: null, destination: null };
}
