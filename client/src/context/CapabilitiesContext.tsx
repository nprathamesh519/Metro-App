import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CapabilitiesResponse, HealthResponse } from '@shared/types';

interface CapabilitiesContextValue {
  isOnline: boolean;
  loading: boolean;
  apiReachable: boolean;
  health: HealthResponse | null;
  capabilities: CapabilitiesResponse | null;
  refresh: () => Promise<void>;
}

const CapabilitiesContext = createContext<CapabilitiesContextValue | null>(null);

export function CapabilitiesProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [loading, setLoading] = useState(true);
  const [apiReachable, setApiReachable] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [capabilities, setCapabilities] = useState<CapabilitiesResponse | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [healthRes, capRes] = await Promise.all([
        fetch('/api/health', { headers: { Accept: 'application/json' } }),
        fetch('/api/capabilities', { headers: { Accept: 'application/json' } }),
      ]);

      if (healthRes.ok && capRes.ok) {
        const healthJson = (await healthRes.json()) as HealthResponse;
        const capJson = (await capRes.json()) as CapabilitiesResponse;
        setHealth(healthJson);
        setCapabilities(capJson);
        setApiReachable(true);
      } else {
        setApiReachable(false);
      }
    } catch {
      setApiReachable(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void refresh();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refresh]);

  const value = useMemo<CapabilitiesContextValue>(
    () => ({
      isOnline,
      loading,
      apiReachable,
      health,
      capabilities,
      refresh,
    }),
    [apiReachable, capabilities, health, isOnline, loading, refresh],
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
