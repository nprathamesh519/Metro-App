import fs from 'node:fs';
import path from 'node:path';
import type {
  IndoorFacilitiesResponse,
  IndoorQrResolveResponse,
  IndoorStationSummary,
  StationIndoorMap,
} from '../../../shared/indoorTypes.js';
import { AppError } from '../middleware/errorHandler.js';
import type { TransitRepository } from './transitRepository.js';

interface IndoorMapsDatasetFile {
  schemaVersion: string;
  datasetId: string;
  policy: string;
  stations: StationIndoorMap[];
}

export class IndoorMapRepository {
  private readonly mapsByStationId = new Map<string, StationIndoorMap>();
  private readonly orderedStationIds: string[] = [];
  private readonly transitRepo: TransitRepository;

  constructor(
    transitRepo: TransitRepository,
    rootDir: string = process.cwd(),
    mapsOverride?: StationIndoorMap[],
  ) {
    this.transitRepo = transitRepo;

    if (mapsOverride && mapsOverride.length > 0) {
      for (const mapEntry of mapsOverride) {
        this.mapsByStationId.set(mapEntry.stationId, mapEntry);
        this.orderedStationIds.push(mapEntry.stationId);
      }
      return;
    }

    const filePath = path.join(rootDir, 'data', 'indoor-maps.json');
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw) as IndoorMapsDatasetFile;
      for (const mapEntry of parsed.stations) {
        this.mapsByStationId.set(mapEntry.stationId, mapEntry);
        this.orderedStationIds.push(mapEntry.stationId);
      }
    }
  }

  public listIndoorStations(): IndoorStationSummary[] {
    const stations = this.transitRepo.listStations({ includeNonOperational: true });
    return stations.map((st) => {
      const mapData = this.mapsByStationId.get(st.stationId);
      return {
        stationId: st.stationId,
        name: st.name,
        lines: st.lines,
        isInterchange: st.isInterchange,
        operationalStatus: st.operationalStatus,
        statusNote: st.statusNote,
        mapAvailability: mapData?.mapAvailability ?? 'unavailable',
        unavailableReason:
          mapData?.unavailableReason ??
          `Verified indoor layout for ${st.name} is not yet available.`,
        locationCount: mapData?.locations.length ?? 0,
        facilityCount: mapData?.facilities.length ?? 0,
        documentedAccessibility: st.documentedAccessibility,
        sourceReference: mapData?.sourceReference ?? `pune-metro:station:${st.stationId}`,
        sourceUrl: st.sourceUrl,
        verificationDate: st.verificationDate,
      };
    });
  }

  public getStationMap(rawStationId: string): StationIndoorMap {
    const resolved = this.transitRepo.resolveStation(rawStationId);
    const lookupId = resolved?.stationId ?? rawStationId.trim().toLowerCase();
    const mapData = this.mapsByStationId.get(lookupId);

    if (!mapData) {
      if (!resolved) {
        throw new AppError(
          `Station "${rawStationId}" was not found in the verified Pune Metro dataset.`,
          404,
          'STATION_NOT_FOUND',
        );
      }

      const isOp = resolved.operationalStatus === 'operational';
      return {
        stationId: resolved.stationId,
        stationName: resolved.name,
        lines: resolved.lines,
        operationalStatus: resolved.operationalStatus,
        mapAvailability: 'unavailable',
        unavailableReason: `Verified indoor floor layout for ${resolved.name} is unavailable.`,
        floors: [],
        locations: [],
        facilities: [],
        navigationNodes: [],
        navigationEdges: [],
        qrStartPoints: [],
        accessibilityProperties: {
          liftsDocumented: resolved.documentedAccessibility.liftsDocumented,
          rampsDocumented: resolved.documentedAccessibility.rampsDocumented,
          tactilePathwaysDocumented: resolved.documentedAccessibility.tactilePathwaysDocumented,
          accessibleRestroomsDocumented:
            resolved.documentedAccessibility.accessibleRestroomsDocumented,
          audioAnnouncementsDocumented:
            resolved.documentedAccessibility.audioAnnouncementsDocumented,
          liveLiftStatus: isOp
            ? 'unknown_requires_confirmation'
            : 'unavailable_station_not_operational',
          note: resolved.documentedAccessibility.note,
        },
        sourceReference: `pune-metro:station:${resolved.stationId}`,
        sourceUrl: resolved.sourceUrl,
        verificationDate: resolved.verificationDate,
      };
    }

    return mapData;
  }

  public getStationFacilities(rawStationId: string): IndoorFacilitiesResponse {
    const mapData = this.getStationMap(rawStationId);
    return {
      stationId: mapData.stationId,
      stationName: mapData.stationName,
      operationalStatus: mapData.operationalStatus,
      mapAvailability: mapData.mapAvailability,
      facilities: mapData.facilities,
      accessibilityProperties: mapData.accessibilityProperties,
      liveConfirmationRequired: true,
      sourceReference: mapData.sourceReference,
      sourceUrl: mapData.sourceUrl,
      verificationDate: mapData.verificationDate,
    };
  }

  public resolveQrStart(rawPayload: string): IndoorQrResolveResponse {
    const trimmed = rawPayload.trim();
    let stationId = '';
    let locationId = '';

    // Support:
    // 1) JSON payload: {"stationId":"...","locationId":"..."}
    // 2) URL / Deep-link: https://.../indoor-navigation?station=...&location=... or /indoor-navigation?station=...&location=...
    // 3) Exact verified qrStartPoints[].qrCode match or "metromitra:stationId:locationId"
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed) as { stationId?: unknown; locationId?: unknown };
        if (typeof parsed.stationId === 'string') {
          stationId = parsed.stationId.trim();
        }
        if (typeof parsed.locationId === 'string') {
          locationId = parsed.locationId.trim();
        }
      } catch {
        throw new AppError('Invalid QR JSON payload format.', 400, 'INVALID_QR_CODE');
      }
    } else if (trimmed.includes('station=') && trimmed.includes('location=')) {
      try {
        const parsedUrl = trimmed.startsWith('http')
          ? new URL(trimmed)
          : new URL(trimmed.startsWith('/') ? `https://local.invalid${trimmed}` : `https://local.invalid/?${trimmed}`);
        stationId = parsedUrl.searchParams.get('station')?.trim() ?? '';
        locationId = parsedUrl.searchParams.get('location')?.trim() ?? '';
      } catch {
        throw new AppError('Invalid QR URL payload format.', 400, 'INVALID_QR_CODE');
      }
    } else if (trimmed.startsWith('metromitra:')) {
      const parts = trimmed.split(':');
      if (parts.length === 3) {
        stationId = parts[1].trim();
        locationId = parts[2].trim();
      }
    } else {
      for (const mapData of this.mapsByStationId.values()) {
        const matchedQr = mapData.qrStartPoints.find((q) => q.qrCode === trimmed);
        if (matchedQr) {
          stationId = mapData.stationId;
          locationId = matchedQr.locationId;
          break;
        }
      }
    }

    if (!stationId || !locationId) {
      throw new AppError(
        'QR code does not contain a supported station and starting location identifier.',
        400,
        'INVALID_QR_CODE',
      );
    }

    const mapData = this.getStationMap(stationId);

    if (mapData.operationalStatus !== 'operational') {
      throw new AppError(
        `${mapData.stationName} is currently non-operational. Indoor navigation is unavailable.`,
        400,
        'STATION_NOT_OPERATIONAL',
      );
    }

    if (mapData.mapAvailability !== 'available') {
      throw new AppError(
        `QR location "${locationId}" cannot be resolved because verified indoor map data for ${mapData.stationName} is unavailable.`,
        409,
        'INDOOR_MAP_UNAVAILABLE',
      );
    }

    const location = mapData.locations.find(
      (loc) => loc.locationId === locationId || loc.nodeId === locationId,
    );
    if (!location) {
      throw new AppError(
        `Starting location "${locationId}" was not found in the verified map for ${mapData.stationName}.`,
        400,
        'INVALID_INDOOR_LOCATION',
      );
    }

    return {
      valid: true,
      stationId: mapData.stationId,
      stationName: mapData.stationName,
      locationId: location.locationId,
      locationName: location.name,
      floorId: location.floorId,
      mapAvailability: mapData.mapAvailability,
      sourceReference: mapData.sourceReference,
    };
  }
}
