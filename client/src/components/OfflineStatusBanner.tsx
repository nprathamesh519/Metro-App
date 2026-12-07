import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  RefreshCw,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useStations } from '@/hooks/useStations';

function formatShortTimestamp(iso: string | null): string {
  if (!iso) {
    return '—';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OfflineStatusBanner() {
  const {
    connectionState,
    syncState,
    swUpdateAvailable,
    applySwUpdate,
    refresh,
  } = useCapabilities();
  const {
    dataFreshness,
    lastUpdatedAt,
    storageQuotaWarning: stationsQuotaWarning,
    reload,
  } = useStations();
  const { storageQuotaWarning: prefsQuotaWarning, t } = usePreferences();

  const s = t.offlineCard.statusBanner;
  const quotaWarning = stationsQuotaWarning || prefsQuotaWarning;

  const shouldShow =
    connectionState !== 'online' ||
    dataFreshness === 'outdated' ||
    syncState === 'updated' ||
    syncState === 'error' ||
    swUpdateAvailable ||
    quotaWarning;

  if (!shouldShow) {
    return null;
  }

  const isOffline = connectionState === 'offline';
  const isWeak = connectionState === 'weak';
  const isReconnecting = connectionState === 'reconnecting';

  const containerStyle = isOffline
    ? 'border-[#EA4335]/35 bg-[#EA4335]/8 text-[#991B1B]'
    : isWeak || isReconnecting || dataFreshness === 'outdated' || syncState === 'error'
      ? 'border-[#FBBC05]/50 bg-[#FBBC05]/14 text-[#713F12]'
      : 'border-[#34A853]/35 bg-[#34A853]/10 text-[#166534]';

  const handleManualSync = () => {
    void refresh();
    void reload();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`border-b px-4 py-2.5 text-xs sm:px-6 ${containerStyle}`}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {isOffline ? (
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : isWeak || isReconnecting ? (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : syncState === 'updated' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Wifi className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}

          <span className="font-bold">
            {isOffline
              ? s.offline
              : isWeak
                ? s.weak
                : isReconnecting
                  ? s.reconnecting
                  : syncState === 'updated'
                    ? s.updatedToast
                    : syncState === 'error'
                      ? s.syncErrorToast
                      : s.online}
          </span>

          {dataFreshness === 'cached' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2 py-0.5 font-semibold text-slate-800">
              <Database className="h-3 w-3" aria-hidden="true" />
              {s.cachedDataBadge}
            </span>
          )}

          {dataFreshness === 'outdated' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 font-semibold text-[#991B1B]">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              {s.datasetOutdatedBadge}
            </span>
          )}

          {lastUpdatedAt && (
            <span className="opacity-85">
              {s.lastUpdatedPrefix}: {formatShortTimestamp(lastUpdatedAt)}
            </span>
          )}

          {quotaWarning && (
            <span className="rounded-full bg-white/85 px-2 py-0.5 font-semibold text-[#991B1B]">
              {s.quotaWarningToast}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOffline && (
            <Link
              to="/journey-planner"
              className="inline-flex min-h-[32px] items-center rounded-lg bg-white px-2.5 py-1 font-semibold text-slate-900 shadow-xs hover:bg-slate-50"
            >
              {t.offlineCard.viewSavedJourneyCta}
            </Link>
          )}

          {swUpdateAvailable && (
            <button
              type="button"
              onClick={applySwUpdate}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#7C3AED] px-2.5 py-1 font-semibold text-white hover:bg-[#6D28D9]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{s.swUpdateBtn}</span>
            </button>
          )}

          {(isOffline || isWeak || syncState === 'error' || dataFreshness === 'outdated') && (
            <button
              type="button"
              onClick={handleManualSync}
              disabled={syncState === 'syncing'}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-current/25 bg-white/85 px-2.5 py-1 font-semibold text-slate-900 hover:bg-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{syncState === 'syncing' ? s.syncingBtn : s.retrySyncBtn}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
