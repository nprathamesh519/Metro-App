import fs from 'node:fs';
import path from 'node:path';
import type { TransitLine, TransitLineId, TransitStation } from '../../../shared/types.js';

export interface PuneMetroDataset {
  schemaVersion: string;
  datasetId: string;
  networkId: string;
  networkName: string;
  operator: string;
  sourceUrl: string;
  verificationDate: string;
  limitations: {
    timetablesIncluded: boolean;
    faresIncluded: boolean;
    walkingDistancesIncluded: boolean;
    liveFacilityStatusIncluded: boolean;
    note: string;
  };
  lines: TransitLine[];
  stations: TransitStation[];
}

export interface StationNeighborInfo {
  stationId: string;
  name: string;
  lineId: TransitLineId;
  lineName: string;
  operationalStatus: TransitStation['operationalStatus'];
}

export class TransitRepository {
  private readonly dataset: PuneMetroDataset | null;
  private readonly stationsById = new Map<string, TransitStation>();
  private readonly linesById = new Map<TransitLineId, TransitLine>();

  constructor(rootDir: string = process.cwd()) {
    const filePath = path.join(rootDir, 'data', 'pune-metro.json');
    if (!fs.existsSync(filePath)) {
      this.dataset = null;
      return;
    }

    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as PuneMetroDataset;
    this.dataset = parsed;

    for (const line of parsed.lines) {
      this.linesById.set(line.lineId, line);
    }
    for (const station of parsed.stations) {
      this.stationsById.set(station.stationId, station);
    }
  }

  public isLoaded(): boolean {
    return this.dataset !== null && this.stationsById.size > 0;
  }

  public getDatasetMetadata(): Omit<PuneMetroDataset, 'lines' | 'stations'> | null {
    if (!this.dataset) {
      return null;
    }
    const { lines: _lines, stations: _stations, ...meta } = this.dataset;
    return meta;
  }

  public getLines(): TransitLine[] {
    return this.dataset?.lines ?? [];
  }

  public getLineById(lineId: TransitLineId): TransitLine | undefined {
    return this.linesById.get(lineId);
  }

  public listStations(filters?: {
    q?: string;
    line?: TransitLineId;
    includeNonOperational?: boolean;
  }): TransitStation[] {
    const all = this.dataset?.stations ?? [];
    const query = filters?.q?.trim().toLowerCase() ?? '';
    const includeNonOp = filters?.includeNonOperational ?? true;

    return all.filter((station) => {
      if (!includeNonOp && station.operationalStatus !== 'operational') {
        return false;
      }
      if (filters?.line && !station.lines.includes(filters.line)) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        station.stationId.toLowerCase().includes(query) ||
        station.name.toLowerCase().includes(query) ||
        station.aliases.some((alias) => alias.toLowerCase().includes(query))
      );
    });
  }

  public getStationById(stationId: string): TransitStation | undefined {
    return this.stationsById.get(stationId.trim().toLowerCase());
  }

  /**
   * Resolves either an exact stationId or an exact station name/alias (case-insensitive).
   * Returns undefined if not found (never guesses fuzzy matches silently).
   */
  public resolveStation(idOrName: string): TransitStation | undefined {
    const normalized = idOrName.trim().toLowerCase();
    if (!normalized) {
      return undefined;
    }

    const direct = this.stationsById.get(normalized);
    if (direct) {
      return direct;
    }

    for (const station of this.stationsById.values()) {
      if (station.name.toLowerCase() === normalized) {
        return station;
      }
      if (station.aliases.some((alias) => alias.toLowerCase() === normalized)) {
        return station;
      }
    }

    return undefined;
  }

  public getOperationalStationCount(): number {
    return (this.dataset?.stations ?? []).filter((s) => s.operationalStatus === 'operational')
      .length;
  }

  public getTotalStationCount(): number {
    return this.dataset?.stations.length ?? 0;
  }

  public getOperationalNeighbors(stationId: string): StationNeighborInfo[] {
    const station = this.getStationById(stationId);
    if (!station || station.operationalStatus !== 'operational') {
      return [];
    }

    const neighbors: StationNeighborInfo[] = [];

    for (const lineId of station.lines) {
      const line = this.linesById.get(lineId);
      if (!line) {
        continue;
      }
      const opSequence = line.stationOrder.filter(
        (id) => this.stationsById.get(id)?.operationalStatus === 'operational',
      );
      const idx = opSequence.indexOf(station.stationId);
      if (idx === -1) {
        continue;
      }
      for (const adjIdx of [idx - 1, idx + 1]) {
        if (adjIdx >= 0 && adjIdx < opSequence.length) {
          const adjStation = this.stationsById.get(opSequence[adjIdx]);
          if (adjStation) {
            neighbors.push({
              stationId: adjStation.stationId,
              name: adjStation.name,
              lineId: line.lineId,
              lineName: line.name,
              operationalStatus: adjStation.operationalStatus,
            });
          }
        }
      }
    }

    return neighbors;
  }

  public getVerifiedSourceRefs(): Set<string> {
    const refs = new Set<string>();
    if (!this.dataset) {
      return refs;
    }
    refs.add(this.dataset.datasetId);
    for (const station of this.dataset.stations) {
      refs.add(`pune-metro:station:${station.stationId}`);
    }
    for (const line of this.dataset.lines) {
      refs.add(`pune-metro:line:${line.lineId}`);
    }
    return refs;
  }
}
