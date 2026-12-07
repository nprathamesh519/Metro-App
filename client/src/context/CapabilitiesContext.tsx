import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { CapabilitiesResponse, HealthResponse } from '@shared/types';

export type ConnectionState = 'online' | 'weak' | 'offline' | 'reconnecting';
export type SyncState = 'idle' | 'syncing' | 'updated' | 'error';

interface CapabilitiesContextValue {
  isOnline: boolean;
  connectionState: ConnectionState;
  loading: boolean;
  apiReachable: boolean;
  health: HealthResponse | null;
  capabilities: CapabilitiesResponse | null;
  syncState: SyncState;
  lastSyncedAt: string | null;
  swUpdateAvailable: boolean;
  applySwUpdate: () => void;
  notifyDataSynced: (updated: boolean) => void;
  notifySyncError: () => void;
  refresh: () => Promise<void>;
}

const CapabilitiesContext = createContext<CapabilitiesContextValue | null>(null);

function isNavigatorWeakConnection(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as unknown as { connection?: { effectiveType?: string } }).connection;
  return conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g';
}

export function CapabilitiesProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [loading, setLoading] = useState(true);
  const [apiReachable, setApiReachable] = useState(false);
  const [weakConnection, setWeakConnection] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [capabilities, setCapabilities] = useState<CapabilitiesResponse | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [waitingRegistration, setWaitingRegistration] = useState<ServiceWorkerRegistration | null>(
    null,
  );
  const wasOfflineRef = useRef<boolean>(typeof navigator !== 'undefined' ? !navigator.onLine : false);

  const refresh = useCallback(async () => {
    const navOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    setIsOnline(navOnline);
    if (!navOnline) {
      setApiReachable(false);
      setWeakConnection(false);
      setReconnecting(false);
      setLoading(false);
      wasOfflineRef.current = true;
      return;
    }

    setLoading(true);
    const started = performance.now();
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      const [healthRes, capRes] = await Promise.all([
        fetch('/api/health', { headers: { Accept: 'application/json' }, signal: controller.signal }),
        fetch('/api/capabilities', {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        }),
      ]).finally(() => window.clearTimeout(timeout));

      const elapsedMs = performance.now() - started;

      if (healthRes.ok && capRes.ok) {
        const healthJson = (await healthRes.json()) as HealthResponse;
        const capJson = (await capRes.json()) as CapabilitiesResponse;
        setHealth(healthJson);
        setCapabilities(capJson);
        setApiReachable(true);
        setWeakConnection(elapsedMs > 1800 || isNavigatorWeakConnection());
        setLastSyncedAt(new Date().toISOString());

        if (wasOfflineRef.current) {
          wasOfflineRef.current = false;
          setSyncState('syncing');
          window.dispatchEvent(new CustomEvent('metromitra:sync-stations'));
        }
      } else {
        setApiReachable(false);
      }
    } catch {
      setApiReachable(false);
      wasOfflineRef.current = true;
    } finally {
      setLoading(false);
      setReconnecting(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setReconnecting(true);
      void refresh();
    };
    const handleOffline = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
      setApiReachable(false);
      setReconnecting(false);
    };
    const handleSwUpdate = (e: Event) => {
      const custom = e as CustomEvent<ServiceWorkerRegistration>;
      if (custom.detail) {
        setWaitingRegistration(custom.detail);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('metromitra:sw-update', handleSwUpdate);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('metromitra:sw-update', handleSwUpdate);
    };
  }, [refresh]);

  const applySwUpdate = useCallback(() => {
    if (waitingRegistration?.waiting) {
      waitingRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  }, [waitingRegistration]);

  const notifyDataSynced = useCallback((updated: boolean) => {
    setSyncState(updated ? 'updated' : 'idle');
    setLastSyncedAt(new Date().toISOString());
  }, []);

  const notifySyncError = useCallback(() => {
    setSyncState('error');
  }, []);

  const connectionState: ConnectionState = useMemo(() => {
    if (!isOnline || !apiReachable) return reconnecting ? 'reconnecting' : 'offline';
    if (reconnecting) return 'reconnecting';
    if (weakConnection) return 'weak';
    return 'online';
  }, [apiReachable, isOnline, reconnecting, weakConnection]);

  const value = useMemo<CapabilitiesContextValue>(
    () => ({
      isOnline,
      connectionState,
      loading,
      apiReachable,
      health,
      capabilities,
      syncState,
      lastSyncedAt,
      swUpdateAvailable: Boolean(waitingRegistration),
      applySwUpdate,
      notifyDataSynced,
      notifySyncError,
      refresh,
    }),
    [
      apiReachable,
      applySwUpdate,
      capabilities,
      connectionState,
      health,
      isOnline,
      lastSyncedAt,
      loading,
      notifyDataSynced,
      notifySyncError,
      refresh,
      syncState,
      waitingRegistration,
    ],
  );

  return <CapabilitiesContext.Provider value={value}>{children}</CapabilitiesContext.Provider>;
}

export function useCapabilities(): CapabilitiesContextValue {
  const ctx = useContext(CapabilitiesContext);
  if (!ctx) {
    throw new Error('useCapabilities must be used within CapabilitiesProvider');
  }
  return ctx;
}
