import { useCallback, useEffect, useState } from 'react';
import type { TransitLine, TransitStation } from '@shared/types';

interface StationsDatasetMeta {
  networkName: string;
  sourceUrl: string;
  verificationDate: string;
  limitations: {
    note: string;
  };
}

interface StationsApiPayload {
  dataset: StationsDatasetMeta | null;
  lines: TransitLine[];
  count: number;
  stations: TransitStation[];
}

export function useStations() {
  const [stations, setStations] = useState<TransitStation[]>([]);
  const [lines, setLines] = useState<TransitLine[]>([]);
  const [datasetMeta, setDatasetMeta] = useState<StationsDatasetMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/stations', { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        throw new Error(`Failed to load verified stations (${res.status}).`);
      }
      const data = (await res.json()) as StationsApiPayload;
      setStations(data.stations);
      setLines(data.lines);
      setDatasetMeta(data.dataset);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load stations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { stations, lines, datasetMeta, loading, error, reload: load };
}
