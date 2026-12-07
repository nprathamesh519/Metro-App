import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRightLeft,
  Bot,
  CheckCircle2,
  ChevronDown,
  Compass,
  HelpCircle,
  Info,
  Loader2,
  MapPin,
  MapPinOff,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  TrainFront,
  Volume2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type {
  JourneyRecoveryResponse,
  RecoveryScenario,
  RecoveryStatusLabel,
  TransitLineId,
} from '@shared/types';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { useStations } from '@/hooks/useStations';
import { AiGuidanceCards } from '@/components/AiGuidanceCards';
import { OfflineAiNotice } from '@/components/OfflineAiNotice';
import { RouteVisualization } from '@/components/RouteVisualization';
import { StationSearchSelect } from '@/components/StationSearchSelect';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import {
  calculateOfflineRecoveryAssessment,
  calculateOfflineRoute,
} from '@/utils/offlineRouteEngine';

const RECOVERY_PROBLEMS: Array<{
  id: RecoveryScenario;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'missed_train', icon: TrainFront },
  { id: 'wrong_train', icon: AlertTriangle },
  { id: 'wrong_direction', icon: ArrowLeftRight },
  { id: 'missed_interchange', icon: ArrowRightLeft },
  { id: 'wrong_station', icon: MapPinOff },
  { id: 'destination_change', icon: MapPin },
  { id: 'platform_confusion', icon: Compass },
  { id: 'accessible_alternative', icon: Accessibility },
  { id: 'disruption', icon: AlertCircle },
  { id: 'other', icon: HelpCircle },
];

const OPTIONAL_DEST_SCENARIOS = new Set<RecoveryScenario>([
  'platform_confusion',
  'disruption',
  'other',
]);

const STATUS_BADGE_TONE: Record<RecoveryStatusLabel, BadgeTone> = {
  route_calculated: 'ready',
  passenger_information_needed: 'warning',
  information_unavailable: 'warning',
  staff_confirmation_recommended: 'warning',
};

export function JourneyRecoveryPage() {
  const { preferences, journeyDraft, buildMobilityContext, startJourney, t } = usePreferences();
  const { isOnline } = useCapabilities();
  const { stations, lines, datasetMeta, loading: stationsLoading } = useStations();
  const speech = useSpeechSynthesis(preferences.language, {
    ratePreference: preferences.speechRate ?? 'normal',
  });

  const [scenario, setScenario] = useState<RecoveryScenario>('missed_train');
  const [currentStationId, setCurrentStationId] = useState(
    journeyDraft?.currentStationId ?? journeyDraft?.originId ?? '',
  );
  const [destinationId, setDestinationId] = useState(journeyDraft?.destinationId ?? '');
  const [originalOriginId, setOriginalOriginId] = useState(journeyDraft?.originId ?? '');
  const [currentLineId, setCurrentLineId] = useState<'' | TransitLineId>('');
  const [travelDirection, setTravelDirection] = useState('');
  const [lastKnownStationId, setLastKnownStationId] = useState('');
  const [customNote, setCustomNote] = useState('');

  const [recovering, setRecovering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<JourneyRecoveryResponse | null>(null);
  const [appliedBanner, setAppliedBanner] = useState(false);
  const [offlineCalculated, setOfflineCalculated] = useState(false);

  useEffect(() => {
    if ((journeyDraft?.currentStationId || journeyDraft?.originId) && !currentStationId) {
      setCurrentStationId(journeyDraft.currentStationId || journeyDraft.originId || '');
    }
    if (journeyDraft?.destinationId && !destinationId) {
      setDestinationId(journeyDraft.destinationId);
    }
    if (journeyDraft?.originId && !originalOriginId) {
      setOriginalOriginId(journeyDraft.originId);
    }
  }, [currentStationId, destinationId, journeyDraft, originalOriginId]);

  const destinationOptional = OPTIONAL_DEST_SCENARIOS.has(scenario);

  const runRecovery = async (destOverride?: string) => {
    if (!currentStationId) {
      setError(t.journeyRecoveryPage.missingCurrentError);
      return;
    }
    const effectiveDest = destOverride ?? destinationId;
    if (!destinationOptional && !effectiveDest) {
      setError(t.journeyRecoveryPage.missingDestError);
      return;
    }

    setRecovering(true);
    setError(null);
    setAppliedBanner(false);
    setOfflineCalculated(false);

    const currentStation = stations.find((s) => s.stationId === currentStationId);
    const context = buildMobilityContext({
      journeyStage: 'disruption',
      currentStationId,
      currentStation: currentStation?.name,
    });

    const runOfflineFallback = (): boolean => {
      if (!currentStation || stations.length === 0 || lines.length === 0) {
        return false;
      }
      const localRoute = effectiveDest
        ? calculateOfflineRoute({
            lines,
            stations,
            datasetMeta,
            originId: currentStation.stationId,
            destinationId: effectiveDest,
            preferences: {
              avoidStairs: preferences.avoidStairs,
              preferStepFree: preferences.preferStepFree,
              minimizeWalking: preferences.minimizeWalking,
              wheelchairUser: Boolean(preferences.wheelchairUser),
              extraTransferTime: Boolean(preferences.extraTransferTime),
              staffAssistanceNeeded: Boolean(preferences.staffAssistanceNeeded),
            },
          })
        : null;
      const recovery = calculateOfflineRecoveryAssessment({
        scenario,
        route: localRoute,
        currentStation,
        language: preferences.language,
      });
      setResult({
        scenario,
        route: localRoute,
        recovery,
        stationInfo: currentStation,
        explanation: null,
        explanationUnavailableReason: t.journeyRecoveryPage.offlineCalculatedNotice,
      });
      setOfflineCalculated(true);
      return true;
    };

    if (!isOnline) {
      if (!runOfflineFallback()) {
        setError(t.journeyRecoveryPage.backendErrorFallback);
      }
      setRecovering(false);
      return;
    }

    try {
      const res = await fetch('/api/journey/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentStationId,
          ...(effectiveDest ? { destinationId: effectiveDest } : {}),
          ...(originalOriginId ? { originalOriginId } : {}),
          ...(journeyDraft?.destinationId ? { originalDestinationId: journeyDraft.destinationId } : {}),
          ...(currentLineId ? { currentLineId } : {}),
          ...(travelDirection.trim() ? { travelDirection: travelDirection.trim() } : {}),
          ...(lastKnownStationId ? { lastKnownStationId } : {}),
          ...(customNote.trim() ? { customNote: customNote.trim() } : {}),
          scenario,
          context,
        }),
      });
      const body = (await res.json()) as JourneyRecoveryResponse & {
        error?: { message?: string };
      };
      if (!res.ok) {
        if (res.status >= 500 && runOfflineFallback()) {
          return;
        }
        throw new Error(body.error?.message || `Recovery request failed (${res.status})`);
      }
      setResult(body);
    } catch (err) {
      if (!runOfflineFallback()) {
        setError(err instanceof Error ? err.message : t.journeyRecoveryPage.backendErrorFallback);
      }
    } finally {
      setRecovering(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void runRecovery();
  };

  const handleApplyRecovery = () => {
    if (!result?.route || !result.route.reachable) {
      return;
    }
    startJourney(result.route);
    setAppliedBanner(true);
  };

  const getSpokenRecoveryText = () => {
    if (!result?.recovery) {
      return '';
    }
    return [
      result.recovery.headline,
      ...result.recovery.recoverySteps,
      result.recovery.nextAction,
      ...result.recovery.staffConfirmationNotes,
    ]
      .filter(Boolean)
      .join('. ');
  };

  const statusBadgeText = result?.recovery
    ? t.journeyRecoveryPage.statusLabels[result.recovery.statusLabel]
    : '';

  return (
    <div className="space-y-5">
      {/* Header & Existing Context Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t.journeyRecoveryPage.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.journeyRecoveryPage.subtitle}</p>

        {journeyDraft && (journeyDraft.origin || journeyDraft.destination) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#7C3AED]/25 bg-[#7C3AED]/6 px-3.5 py-2 text-xs text-slate-800">
            <Compass className="h-4 w-4 shrink-0 text-[#7C3AED]" aria-hidden="true" />
            <span className="font-semibold text-[#7C3AED]">
              {t.journeyRecoveryPage.savedJourneyLabel}:
            </span>
            <span className="font-bold">
              {journeyDraft.origin || '—'} → {journeyDraft.destination || '—'}
            </span>
          </div>
        )}

        <p className="mt-3 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" aria-hidden="true" />
          <span>{t.journeyRecoveryPage.noRealTimeTrainNote}</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EA4335]/35 bg-[#EA4335]/8 px-3.5 py-2 text-xs">
          <span className="flex items-center gap-2 font-semibold text-[#991B1B]">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.emergencyPage.topBannerUrgent}</span>
          </span>
          <Link
            to="/emergency-assistance"
            className="inline-flex min-h-[34px] items-center rounded-lg bg-[#EA4335] px-3 py-1 font-bold text-white hover:bg-red-700"
          >
            {t.nav.emergencyAssistance}
          </Link>
        </div>
      </section>

      {!isOnline && <OfflineAiNotice />}

      {/* Form: Problem Selection + Station Details */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 1. 10 Clear Problem Cards */}
          <div>
            <p className="text-sm font-bold text-slate-900">
              {t.journeyRecoveryPage.scenarioLabel}
            </p>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              {RECOVERY_PROBLEMS.map(({ id, icon: Icon }) => {
                const selected = scenario === id;
                const copy = t.journeyRecoveryPage.scenarios[id];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setScenario(id);
                      if (id === 'destination_change') {
                        document.getElementById('recovery-destination')?.focus();
                      }
                    }}
                    className={`flex min-h-[68px] items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-[#7C3AED] bg-[#7C3AED]/8 ring-2 ring-[#7C3AED]'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        selected ? 'bg-[#7C3AED] text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-slate-900">{copy.label}</span>
                      <span className="mt-0.5 block text-xs text-slate-600">
                        {copy.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Station Selectors */}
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
              label={
                destinationOptional
                  ? t.journeyRecoveryPage.destinationOptionalLabel
                  : t.journeyRecoveryPage.destinationLabel
              }
              stations={stations}
              value={destinationId}
              onChange={setDestinationId}
              disabled={stationsLoading || recovering}
            />
          </div>

          {/* Optional Details Collapsible (Original origin, current line, direction, note) */}
          <details className="group rounded-xl border border-slate-200 bg-slate-50/70">
            <summary className="flex min-h-[42px] cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700">
              <span>{t.journeyRecoveryPage.optionalDetailsTitle}</span>
              <ChevronDown
                className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="grid gap-3 border-t border-slate-200 p-3.5 sm:grid-cols-2">
              <StationSearchSelect
                id="recovery-original-origin"
                label={t.journeyRecoveryPage.originalOriginLabel}
                stations={stations}
                value={originalOriginId}
                onChange={setOriginalOriginId}
                disabled={stationsLoading || recovering}
              />

              <StationSearchSelect
                id="recovery-last-known"
                label={t.journeyRecoveryPage.lastKnownStationLabel}
                stations={stations}
                value={lastKnownStationId}
                onChange={setLastKnownStationId}
                disabled={stationsLoading || recovering}
              />

              <div>
                <label
                  htmlFor="recovery-current-line"
                  className="block text-xs font-medium text-slate-700"
                >
                  {t.journeyRecoveryPage.currentLineLabel}
                </label>
                <select
                  id="recovery-current-line"
                  value={currentLineId}
                  onChange={(e) => setCurrentLineId(e.target.value as '' | TransitLineId)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="">{t.journeyRecoveryPage.unknownLineOption}</option>
                  <option value="purple">Purple Line (PCMC – Swargate)</option>
                  <option value="aqua">Aqua Line (Vanaz – Ramwadi)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="recovery-direction"
                  className="block text-xs font-medium text-slate-700"
                >
                  {t.journeyRecoveryPage.travelDirectionLabel}
                </label>
                <input
                  id="recovery-direction"
                  type="text"
                  value={travelDirection}
                  onChange={(e) => setTravelDirection(e.target.value)}
                  placeholder={t.journeyRecoveryPage.travelDirectionPlaceholder}
                  maxLength={120}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="recovery-note" className="block text-xs font-medium text-slate-700">
                  {t.journeyRecoveryPage.customNoteLabel}
                </label>
                <input
                  id="recovery-note"
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder={t.journeyRecoveryPage.customNotePlaceholder}
                  maxLength={300}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>
          </details>

          {/* Primary Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={!currentStationId || (!destinationOptional && !destinationId) || (stationsLoading && stations.length === 0) || recovering}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#6D28D9] disabled:opacity-50"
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

            {result?.route?.reachable && (
              <button
                type="button"
                onClick={handleApplyRecovery}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#4285F4] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-600"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.journeyRecoveryPage.applyRecoveryBtn}</span>
              </button>
            )}
          </div>
        </form>

        {offlineCalculated && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#FBBC05]/50 bg-[#FBBC05]/14 px-3.5 py-2.5 text-xs font-medium text-[#713F12]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.journeyRecoveryPage.offlineCalculatedNotice}</span>
          </div>
        )}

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
            className="mt-4 space-y-2 rounded-xl border border-[#EA4335]/40 bg-[#EA4335]/10 px-3.5 py-3 text-sm text-[#991B1B]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <Link
              to="/journey-planner"
              className="inline-block rounded-lg border border-red-200 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              {t.journeyRecoveryPage.openPlannerFallbackBtn}
            </Link>
          </div>
        )}
      </section>

      {/* Structured Recovery Output */}
      {result && result.recovery && (
        <div className="space-y-5">
          {/* Current Situation + Status + Recommended Steps + Quick Actions */}
          <section className="rounded-2xl border border-[#7C3AED]/25 bg-white p-5 shadow-xs sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={STATUS_BADGE_TONE[result.recovery.statusLabel]}>
                  {statusBadgeText}
                </StatusBadge>
                <span className="text-xs font-semibold text-slate-600">
                  {t.journeyRecoveryPage.scenarios[result.scenario].label}
                </span>
              </div>

              {/* Voice Read-Aloud & Repeat */}
              {speech.supported && speech.voiceAvailable ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {!speech.speaking ? (
                    <button
                      type="button"
                      onClick={() => speech.play(getSpokenRecoveryText())}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#7C3AED] bg-[#7C3AED]/8 px-3 py-1.5 text-xs font-semibold text-[#7C3AED] hover:bg-[#7C3AED]/15"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t.journeyRecoveryPage.readAloudBtn}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={speech.paused ? speech.resume : speech.pause}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        {speech.paused ? (
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {speech.paused ? t.quickToolbar.resumeBtn : t.quickToolbar.pauseBtn}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={speech.stop}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#EA4335] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Square className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.aiGuidance.stopVoice}</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => speech.repeat(getSpokenRecoveryText())}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.quickToolbar.repeatBtn}</span>
                  </button>
                </div>
              ) : (
                <span className="text-xs font-medium text-amber-800">
                  {t.aiGuidance.voiceUnavailable}
                </span>
              )}
            </div>

            {result.recovery.liveDisruptionNote && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[#FBBC05]/50 bg-[#FBBC05]/15 p-3.5 text-xs font-semibold text-[#713F12]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{result.recovery.liveDisruptionNote}</span>
              </div>
            )}

            {/* Current Situation Grid */}
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3 text-xs">
              <div>
                <p className="font-semibold text-slate-500">
                  {t.journeyRecoveryPage.situationCurrentLabel}
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {result.stationInfo?.name ?? currentStationId}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">
                  {t.journeyRecoveryPage.situationDestLabel}
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {result.route?.destination.name ??
                    stations.find((s) => s.stationId === destinationId)?.name ??
                    t.journeyRecoveryPage.notSetText}
                </p>
              </div>
              {result.recovery.comparison && (
                <div>
                  <p className="font-semibold text-slate-500">
                    {t.journeyRecoveryPage.comparisonLabel}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">
                    {result.recovery.comparison.newTotalStops} {t.transit.stopsUnit}
                    {typeof result.recovery.comparison.originalTotalStops === 'number'
                      ? ` (${t.journeyRecoveryPage.originalWasPrefix} ${result.recovery.comparison.originalTotalStops})`
                      : ''}
                  </p>
                </div>
              )}
            </div>

            {/* Recommended Next Action & Step-by-Step Recovery */}
            <div className="space-y-3">
              <p className="text-base font-bold text-slate-900">{result.recovery.headline}</p>
              <ol className="space-y-2 text-sm text-slate-800">
                {result.recovery.recoverySteps.map((step, idx) => (
                  <li key={`${idx}-${step.slice(0, 15)}`} className="flex items-start gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Verified Facts vs Staff Confirmation Notes */}
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs md:grid-cols-2">
              <div>
                <p className="font-bold text-emerald-900">
                  {t.journeyRecoveryPage.verifiedFactsTitle}
                </p>
                <ul className="mt-1 space-y-1 text-slate-700">
                  {result.recovery.verifiedFacts.map((f) => (
                    <li key={f}>• {f}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="flex items-center gap-1 font-bold text-amber-900">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.journeyRecoveryPage.staffNotesTitle}</span>
                </p>
                <ul className="mt-1 space-y-1 text-slate-700">
                  {result.recovery.staffConfirmationNotes.map((n) => (
                    <li key={n}>• {n}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Useful Recovery Quick Actions */}
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => document.getElementById('recovery-destination')?.focus()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <MapPin className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
                <span>{t.journeyRecoveryPage.changeDestBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => void runRecovery()}
                disabled={recovering}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
                <span>{t.journeyRecoveryPage.recalculateBtn}</span>
              </button>

              {journeyDraft?.originId && journeyDraft?.destinationId && (
                <Link
                  to={`/journey-planner?from=${encodeURIComponent(journeyDraft.originId)}&to=${encodeURIComponent(journeyDraft.destinationId)}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Compass className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
                  <span>{t.journeyRecoveryPage.returnOriginalBtn}</span>
                </Link>
              )}

              <Link
                to="/assistant"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#7C3AED]/30 bg-[#7C3AED]/8 px-3 py-1.5 text-xs font-semibold text-[#7C3AED] hover:bg-[#7C3AED]/15"
              >
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.journeyRecoveryPage.askAiBtn}</span>
              </Link>

              <Link
                to="/report-issue"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                <span>{t.journeyRecoveryPage.reportProblemBtn}</span>
              </Link>
            </div>
          </section>

          {result.route && <RouteVisualization route={result.route} />}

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
