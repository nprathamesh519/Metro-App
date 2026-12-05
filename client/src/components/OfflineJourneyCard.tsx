import { Clock, ExternalLink, MapPin, RefreshCw, Route, WifiOff } from 'lucide-react';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';

interface OfflineJourneyCardProps {
  onRetry?: () => void;
}

export function buildGoogleMapsStationUrl(stationName: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${stationName} Metro Station Pune`)}`;
}

export function OfflineJourneyCard({ onRetry }: OfflineJourneyCardProps) {
  const { offlineJourney, t } = usePreferences();
  const { isOnline, apiReachable, loading, refresh } = useCapabilities();

  const handleRetry = () => {
    void refresh();
    onRetry?.();
  };

  if (!offlineJourney) {
    if (isOnline && apiReachable) {
      return null;
    }
    return (
      <section
        role="status"
        className="rounded-2xl border border-slate-300 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-[#EA4335]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-900">{t.offlineCard.emptyTitle}</h2>
              <p className="mt-1 text-sm text-slate-600">{t.offlineCard.emptyBody}</p>
              <p className="mt-1 text-xs font-medium text-[#854D0E]">
                {t.offlineCard.aiOfflineDisabledNote}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            disabled={loading}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D655E] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{t.offlineCard.retryConnectionBtn}</span>
          </button>
        </div>
      </section>
    );
  }

  const { route, savedAt } = offlineJourney;
  const formattedTime = new Date(savedAt).toLocaleString();
  const isOfflineView = !isOnline || !apiReachable;

  return (
    <section
      aria-label={t.offlineCard.title}
      className={`rounded-2xl border-2 p-5 shadow-xs ${
        isOfflineView
          ? 'border-[#FBBC05] bg-[#FBBC05]/8'
          : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">
              <Route className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.offlineCard.title}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/70 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              {t.offlineCard.staleNoticeBadge}
            </span>
          </div>
          <h2 className="pt-1 text-lg font-bold text-slate-900">
            {route.origin.name} → {route.destination.name}
          </h2>
          <p className="flex items-center gap-1.5 text-xs text-slate-600">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {t.offlineCard.savedAtLabel}: {formattedTime}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleRetry}
          disabled={loading}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{t.offlineCard.retryConnectionBtn}</span>
        </button>
      </div>

      {isOfflineView && (
        <p className="mt-3 rounded-xl border border-[#EA4335]/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#991B1B]">
          {t.offlineCard.aiOfflineDisabledNote}
        </p>
      )}

      {route.segments.length > 0 && (
        <ol className="mt-3 space-y-2">
          {route.segments.map((seg, idx) => (
            <li
              key={`${seg.lineId}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.lineColorHex }}
                  aria-hidden="true"
                />
                <span className="font-semibold text-slate-900">
                  {seg.fromStationName} → {seg.toStationName}
                </span>
                <span className="text-xs text-slate-600">({seg.lineName})</span>
              </div>
              <span className="text-xs font-bold text-[#0F766E]">
                {seg.stopCount} {t.transit.stopsUnit}
              </span>
            </li>
          ))}
        </ol>
      )}

      {route.accessibilityAssessment.notes.length > 0 && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700">
          <p className="font-bold text-slate-900">{t.offlineCard.accessibilityLabel}</p>
          <ul className="mt-1 space-y-1">
            {route.accessibilityAssessment.notes.slice(0, 2).map((note) => (
              <li key={note}>• {note}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          {t.transit.dataSourceLabel}: {route.sourceRef} ({route.verificationDate})
        </span>
        <a
          href={buildGoogleMapsStationUrl(route.destination.name)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#4285F4]/40 bg-white px-3 py-1.5 font-semibold text-[#1E40AF] hover:bg-blue-50"
        >
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.lastMile.openGoogleMapsBtn}</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
