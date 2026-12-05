import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  AlertCircle,
  CheckCircle2,
  Compass,
  Info,
  Loader2,
  MapPinOff,
  RotateCcw,
} from 'lucide-react';
import type { JourneyRecoveryResponse, RecoveryScenario } from '@shared/types';
import { usePreferences } from '@/context/PreferencesContext';
import { useStations } from '@/hooks/useStations';
import { AiGuidanceCards } from '@/components/AiGuidanceCards';
import { RouteVisualization } from '@/components/RouteVisualization';
import { StationSearchSelect } from '@/components/StationSearchSelect';

const RECOVERY_SCENARIOS: Array<{
  id: RecoveryScenario;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'missed_stop', icon: MapPinOff },
  { id: 'wrong_route', icon: Compass },
  { id: 'disruption', icon: Accessibility },
];

export function JourneyRecoveryPage() {
  const { journeyDraft, buildMobilityContext, startJourney, t } = usePreferences();
  const { stations, loading: stationsLoading } = useStations();

  const [scenario, setScenario] = useState<RecoveryScenario>('missed_stop');
  const [currentStationId, setCurrentStationId] = useState(journeyDraft?.currentStationId ?? '');
  const [destinationId, setDestinationId] = useState(journeyDraft?.destinationId ?? '');
  const [recovering, setRecovering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<JourneyRecoveryResponse | null>(null);
  const [appliedBanner, setAppliedBanner] = useState(false);

  useEffect(() => {
    if (journeyDraft?.currentStationId && !currentStationId) {
      setCurrentStationId(journeyDraft.currentStationId);
    }
    if (journeyDraft?.destinationId && !destinationId) {
      setDestinationId(journeyDraft.destinationId);
    }
  }, [currentStationId, destinationId, journeyDraft]);

  const handleRecover = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!currentStationId || !destinationId) {
      return;
    }

    setRecovering(true);
    setError(null);
    setAppliedBanner(false);

    const currentStation = stations.find((s) => s.stationId === currentStationId);
    const context = buildMobilityContext({
      journeyStage: 'disruption',
      currentStationId,
      currentStation: currentStation?.name,
    });

    try {
      const res = await fetch('/api/journey/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentStationId,
          destinationId,
          scenario,
          context,
        }),
      });
      const body = (await res.json()) as JourneyRecoveryResponse & {
        error?: { message?: string };
      };
      if (!res.ok) {
        throw new Error(body.error?.message || `Recovery request failed (${res.status})`);
      }
      setResult(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compute recovery plan.');
    } finally {
      setRecovering(false);
    }
  };

  const handleApplyRecovery = () => {
    if (!result || !result.route.reachable) {
      return;
    }
    startJourney(result.route);
    setAppliedBanner(true);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t.journeyRecoveryPage.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.journeyRecoveryPage.subtitle}</p>
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
          <span>{t.journeyRecoveryPage.noRealTimeTrainNote}</span>
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <form onSubmit={handleRecover} className="space-y-5">
          <div>
            <p className="text-sm font-bold text-slate-900">
              {t.journeyRecoveryPage.scenarioLabel}
            </p>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
              {RECOVERY_SCENARIOS.map(({ id, icon: Icon }) => {
                const selected = scenario === id;
                const copy = t.journeyRecoveryPage.scenarios[id];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setScenario(id)}
                    className={`flex min-h-[88px] flex-col items-start rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? 'border-[#0F766E] bg-[#0F766E]/8 ring-2 ring-[#0F766E]'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${selected ? 'text-[#0F766E]' : 'text-slate-600'}`}
                      aria-hidden="true"
                    />
                    <span className="mt-2 block text-sm font-bold text-slate-900">{copy.label}</span>
                    <span className="mt-0.5 block text-xs text-slate-600">{copy.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <StationSearchSelect
              id="recovery-current"
              label={t.journeyRecoveryPage.currentStationLabel}
              stations={stations}
              value={currentStationId}
              onChange={setCurrentStationId}
              disabled={stationsLoading || recovering}
            />
            <StationSearchSelect
              id="recovery-destination"
              label={t.journeyRecoveryPage.destinationLabel}
              stations={stations}
              value={destinationId}
              onChange={setDestinationId}
              disabled={stationsLoading || recovering}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={!currentStationId || !destinationId || stationsLoading || recovering}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] disabled:opacity-50"
            >
              {recovering ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {recovering
                  ? t.journeyRecoveryPage.calculatingBtn
                  : t.journeyRecoveryPage.calculateRecoveryBtn}
              </span>
            </button>

            {result && result.route.reachable && (
              <button
                type="button"
                onClick={handleApplyRecovery}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4285F4] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-600"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.journeyRecoveryPage.applyRecoveryBtn}</span>
              </button>
            )}
          </div>
        </form>

        {appliedBanner && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-[#34A853]/35 bg-[#34A853]/10 px-3.5 py-2.5 text-sm font-medium text-[#166534]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.journeyRecoveryPage.appliedBanner}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#EA4335]/40 bg-[#EA4335]/10 px-3.5 py-2.5 text-sm text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {result && (
        <div className="space-y-6">
          <RouteVisualization route={result.route} />

          {result.explanation ? (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-900">
                {t.journeyRecoveryPage.aiExplanationTitle}
              </h2>
              <AiGuidanceCards response={result.explanation} />
            </section>
          ) : (
            result.explanationUnavailableReason && (
              <section
                role="status"
                className="rounded-2xl border border-[#FBBC05]/45 bg-[#FBBC05]/10 p-4 text-sm text-[#713F12]"
              >
                {t.journeyRecoveryPage.aiUnavailablePrefix}: {result.explanationUnavailableReason}
              </section>
            )
          )}
        </div>
      )}
    </div>
  );
}
