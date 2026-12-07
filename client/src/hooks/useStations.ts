import { useCallback, useEffect, useState } from 'react';
import type { TransitLine, TransitStation } from '@shared/types';
import { useCapabilities } from '@/context/CapabilitiesContext';
import {
  computeDatasetVersion,
  readStationsCache,
  writeStationsCache,
  type CachedDatasetMeta,
} from '@/utils/offlineStorage';

interface StationsApiPayload {
  dataset: CachedDatasetMeta | null;
  lines: TransitLine[];
  count: number;
  stations: TransitStation[];
}

export type DatasetFreshnessStatus = 'fresh' | 'cached' | 'outdated' | 'unavailable';

export function useStations() {
  const { notifyDataSynced, notifySyncError } = useCapabilities();
  const initialCache = readStationsCache();

  const [stations, setStations] = useState<TransitStation[]>(initialCache.record?.stations ?? []);
  const [lines, setLines] = useState<TransitLine[]>(initialCache.record?.lines ?? []);
  const [datasetMeta, setDatasetMeta] = useState<CachedDatasetMeta | null>(
    initialCache.record?.dataset ?? null,
  );
  const [datasetVersion, setDatasetVersion] = useState<string>(
    initialCache.record?.datasetVersion ?? '',
  );
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(
    initialCache.record?.downloadedAt ?? null,
  );
  const [usingCachedData, setUsingCachedData] = useState<boolean>(Boolean(initialCache.record));
  const [dataFreshness, setDataFreshness] = useState<DatasetFreshnessStatus>(
    initialCache.record
      ? initialCache.outdatedSchemaDetected || initialCache.isStaleByAge
        ? 'outdated'
        : 'cached'
      : 'unavailable',
  );
  const [storageQuotaWarning, setStorageQuotaWarning] = useState(false);
  const [loading, setLoading] = useState(!initialCache.record);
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
      const incomingVersion = computeDatasetVersion(data.dataset, data.stations);
      const prevCache = readStationsCache();
      const changed = prevCache.record?.datasetVersion !== incomingVersion;

      setStations(data.stations);
      setLines(data.lines);
      setDatasetMeta(data.dataset);
      setDatasetVersion(incomingVersion);
      setUsingCachedData(false);
      setDataFreshness('fresh');

      const writeRes = writeStationsCache({
        dataset: data.dataset,
        lines: data.lines,
        stations: data.stations,
      });
      setLastUpdatedAt(writeRes.record.downloadedAt);
      setStorageQuotaWarning(writeRes.quotaError);
      notifyDataSynced(changed);
    } catch (err) {
      const fallback = readStationsCache();
      if (fallback.record) {
        setStations(fallback.record.stations);
        setLines(fallback.record.lines);
        setDatasetMeta(fallback.record.dataset);
        setDatasetVersion(fallback.record.datasetVersion);
        setLastUpdatedAt(fallback.record.downloadedAt);
        setUsingCachedData(true);
        setDataFreshness(
          fallback.outdatedSchemaDetected || fallback.isStaleByAge ? 'outdated' : 'cached',
        );
        setError(null);
        notifySyncError();
      } else {
        setDataFreshness('unavailable');
        setError(
          err instanceof Error
            ? err.message
            : 'Offline and no cached Pune Metro station dataset is available yet.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, [notifyDataSynced, notifySyncError]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onSync = () => {
      void load();
    };
    window.addEventListener('metromitra:sync-stations', onSync);
    return () => window.removeEventListener('metromitra:sync-stations', onSync);
  }, [load]);

  return {
    stations,
    lines,
    datasetMeta,
    datasetVersion,
    lastUpdatedAt,
    usingCachedData,
    dataFreshness,
    storageQuotaWarning,
    loading,
    error,
    reload: load,
  };
}
