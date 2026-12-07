import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  CATEGORY_DEFAULT_SITUATION,
  CATEGORY_SITUATIONS,
  EMERGENCY_GUIDANCE_LIBRARY,
  EMERGENCY_REPORT_DISCLAIMER,
  EMERGENCY_SERVICE_DISCLAIMER,
  EMERGENCY_STATION_UNAVAILABLE_MSG,
  VERIFIED_STATIC_EMERGENCY_CONTACTS,
  type EmergencyCategoryId,
  type EmergencyContactItem,
  type EmergencySituationGuidance,
  type EmergencySituationId,
} from '../../../shared/emergency.js';
import type {
  EmergencyInfoResponse,
  EmergencyReportResponse,
  EmergencyStationDetails,
  SupportedLanguage,
} from '../../../shared/types.js';
import { AppError } from '../middleware/errorHandler.js';
import type { IndoorMapRepository } from './indoorMapRepository.js';
import type { TransitRepository } from './transitRepository.js';

interface ContactsFilePayload {
  contacts?: EmergencyContactItem[];
}

interface StoredAnonymousReportRecord {
  reportId: string;
  submittedAt: string;
  category: EmergencyCategoryId;
  situation: EmergencySituationId;
  stationId: string | null;
  immediateAssistanceRequired: boolean;
}

const DUPLICATE_COOLDOWN_MS = 15_000;
const ABUSE_WINDOW_MS = 5 * 60_000;
const MAX_REPORTS_PER_WINDOW = 6;
const MAX_RECORDS_IN_MEMORY = 200;

export function sanitizePassengerText(raw: string | undefined, maxLen = 600): string {
  if (!raw) {
    return '';
  }
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export class EmergencyService {
  private readonly transitRepo: TransitRepository;
  private readonly indoorRepo?: IndoorMapRepository;
  private readonly contacts: EmergencyContactItem[];
  private readonly recentFingerprints = new Map<string, number>();
  private readonly recentSenderTimestamps = new Map<string, number[]>();
  private readonly nonPublicReportLog: StoredAnonymousReportRecord[] = [];

  constructor(
    transitRepo: TransitRepository,
    indoorRepo?: IndoorMapRepository,
    rootDir: string = process.cwd(),
  ) {
    this.transitRepo = transitRepo;
    this.indoorRepo = indoorRepo;
    this.contacts = this.loadContacts(rootDir);
  }

  private loadContacts(rootDir: string): EmergencyContactItem[] {
    try {
      const filePath = path.join(rootDir, 'data', 'emergency-contacts.json');
      if (!fs.existsSync(filePath)) {
        return VERIFIED_STATIC_EMERGENCY_CONTACTS;
      }
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as ContactsFilePayload;
      if (!Array.isArray(raw.contacts) || raw.contacts.length === 0) {
        return VERIFIED_STATIC_EMERGENCY_CONTACTS;
      }
      // Security & safety guard: never expose a phone number unless explicitly marked verified
      return raw.contacts.map((c) => ({
        ...c,
        phoneNumber: c.verified && c.phoneNumber ? c.phoneNumber.trim() : null,
      }));
    } catch {
      return VERIFIED_STATIC_EMERGENCY_CONTACTS;
    }
  }

  public getContacts(): EmergencyContactItem[] {
    return this.contacts;
  }

  public resolveCategoryAndSituation(
    category?: EmergencyCategoryId,
    situation?: EmergencySituationId,
  ): { category: EmergencyCategoryId; situation: EmergencySituationId } {
    if (situation && EMERGENCY_GUIDANCE_LIBRARY[situation]) {
      const g = EMERGENCY_GUIDANCE_LIBRARY[situation];
      if (!category || g.categoryId === category || CATEGORY_SITUATIONS[category]?.includes(situation)) {
        return { category: g.categoryId, situation };
      }
    }
    const resolvedCategory: EmergencyCategoryId = category ?? 'medical_help';
    return {
      category: resolvedCategory,
      situation: CATEGORY_DEFAULT_SITUATION[resolvedCategory],
    };
  }

  public getGuidance(situation: EmergencySituationId): EmergencySituationGuidance {
    return EMERGENCY_GUIDANCE_LIBRARY[situation] ?? EMERGENCY_GUIDANCE_LIBRARY.other_emergency;
  }

  public getStationDetails(
    stationInput: string | undefined,
    unknownStation: boolean,
    language: SupportedLanguage,
  ): EmergencyStationDetails | null {
    const cleaned = sanitizePassengerText(stationInput, 80);
    if (unknownStation || !cleaned || cleaned.toLowerCase() === 'unknown') {
      return null;
    }

    const station = this.transitRepo.resolveStation(cleaned);
    if (!station) {
      throw new AppError(
        `Unknown station "${cleaned}". Select a verified Pune Metro station or mark your station as unknown.`,
        400,
        'INVALID_STATION',
      );
    }

    const lineById = new Map(this.transitRepo.getLines().map((line) => [line.lineId, line]));
    const lines = station.lines.map((lineId) => {
      const line = lineById.get(lineId);
      return {
        lineId,
        name: line?.name ?? lineId,
        colorHex: line?.colorHex ?? '#7C3AED',
      };
    });

    const acc = station.documentedAccessibility;
    const documentedAccessibility: string[] = [];
    if (acc.liftsDocumented) documentedAccessibility.push('Lifts documented in station record');
    if (acc.rampsDocumented) documentedAccessibility.push('Ramps documented in station record');
    if (acc.tactilePathwaysDocumented) documentedAccessibility.push('Tactile pathways documented');
    if (acc.accessibleRestroomsDocumented) {
      documentedAccessibility.push('Accessible restrooms documented');
    }
    if (acc.audioAnnouncementsDocumented) {
      documentedAccessibility.push('Station audio announcements documented');
    }

    const indoorSummary = this.indoorRepo
      ?.listIndoorStations()
      .find((item) => item.stationId === station.stationId);
    const indoorMapAvailable = indoorSummary?.mapAvailability === 'available';

    return {
      stationId: station.stationId,
      stationName: station.name,
      operationalStatus: station.operationalStatus,
      lines,
      documentedAccessibility,
      indoorMapAvailable,
      // Station-specific emergency facility rooms, station guard phone numbers, & exits are not in Pune Metro dataset
      stationSpecificInfoAvailable: false,
      notice: EMERGENCY_STATION_UNAVAILABLE_MSG[language],
    };
  }

  public getEmergencyInfo(params: {
    category?: EmergencyCategoryId;
    situation?: EmergencySituationId;
    stationId?: string;
    unknownStation?: boolean;
    language?: SupportedLanguage;
  }): EmergencyInfoResponse {
    const language: SupportedLanguage = params.language ?? 'en';
    const resolved = this.resolveCategoryAndSituation(params.category, params.situation);
    const stationInfo = this.getStationDetails(
      params.stationId,
      Boolean(params.unknownStation),
      language,
    );

    return {
      language,
      category: resolved.category,
      situation: resolved.situation,
      guidance: this.getGuidance(resolved.situation),
      contacts: this.contacts,
      serviceDisclaimer: EMERGENCY_SERVICE_DISCLAIMER[language],
      reportDisclaimer: EMERGENCY_REPORT_DISCLAIMER[language],
      stationInfo,
    };
  }

  public submitReport(
    input: {
      category: EmergencyCategoryId;
      situation?: EmergencySituationId;
      stationId?: string;
      unknownStation?: boolean;
      description?: string;
      immediateAssistanceRequired: boolean;
      optionalContact?: string;
      language: SupportedLanguage;
    },
    senderKey: string,
  ): EmergencyReportResponse {
    const now = Date.now();
    const resolved = this.resolveCategoryAndSituation(input.category, input.situation);
    const cleanDescription = sanitizePassengerText(input.description, 600);
    // Contact info is validated and stripped immediately; never logged or exposed
    const _sanitizedContact = sanitizePassengerText(input.optionalContact, 80);

    const stationInfo = this.getStationDetails(
      input.stationId,
      Boolean(input.unknownStation),
      input.language,
    );

    // Prevent burst spam from the same client
    const priorTimestamps = (this.recentSenderTimestamps.get(senderKey) ?? []).filter(
      (ts) => now - ts < ABUSE_WINDOW_MS,
    );
    if (priorTimestamps.length >= MAX_REPORTS_PER_WINDOW) {
      throw new AppError(
        'Too many emergency report submissions in a short time. For urgent assistance, call 112 or speak with station staff directly.',
        429,
        'EMERGENCY_REPORT_RATE_LIMIT',
      );
    }

    // Deduplicate accidental double-taps or identical spam repeats
    const dedupHash = crypto
      .createHash('sha256')
      .update(
        `${senderKey}|${resolved.category}|${resolved.situation}|${stationInfo?.stationId ?? 'unknown'}|${cleanDescription.toLowerCase()}`,
      )
      .digest('hex');

    for (const [key, ts] of this.recentFingerprints.entries()) {
      if (now - ts > DUPLICATE_COOLDOWN_MS) {
        this.recentFingerprints.delete(key);
      }
    }

    const lastSeen = this.recentFingerprints.get(dedupHash);
    if (lastSeen && now - lastSeen < DUPLICATE_COOLDOWN_MS) {
      throw new AppError(
        'A duplicate report was just received. Please contact 112 or nearby station staff directly if urgent help is needed.',
        429,
        'DUPLICATE_EMERGENCY_REPORT',
      );
    }

    this.recentFingerprints.set(dedupHash, now);
    priorTimestamps.push(now);
    this.recentSenderTimestamps.set(senderKey, priorTimestamps);

    const reportId = `EMR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const submittedAt = new Date(now).toISOString();

    this.nonPublicReportLog.push({
      reportId,
      submittedAt,
      category: resolved.category,
      situation: resolved.situation,
      stationId: stationInfo?.stationId ?? null,
      immediateAssistanceRequired: input.immediateAssistanceRequired,
    });
    if (this.nonPublicReportLog.length > MAX_RECORDS_IN_MEMORY) {
      this.nonPublicReportLog.shift();
    }

    return {
      accepted: true,
      reportId,
      submittedAt,
      category: resolved.category,
      situation: resolved.situation,
      stationName: stationInfo?.stationName ?? null,
      immediateAssistanceRequired: input.immediateAssistanceRequired,
      dispatchedToStaff: false,
      notice: EMERGENCY_REPORT_DISCLAIMER[input.language],
      guidance: this.getGuidance(resolved.situation),
      contacts: this.contacts,
    };
  }
}
