import React, { useCallback, useEffect, useState } from 'react';
import {
  Accessibility,
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Navigation,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import type {
  IndoorFacilitiesResponse,
  IndoorQrResolveResponse,
  IndoorRouteResult,
  StationIndoorMap,
} from '@shared/indoorTypes';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useStations } from '@/hooks/useStations';
import { IndoorMapCanvas } from '@/components/IndoorMapCanvas';
import { IndoorStepPlayer } from '@/components/IndoorStepPlayer';
import { OfflineAiNotice } from '@/components/OfflineAiNotice';
import { StationSearchSelect } from '@/components/StationSearchSelect';
import { StatusBadge } from '@/components/StatusBadge';

export function IndoorNavigationPage() {
  const [searchParams] = useSearchParams();
  const { preferences, journeyDraft, t } = usePreferences();
  const { isOnline } = useCapabilities();
  const { stations, loading: stationsLoading, error: stationsError } = useStations();

  const initialStationParam = searchParams.get('station') ?? '';
  const initialLocationParam = searchParams.get('location') ?? '';

  const [stationId, setStationId] = useState(
    initialStationParam || journeyDraft?.currentStationId || journeyDraft?.originId || '',
  );
  const [mapData, setMapData] = useState<StationIndoorMap | null>(null);
  const [facilitiesData, setFacilitiesData] = useState<IndoorFacilitiesResponse | null>(null);
  const [loadingStation, setLoadingStation] = useState(false);
  const [stationLoadError, setStationLoadError] = useState<string | null>(null);

  const [startLocationId, setStartLocationId] = useState('');
  const [destinationLocationId, setDestinationLocationId] = useState('');
  const [route, setRoute] = useState<IndoorRouteResult | null>(null);
  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [activeStepNodeId, setActiveStepNodeId] = useState<string | null>(null);

  const [qrInput, setQrInput] = useState(
    initialStationParam && initialLocationParam
      ? `metromitra:${initialStationParam}:${initialLocationParam}`
      : '',
  );
  const [qrMessage, setQrMessage] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);

  const loadStationDetails = useCallback(async (targetId: string) => {
    if (!targetId) {
      setMapData(null);
      setFacilitiesData(null);
      return;
    }
    setLoadingStation(true);
    setStationLoadError(null);
    setRoute(null);
    setRouteError(null);
    setActiveStepNodeId(null);

    try {
      const [mapRes, facRes] = await Promise.all([
        fetch(`/api/indoor/stations/${encodeURIComponent(targetId)}/map`),
        fetch(`/api/indoor/facilities/${encodeURIComponent(targetId)}`),
      ]);
      const mapJson = (await mapRes.json()) as {
        map?: StationIndoorMap;
        error?: { message?: string };
      };
      const facJson = (await facRes.json()) as IndoorFacilitiesResponse & {
        error?: { message?: string };
      };

      if (!mapRes.ok || !mapJson.map) {
        throw new Error(mapJson.error?.message || `Failed to load station map (${mapRes.status}).`);
      }
      if (!facRes.ok) {
        throw new Error(facJson.error?.message || `Failed to load facilities (${facRes.status}).`);
      }

      setMapData(mapJson.map);
      setFacilitiesData(facJson);
      setStartLocationId((prev) =>
        mapJson.map?.locations.some((l) => l.locationId === prev) ? prev : '',
      );
      setDestinationLocationId((prev) =>
        mapJson.map?.locations.some((l) => l.locationId === prev) ? prev : '',
      );
    } catch (err) {
      setStationLoadError(
        err instanceof Error ? err.message : t.indoorPage.loadErrorFallback,
      );
    } finally {
      setLoadingStation(false);
    }
  }, [t.indoorPage.loadErrorFallback]);

  useEffect(() => {
    if (stationId) {
      void loadStationDetails(stationId);
    }
  }, [loadStationDetails, stationId]);

  const handleResolveQr = useCallback(async (payloadText: string) => {
    if (!payloadText.trim()) {
      return;
    }
    setQrLoading(true);
    setQrError(null);
    setQrMessage(null);

    try {
      const res = await fetch('/api/indoor/qr/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrPayload: payloadText.trim() }),
      });
      const body = (await res.json()) as IndoorQrResolveResponse & {
        error?: { message?: string };
      };
      if (!res.ok) {
        throw new Error(body.error?.message || `QR validation failed (${res.status}).`);
      }
      setStationId(body.stationId);
      setStartLocationId(body.locationId);
      setQrMessage(
        `${t.indoorPage.qrResolvedPrefix}: ${body.stationName} — ${body.locationName}`,
      );
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Invalid QR code.');
    } finally {
      setQrLoading(false);
    }
  }, [t.indoorPage.qrResolvedPrefix]);

  // Handle incoming QR deep-link query params (?station=...&location=...)
  useEffect(() => {
    if (initialStationParam && initialLocationParam) {
      void handleResolveQr(`metromitra:${initialStationParam}:${initialLocationParam}`);
    }
  }, [handleResolveQr, initialLocationParam, initialStationParam]);

  const handleCalculateRoute = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!stationId || !startLocationId || !destinationLocationId) {
      return;
    }
    setRouting(true);
    setRouteError(null);
    setActiveStepNodeId(null);

    try {
      const res = await fetch('/api/indoor/route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stationId,
          startLocationId,
          destinationLocationId,
          language: preferences.language,
          preferences: {
            avoidStairs: preferences.avoidStairs,
            preferStepFree: preferences.preferStepFree,
            minimizeWalking: preferences.minimizeWalking,
          },
        }),
      });
      const body = (await res.json()) as {
        route?: IndoorRouteResult;
        error?: { message?: string };
      };
      if (!res.ok || !body.route) {
        throw new Error(body.error?.message || `Indoor routing failed (${res.status}).`);
      }
      setRoute(body.route);
      setActiveStepNodeId(body.route.steps[0]?.nodeId ?? null);
    } catch (err) {
      setRoute(null);
      setRouteError(err instanceof Error ? err.message : 'Unable to compute indoor route.');
    } finally {
      setRouting(false);
    }
  };

  const selectedStation = stations.find((s) => s.stationId === stationId);
  const startOptions = mapData?.locations.filter((l) => l.isStartSelectable) ?? [];
  const destOptions = mapData?.locations.filter((l) => l.isDestinationSelectable) ?? [];

  const handleCanvasSelectLocation = (locationId: string) => {
    if (!startLocationId) {
      setStartLocationId(locationId);
    } else {
      setDestinationLocationId(locationId);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-2xl border border-[#7C3AED]/25 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="ai">{t.indoorPage.badge}</StatusBadge>
          {selectedStation && (
            <>
              {selectedStation.lines.map((line) => (
                <span
                  key={line}
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${
                    line === 'purple' ? 'bg-[#7C3AED]' : 'bg-[#0284C7]'
                  }`}
                >
                  {line === 'purple' ? 'Purple Line' : 'Aqua Line'}
                </span>
              ))}
              <StatusBadge
                tone={selectedStation.operationalStatus === 'operational' ? 'ready' : 'warning'}
              >
                {selectedStation.operationalStatus === 'operational'
                  ? t.indoorPage.operationalBadge
                  : t.transit.nonOperationalBadge}
              </StatusBadge>
            </>
          )}
        </div>

        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
          {t.indoorPage.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.indoorPage.subtitle}</p>

        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#7C3AED]" aria-hidden="true" />
          <span>{t.indoorPage.honestyNotice}</span>
        </p>
      </section>

      <OfflineAiNotice />

      {stationsError && (
        <section
          role="alert"
          className="rounded-2xl border border-[#EA4335]/40 bg-[#EA4335]/10 p-4 text-sm text-[#991B1B]"
        >
          {stationsError}
        </section>
      )}

      {/* Station Selector & Accessibility Strip */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <StationSearchSelect
          id="indoor-station"
          label={t.indoorPage.selectStationLabel}
          stations={stations}
          value={stationId}
          onChange={setStationId}
          defaultSearchOpen
          disabled={stationsLoading || loadingStation}
          placeholder={t.indoorPage.selectStationPlaceholder}
        />

        {(preferences.avoidStairs ||
          preferences.preferStepFree ||
          preferences.minimizeWalking ||
          preferences.voiceAssistance) && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#0F766E]/25 bg-[#0F766E]/6 px-3.5 py-2.5 text-xs font-medium text-[#0F766E]">
            <Accessibility className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.indoorPage.preferencesActiveNote}:</span>
            {preferences.avoidStairs && <span>• {t.preferenceFlags.avoidStairs.label}</span>}
            {preferences.preferStepFree && <span>• {t.preferenceFlags.preferStepFree.label}</span>}
            {preferences.minimizeWalking && <span>• {t.preferenceFlags.minimizeWalking.label}</span>}
            {preferences.voiceAssistance && <span>• {t.preferenceFlags.voiceAssistance.label}</span>}
          </div>
        )}

        {selectedStation && selectedStation.operationalStatus !== 'operational' && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#EA4335]/40 bg-[#EA4335]/10 p-3.5 text-sm text-[#991B1B]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.indoorPage.nonOperationalWarning}</span>
          </div>
        )}

        {/* Start & Destination Controls (only active when verified map exists) */}
        {mapData && mapData.mapAvailability === 'available' && mapData.operationalStatus === 'operational' && (
          <form onSubmit={handleCalculateRoute} className="space-y-4 border-t border-slate-100 pt-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="indoor-start-loc"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t.indoorPage.startLocationLabel}
                </label>
                <select
                  id="indoor-start-loc"
                  value={startLocationId}
                  onChange={(e) => setStartLocationId(e.target.value)}
                  className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                >
                  <option value="">-- {t.indoorPage.startLocationLabel} --</option>
                  {startOptions.map((loc) => (
                    <option key={loc.locationId} value={loc.locationId}>
                      {loc.name} ({loc.floorId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="indoor-dest-loc"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {t.indoorPage.destLocationLabel}
                </label>
                <select
                  id="indoor-dest-loc"
                  value={destinationLocationId}
                  onChange={(e) => setDestinationLocationId(e.target.value)}
                  className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                >
                  <option value="">-- {t.indoorPage.destLocationLabel} --</option>
                  {destOptions.map((loc) => (
                    <option key={loc.locationId} value={loc.locationId}>
                      {loc.name} ({loc.floorId})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setStartLocationId(destinationLocationId);
                  setDestinationLocationId(startLocationId);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
                <span>{t.journeyPlannerPage.swapBtn}</span>
              </button>

              <button
                type="submit"
                disabled={!isOnline || !startLocationId || !destinationLocationId || routing}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-2 text-sm font-bold text-white hover:bg-[#6D28D9] disabled:opacity-50"
              >
                {routing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{t.indoorPage.calculateRouteBtn}</span>
              </button>
            </div>
          </form>
        )}

        {stationLoadError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#EA4335]/40 bg-[#EA4335]/10 p-3 text-sm text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{stationLoadError}</span>
          </div>
        )}

        {routeError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#EA4335]/40 bg-[#EA4335]/10 p-3 text-sm text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{routeError}</span>
          </div>
        )}
      </section>

      {/* Interactive Indoor Map OR Unavailable State */}
      {mapData && (
        <IndoorMapCanvas
          mapData={mapData}
          route={route}
          startLocationId={startLocationId}
          destinationLocationId={destinationLocationId}
          activeStepNodeId={activeStepNodeId}
          onSelectLocation={handleCanvasSelectLocation}
        />
      )}

      {/* Step-by-step Route Player */}
      {route && (
        <IndoorStepPlayer route={route} onActiveNodeChange={setActiveStepNodeId} />
      )}

      {/* Documented Station Facilities Card */}
      {facilitiesData && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              {t.indoorPage.facilitiesTitle} — {facilitiesData.stationName}
            </h2>
            <span className="text-xs text-slate-500">
              {t.transit.verifiedOnLabel}: {facilitiesData.verificationDate}
            </span>
          </div>

          <p className="mt-2 rounded-xl border border-[#FBBC05]/45 bg-[#FBBC05]/12 px-3.5 py-2 text-xs font-semibold text-[#713F12]">
            {t.indoorPage.liveLiftWarning}
          </p>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {facilitiesData.facilities.map((fac) => (
              <div
                key={fac.facilityId}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              >
                <span className="font-semibold text-slate-800">{fac.name}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    fac.documentedAvailable === true
                      ? 'bg-[#34A853]/15 text-[#166534]'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {fac.documentedAvailable === true && (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {fac.documentedAvailable === true
                      ? t.indoorPage.facilityDocumented
                      : t.indoorPage.facilityUnavailable}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* QR Start Location Readiness Section (Honest Architecture) */}
      <details className="group rounded-2xl border border-slate-200 bg-white shadow-xs">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50">
          <span className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
            <span>{t.indoorPage.qrSectionTitle}</span>
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="space-y-3 border-t border-slate-200 p-5 text-sm">
          <p className="text-xs leading-relaxed text-slate-600">{t.indoorPage.qrHonestyNotice}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="metromitra:district-court:entrance-gate-1"
              className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
            />
            <button
              type="button"
              disabled={!isOnline || !qrInput.trim() || qrLoading}
              onClick={() => void handleResolveQr(qrInput)}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#7C3AED] bg-[#7C3AED]/8 px-4 py-2 text-xs font-bold text-[#6D28D9] hover:bg-[#7C3AED]/15 disabled:opacity-50"
            >
              {qrLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{t.indoorPage.qrValidateBtn}</span>
            </button>
          </div>
          {qrMessage && (
            <p role="status" className="text-xs font-semibold text-[#166534]">
              {qrMessage}
            </p>
          )}
          {qrError && (
            <p role="alert" className="text-xs font-semibold text-[#991B1B]">
              {qrError}
            </p>
          )}
        </div>
      </details>
    </div>
  );
}
