import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  Loader2,
  MapPin,
  Play,
  Route,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import type { DeterministicRouteResult, JourneyPlanResponse } from '@shared/types';
import { usePreferences } from '@/context/PreferencesContext';
import { useStations } from '@/hooks/useStations';
import { OfflineJourneyCard } from '@/components/OfflineJourneyCard';
import { RouteVisualization } from '@/components/RouteVisualization';
import { StationSearchSelect } from '@/components/StationSearchSelect';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { calculateOfflineRoute } from '@/utils/offlineRouteEngine';

export function JourneyPlannerPage() {
  const [searchParams] = useSearchParams();
  const {
    preferences,
    journeyDraft,
    saveSuccessfulJourneyPlan,
    saveNamedJourney,
    startJourney,
    updateCurrentStation,
    t,
  } = usePreferences();
  const { isOnline, apiReachable } = useCapabilities();
  const {
    stations,
    lines,
    datasetMeta,
    loading: stationsLoading,
    error: stationsError,
    reload: reloadStations,
  } = useStations();

  const paramFrom = searchParams.get('from') ?? '';
  const paramTo = searchParams.get('to') ?? '';

  const [originId, setOriginId] = useState(paramFrom || journeyDraft?.originId || '');
  const [destinationId, setDestinationId] = useState(paramTo || journeyDraft?.destinationId || '');
  const [route, setRoute] = useState<DeterministicRouteResult | null>(
    journeyDraft?.selectedRoute ?? null,
  );
  const [planning, setPlanning] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [startedBanner, setStartedBanner] = useState(false);
  const [savedNamedBanner, setSavedNamedBanner] = useState(false);
  const [offlineCalculated, setOfflineCalculated] = useState(false);

  const runOfflineFallback = useCallback(
    (fromId: string, toId: string): boolean => {
      if (stations.length === 0 || lines.length === 0) {
        return false;
      }
      const localRoute = calculateOfflineRoute({
        lines,
        stations,
        datasetMeta,
        originId: fromId,
        destinationId: toId,
        preferences: {
          avoidStairs: preferences.avoidStairs,
          preferStepFree: preferences.preferStepFree,
          minimizeWalking: preferences.minimizeWalking,
          wheelchairUser: Boolean(preferences.wheelchairUser),
          extraTransferTime: Boolean(preferences.extraTransferTime),
          staffAssistanceNeeded: Boolean(preferences.staffAssistanceNeeded),
        },
      });
      setRoute(localRoute);
      setOfflineCalculated(true);
      if (localRoute.reachable) {
        saveSuccessfulJourneyPlan(localRoute);
      }
      return true;
    },
    [
      datasetMeta,
      lines,
      preferences.avoidStairs,
      preferences.extraTransferTime,
      preferences.minimizeWalking,
      preferences.preferStepFree,
      preferences.staffAssistanceNeeded,
      preferences.wheelchairUser,
      saveSuccessfulJourneyPlan,
      stations,
    ],
  );

  const runPlan = useCallback(
    async (fromId: string, toId: string) => {
      if (!fromId || !toId) {
        return;
      }
      setPlanning(true);
      setPlanError(null);
      setStartedBanner(false);
      setSavedNamedBanner(false);
      setOfflineCalculated(false);

      if (!isOnline) {
        const solvedLocally = runOfflineFallback(fromId, toId);
        if (!solvedLocally) {
          setPlanError('Unable to calculate route offline because no cached station data was found.');
        }
        setPlanning(false);
        return;
      }

      try {
        const res = await fetch('/api/journey/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            originId: fromId,
            destinationId: toId,
            preferences: {
              avoidStairs: preferences.avoidStairs,
              preferStepFree: preferences.preferStepFree,
              minimizeWalking: preferences.minimizeWalking,
              wheelchairUser: Boolean(preferences.wheelchairUser),
              extraTransferTime: Boolean(preferences.extraTransferTime),
              staffAssistanceNeeded: Boolean(preferences.staffAssistanceNeeded),
            },
          }),
        });
        const body = (await res.json()) as JourneyPlanResponse & { error?: { message?: string } };
        if (!res.ok) {
          if (res.status >= 500 && runOfflineFallback(fromId, toId)) {
            return;
          }
          throw new Error(body.error?.message || `Route planning failed (${res.status})`);
        }
        setRoute(body.route);
        if (body.route.reachable) {
          saveSuccessfulJourneyPlan(body.route);
        }
      } catch (err) {
        if (!runOfflineFallback(fromId, toId)) {
          setPlanError(err instanceof Error ? err.message : 'Unable to calculate route.');
        }
      } finally {
        setPlanning(false);
      }
    },
    [
      isOnline,
      preferences.avoidStairs,
      preferences.extraTransferTime,
      preferences.minimizeWalking,
      preferences.preferStepFree,
      preferences.staffAssistanceNeeded,
      preferences.wheelchairUser,
      runOfflineFallback,
      saveSuccessfulJourneyPlan,
    ],
  );

  // Auto-calculate when coming from Home quick trip form with ?from=...&to=...
  useEffect(() => {
    if (paramFrom && paramTo) {
      setOriginId(paramFrom);
      setDestinationId(paramTo);
      void runPlan(paramFrom, paramTo);
    }
  }, [paramFrom, paramTo, runPlan]);

  const handleSwap = () => {
    setOriginId(destinationId);
    setDestinationId(originId);
    setStartedBanner(false);
  };

  const handleCalculate = (event: React.FormEvent) => {
    event.preventDefault();
    void runPlan(originId, destinationId);
  };

  const handleStartJourney = () => {
    if (!route || !route.reachable) {
      return;
    }
    startJourney(route);
    setStartedBanner(true);
  };

  const handleManualCurrentStationChange = (stationId: string) => {
    const station = stations.find((s) => s.stationId === stationId);
    if (station) {
      updateCurrentStation(station.stationId, station.name);
    } else {
      updateCurrentStation('', '');
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t.journeyPlannerPage.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.journeyPlannerPage.subtitle}</p>
      </section>

      {stationsError && (
        <section
          role="alert"
          className="rounded-2xl border border-[#EA4335]/40 bg-[#EA4335]/10 p-4 text-sm text-[#991B1B]"
        >
          {stationsError}
        </section>
      )}

      {/* Clean Station Selectors */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <form onSubmit={handleCalculate} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <StationSearchSelect
              id="planner-origin"
              label={t.journeyPlannerPage.originLabel}
              stations={stations}
              value={originId}
              onChange={setOriginId}
              disabled={stationsLoading || planning}
            />
            <StationSearchSelect
              id="planner-destination"
              label={t.journeyPlannerPage.destinationLabel}
              stations={stations}
              value={destinationId}
              onChange={setDestinationId}
              disabled={stationsLoading || planning}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSwap}
              disabled={stationsLoading || planning}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
              <span>{t.journeyPlannerPage.swapBtn}</span>
            </button>

            <button
              type="submit"
              disabled={!originId || !destinationId || (stationsLoading && stations.length === 0) || planning}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] disabled:opacity-50"
            >
              {planning ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Route className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {planning
                  ? t.journeyPlannerPage.calculatingBtn
                  : t.journeyPlannerPage.calculateBtn}
              </span>
            </button>

            {route && route.reachable && (
              <>
                <button
                  type="button"
                  onClick={handleStartJourney}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4285F4] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-600"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{t.journeyPlannerPage.startJourneyBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    saveNamedJourney(route);
                    setSavedNamedBanner(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0F766E]/35 bg-[#0F766E]/8 px-4 py-2 text-sm font-semibold text-[#0F766E] hover:bg-[#0F766E]/15"
                >
                  <span>{t.journeyPlannerPage.saveNamedTripBtn}</span>
                </button>
              </>
            )}
          </div>
        </form>

        {offlineCalculated && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#FBBC05]/50 bg-[#FBBC05]/14 px-3.5 py-2.5 text-xs font-medium text-[#713F12]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.journeyPlannerPage.offlineCalculatedNotice}</span>
          </div>
        )}

        {savedNamedBanner && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 rounded-xl border border-[#34A853]/35 bg-[#34A853]/10 px-3.5 py-2.5 text-sm font-medium text-[#166534]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.journeyPlannerPage.savedNamedTripBanner}</span>
          </div>
        )}

        {startedBanner && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-[#34A853]/35 bg-[#34A853]/10 px-3.5 py-2.5 text-sm font-medium text-[#166534]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.journeyPlannerPage.journeyStartedBanner}</span>
          </div>
        )}

        {planError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#EA4335]/40 bg-[#EA4335]/10 px-3.5 py-2.5 text-sm text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{planError}</span>
          </div>
        )}
      </section>

      {(!isOnline || !apiReachable) && (
        <OfflineJourneyCard onRetry={() => void reloadStations()} />
      )}

      {route && <RouteVisualization route={route} />}

      {/* Manual Current Station Update */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">
              {t.journeyPlannerPage.currentStationSectionTitle}
            </h2>
          </div>
          <Link
            to="/journey-recovery"
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline"
          >
            <span>{t.journeyPlannerPage.recoveryLinkCta}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <p className="mt-1 text-xs text-slate-500">{t.journeyPlannerPage.manualLocationNotice}</p>

        <div className="mt-3 max-w-md">
          <label
            htmlFor="manual-current-station"
            className="sr-only"
          >
            {t.journeyPlannerPage.currentStationLabel}
          </label>
          <select
            id="manual-current-station"
            value={journeyDraft?.currentStationId ?? ''}
            onChange={(e) => handleManualCurrentStationChange(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="">-- {t.journeyPlannerPage.currentStationLabel} --</option>
            {stations
              .filter((s) => s.operationalStatus === 'operational')
              .map((s) => (
                <option key={s.stationId} value={s.stationId}>
                  {s.name}
                </option>
              ))}
          </select>
        </div>
      </section>
    </div>
  );
}
