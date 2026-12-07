import { useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  Bookmark,
  Check,
  Clock,
  Database,
  Download,
  Edit3,
  ExternalLink,
  Navigation,
  RefreshCw,
  Route as RouteIcon,
  ShieldAlert,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useStations } from '@/hooks/useStations';
import { calculateOfflineRoute } from '@/utils/offlineRouteEngine';
import type { SavedJourneyRecord } from '@/utils/offlineStorage';
import { RouteVisualization } from '@/components/RouteVisualization';

interface OfflineJourneyCardProps {
  onRetry?: () => void;
  showAvailabilityGuide?: boolean;
}

export function buildGoogleMapsStationUrl(
  originOrStationName: string,
  destinationName?: string,
): string {
  if (!destinationName) {
    const query = encodeURIComponent(`${originOrStationName} Metro Station, Pune`);
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }
  const origin = encodeURIComponent(`${originOrStationName} Metro Station, Pune`);
  const destination = encodeURIComponent(`${destinationName} Metro Station, Pune`);
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=transit`;
}

export function OfflineJourneyCard({
  onRetry,
  showAvailabilityGuide = true,
}: OfflineJourneyCardProps) {
  const {
    offlineJourney,
    savedJourneys,
    journeyDraft,
    saveNamedJourney,
    renameSavedJourney,
    deleteSavedJourney,
    updateSavedJourneyRoute,
    preferences,
    t,
  } = usePreferences();
  const {
    connectionState,
    loading: capLoading,
    swUpdateAvailable,
    applySwUpdate,
    refresh,
  } = useCapabilities();
  const { stations, lines, datasetMeta, dataFreshness, lastUpdatedAt, reload } = useStations();

  const [expandedTripId, setExpandedTripId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState('');
  const [recalcNoticeId, setRecalcNoticeId] = useState<string | null>(null);
  const [newTripLabel, setNewTripLabel] = useState('');

  const handleRetry = () => {
    void refresh();
    void reload();
    onRetry?.();
  };

  const handleSaveCurrentDraft = () => {
    const routeToSave = journeyDraft?.selectedRoute;
    if (!routeToSave || !routeToSave.reachable) {
      return;
    }
    saveNamedJourney(routeToSave, newTripLabel.trim() || undefined);
    setNewTripLabel('');
  };

  const handleStartRename = (item: SavedJourneyRecord) => {
    setEditingId(item.id);
    setEditingLabel(item.label);
  };

  const handleCommitRename = (id: string) => {
    if (editingLabel.trim()) {
      renameSavedJourney(id, editingLabel.trim());
    }
    setEditingId(null);
    setEditingLabel('');
  };

  const handleRecalculateOffline = (item: SavedJourneyRecord) => {
    if (stations.length === 0 || lines.length === 0) {
      return;
    }
    const freshRoute = calculateOfflineRoute({
      lines,
      stations,
      datasetMeta,
      originId: item.originId,
      destinationId: item.destinationId,
      preferences,
    });
    updateSavedJourneyRoute(item.id, freshRoute);
    setExpandedTripId(item.id);
    setRecalcNoticeId(item.id);
  };

  const formatSavedTime = (iso: string) => {
    const parsed = new Date(iso);
    return Number.isNaN(parsed.getTime())
      ? iso
      : parsed.toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
  };

  const activeDraftRoute = journeyDraft?.selectedRoute;
  const draftAlreadySaved = Boolean(
    activeDraftRoute &&
      savedJourneys.some(
        (item) =>
          item.originId === activeDraftRoute.origin.stationId &&
          item.destinationId === activeDraftRoute.destination.stationId,
      ),
  );

  const freshnessText = t.offlineCard.freshnessLabels[dataFreshness];
  const isOfflineMode = connectionState === 'offline';

  return (
    <section
      aria-label={t.offlineCard.title}
      className="space-y-4 rounded-2xl border-2 border-[#0F766E]/30 bg-white p-5 shadow-xs"
    >
      {/* Header + Offline Data Freshness */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBBC05]/25 px-2.5 py-1 text-xs font-bold text-[#713F12]">
              {isOfflineMode ? (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isOfflineMode ? t.offlineCard.staleNoticeBadge : t.offlineCard.offlineDataStatusLabel}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                dataFreshness === 'outdated' || dataFreshness === 'unavailable'
                  ? 'bg-[#EA4335]/12 text-[#991B1B]'
                  : 'bg-[#34A853]/12 text-[#166534]'
              }`}
            >
              {freshnessText}
            </span>
            {lastUpdatedAt && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {t.offlineCard.statusBanner.lastUpdatedPrefix}: {formatSavedTime(lastUpdatedAt)}
              </span>
            )}
          </div>
          <h3 className="mt-2 text-lg font-bold text-slate-900">{t.offlineCard.savedTripsTitle}</h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {swUpdateAvailable && (
            <button
              type="button"
              onClick={applySwUpdate}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#7C3AED] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#6D28D9]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.offlineCard.statusBanner.swUpdateBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleRetry}
            disabled={capLoading}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${capLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{t.offlineCard.retryConnectionBtn}</span>
          </button>
        </div>
      </div>

      {/* Quick Save Active Route to Offline Saved Trips */}
      {activeDraftRoute && activeDraftRoute.reachable && !draftAlreadySaved && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0F766E]/25 bg-[#0F766E]/5 p-3">
          <div className="min-w-0 text-xs">
            <span className="font-bold text-slate-900">
              {activeDraftRoute.origin.name} → {activeDraftRoute.destination.name}
            </span>
            <span className="ml-2 text-slate-600">
              ({activeDraftRoute.totalStops} {t.transit.stopsUnit})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newTripLabel}
              onChange={(e) => setNewTripLabel(e.target.value)}
              placeholder={t.offlineCard.tripNamePlaceholder}
              maxLength={60}
              className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900"
            />
            <button
              type="button"
              onClick={handleSaveCurrentDraft}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0D655E]"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.offlineCard.saveCurrentTripBtn}</span>
            </button>
          </div>
        </div>
      )}

      {/* Saved Trips List */}
      {savedJourneys.length > 0 ? (
        <ul className="space-y-3">
          {savedJourneys.map((item) => {
            const isExpanded = expandedTripId === item.id;
            const isEditing = editingId === item.id;
            return (
              <li
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    {isEditing ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="text"
                          value={editingLabel}
                          onChange={(e) => setEditingLabel(e.target.value)}
                          maxLength={60}
                          aria-label={t.offlineCard.tripNamePlaceholder}
                          className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => handleCommitRename(item.id)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0F766E] px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.offlineCard.saveNameBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.offlineCard.cancelBtn}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-base font-bold text-slate-900">{item.label}</p>
                        {item.route.limitations?.some((l) => l.toLowerCase().includes('offline')) && (
                          <span className="rounded-full bg-[#4285F4]/12 px-2 py-0.5 text-[11px] font-semibold text-[#1E40AF]">
                            {t.offlineCard.statusBanner.cachedDataBadge}
                          </span>
                        )}
                      </div>
                    )}

                    <p className="text-sm font-medium text-slate-700">
                      {item.route.origin.name} → {item.route.destination.name}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span>
                        {item.route.totalStops} {t.transit.stopsUnit}
                      </span>
                      {item.route.interchangeCount > 0 && (
                        <span>
                          • {t.transit.interchangeAt}:{' '}
                          {item.route.interchanges.map((s) => s.name).join(', ')}
                        </span>
                      )}
                      <span>
                        • {t.offlineCard.savedAtLabel}: {formatSavedTime(item.savedAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setExpandedTripId(isExpanded ? null : item.id)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0F766E] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0D655E]"
                    >
                      <RouteIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.offlineCard.openOfflineBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRecalculateOffline(item)}
                      disabled={stations.length === 0 || lines.length === 0}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.offlineCard.recalculateOfflineBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStartRename(item)}
                      aria-label={`${t.offlineCard.renameBtn} ${item.label}`}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.offlineCard.renameBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteSavedJourney(item.id)}
                      aria-label={`${t.offlineCard.deleteBtn} ${item.label}`}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#EA4335]/30 bg-white px-2.5 py-1 text-xs font-semibold text-[#991B1B] hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.offlineCard.deleteBtn}</span>
                    </button>
                  </div>
                </div>

                {recalcNoticeId === item.id && (
                  <p className="mt-2 rounded-lg bg-[#34A853]/12 px-2.5 py-1.5 text-xs font-medium text-[#166534]">
                    {t.offlineCard.recalculatedNotice}
                  </p>
                )}

                {isExpanded && (
                  <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                    <RouteVisualization route={item.route} />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <a
                        href={buildGoogleMapsStationUrl(item.route.origin.name, item.route.destination.name)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-100"
                      >
                        <Navigation className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                        <span>{t.lastMile.openGoogleMapsBtn}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : offlineJourney ? (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-base font-bold text-slate-900">
                {offlineJourney.route.origin.name} → {offlineJourney.route.destination.name}
              </h4>
              <p className="mt-0.5 text-xs text-slate-500">
                {t.offlineCard.savedAtLabel}: {formatSavedTime(offlineJourney.savedAt)}
              </p>
            </div>
            <Link
              to={`/journey-planner?from=${encodeURIComponent(offlineJourney.route.origin.stationId)}&to=${encodeURIComponent(offlineJourney.route.destination.stationId)}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white"
            >
              <span>{t.offlineCard.viewSavedJourneyCta}</span>
            </Link>
          </div>
          {offlineJourney.route.accessibilityAssessment.notes.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Accessibility className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                <span>{t.offlineCard.accessibilityLabel}</span>
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-700">
                {offlineJourney.route.accessibilityAssessment.notes.slice(0, 3).map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">{t.offlineCard.emptyTitle}</p>
          <p className="mt-1 text-xs text-slate-600">{t.offlineCard.emptyBody}</p>
        </div>
      )}

      {/* Honest Offline vs Online Capability Matrix */}
      {showAvailabilityGuide && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
            {t.offlineCard.availabilityTitle}
          </p>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#34A853]/25 bg-white p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#166534]">
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.offlineCard.freshnessLabels.cached}</span>
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                {t.offlineCard.worksOfflineList.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-[#FBBC05]/40 bg-white p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#854D0E]">
                <Wifi className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.status.online}</span>
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                {t.offlineCard.requiresInternetList.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {isOfflineMode && (
        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#854D0E]" aria-hidden="true" />
          <span>{t.offlineCard.aiOfflineDisabledNote}</span>
        </div>
      )}

      {dataFreshness === 'outdated' && (
        <div className="flex items-start gap-2 rounded-xl border border-[#EA4335]/30 bg-[#EA4335]/8 px-3 py-2 text-xs text-[#991B1B]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.offlineCard.statusBanner.datasetOutdatedBadge}</span>
        </div>
      )}
    </section>
  );
}
