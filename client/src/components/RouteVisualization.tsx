import {
  Accessibility,
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  HelpCircle,
  Info,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  TrainFront,
  Volume2,
} from 'lucide-react';
import type { DeterministicRouteResult } from '@shared/types';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { buildGoogleMapsStationUrl } from '@/components/OfflineJourneyCard';
import { StatusBadge } from '@/components/StatusBadge';

interface RouteVisualizationProps {
  route: DeterministicRouteResult;
}

export function RouteVisualization({ route }: RouteVisualizationProps) {
  const { preferences, t } = usePreferences();
  const speech = useSpeechSynthesis(preferences.language, {
    ratePreference: preferences.speechRate ?? 'normal',
  });
  const simpleSteps = route.simpleSteps?.[preferences.language] ?? [];
  const visualAlertHighlight = Boolean(preferences.visualAlerts || preferences.hearingImpaired);

  const buildSpokenRouteText = () => {
    if (!route.reachable) {
      return route.reasonIfUnreachable ?? t.transit.routeUnavailableTitle;
    }
    if (route.sameStation) {
      return `${route.origin.name}. ${t.transit.sameStationBadge}.`;
    }
    const segText = route.segments
      .map(
        (seg) =>
          `${seg.lineName}, ${seg.directionLabel}. ${t.transit.getOnLabel}: ${seg.fromStationName}. ${t.transit.getOffLabel}: ${seg.toStationName}. ${seg.stopCount} ${t.transit.stopsUnit}.`,
      )
      .join(' ');
    const transferText =
      route.interchanges.length > 0
        ? ` ${t.transit.interchangeAt}: ${route.interchanges.map((i) => i.name).join(', ')}.`
        : '';
    return `${route.origin.name} → ${route.destination.name}. ${segText}${transferText} ${t.transit.liveConfirmationWarning}`;
  };

  if (!route.reachable) {
    return (
      <section
        role="alert"
        className="space-y-3 rounded-2xl border border-[#EA4335]/40 bg-[#EA4335]/8 p-5"
      >
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#991B1B]" aria-hidden="true" />
          <div>
            <h3 className="text-base font-bold text-[#991B1B]">
              {t.transit.routeUnavailableTitle}: {route.origin.name} → {route.destination.name}
            </h3>
            <p className="mt-1 text-sm text-[#991B1B]">{route.reasonIfUnreachable}</p>
          </div>
        </div>
        <p className="text-xs text-slate-600">
          {t.transit.dataSourceLabel}: {route.sourceUrl} ({t.transit.verifiedOnLabel}:{' '}
          {route.verificationDate})
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Easy-to-Read Route Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="ready">
              {route.sameStation
                ? t.transit.sameStationBadge
                : `${route.totalStops} ${t.transit.stopsUnit}`}
            </StatusBadge>
            {route.interchangeCount > 0 && (
              <StatusBadge tone="ai">
                {t.transit.interchangeAt}: {route.interchanges.map((i) => i.name).join(', ')}
              </StatusBadge>
            )}
          </div>

          {speech.supported && speech.voiceAvailable ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {!speech.speaking ? (
                <button
                  type="button"
                  onClick={() => speech.play(buildSpokenRouteText())}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#7C3AED] bg-[#7C3AED]/8 px-3.5 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-[#7C3AED]/15"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.transit.listenRoute}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={speech.paused ? speech.resume : speech.pause}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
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
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#EA4335] px-3 py-2 text-xs font-semibold text-white"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.transit.stopListen}</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => speech.repeat(buildSpokenRouteText())}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                title={t.quickToolbar.repeatBtn}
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

        <h3 className="mt-3 text-xl font-bold text-slate-900">
          {route.origin.name} → {route.destination.name}
        </h3>

        {/* Simple Navigation Instructions Mode */}
        {preferences.simplifiedInstructions && simpleSteps.length > 0 && (
          <div className="mt-4 rounded-2xl border-2 border-[#7C3AED]/30 bg-[#7C3AED]/6 p-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
              <h4 className="text-sm font-bold text-slate-900">
                {t.transit.simpleStepsTitle}
              </h4>
            </div>
            <ol className="mt-2.5 space-y-2 text-sm font-medium text-slate-900">
              {simpleSteps.map((step, idx) => (
                <li key={`${idx}-${step.slice(0, 15)}`} className="flex items-start gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {route.skippedNonOperationalStations.length > 0 && (
          <p className="mt-2 rounded-xl border border-[#FBBC05]/45 bg-[#FBBC05]/12 px-3.5 py-2 text-xs font-medium text-[#713F12]">
            {t.transit.skippedNoticePrefix}: {route.skippedNonOperationalStations.join(', ')}.
          </p>
        )}

        {/* Clear Visual Steps */}
        {route.sameStation ? (
          <p className="mt-3 text-base text-slate-700">
            {route.accessibilityAssessment.notes[0]}
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {route.segments.map((seg, segIdx) => (
              <div key={`${seg.lineId}-${segIdx}`}>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: seg.lineColorHex }}
                        aria-hidden="true"
                      >
                        <TrainFront className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{seg.lineName}</p>
                        <p className="text-xs font-medium text-slate-600">{seg.directionLabel}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-800 border border-slate-200">
                      {seg.stopCount} {t.transit.stopsUnit}
                    </span>
                  </div>

                  {/* Big Clear Get On -> Get Off Summary */}
                  <div
                    className="mt-3 grid gap-2 border-l-4 pl-3.5 sm:grid-cols-2"
                    style={{ borderColor: seg.lineColorHex }}
                  >
                    <div className="rounded-xl bg-white p-3 border border-slate-200">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#0F766E]">
                        {t.transit.getOnLabel}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-slate-900">
                        {seg.fromStationName}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-3 border border-slate-200">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#1E40AF]">
                        {t.transit.getOffLabel}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-slate-900">{seg.toStationName}</p>
                    </div>
                  </div>

                  {/* Expandable full stop-by-stop list so screen stays simple */}
                  <details className="group mt-3">
                    <summary className="inline-flex min-h-[36px] cursor-pointer list-none items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline">
                      <ChevronDown
                        className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      />
                      <span>
                        {t.transit.showAllStops} ({seg.stations.length})
                      </span>
                    </summary>
                    <ol
                      className="mt-2.5 space-y-1.5 border-l-2 pl-4"
                      style={{ borderColor: seg.lineColorHex }}
                    >
                      {seg.stations.map((st, idx) => {
                        const isEndpoint = idx === 0 || idx === seg.stations.length - 1;
                        return (
                          <li
                            key={`${seg.lineId}-${st.stationId}`}
                            className="flex flex-wrap items-center gap-2 text-sm"
                          >
                            <span
                              className={
                                isEndpoint ? 'font-bold text-slate-900' : 'text-slate-700'
                              }
                            >
                              {st.name}
                            </span>
                            {st.isInterchange && (
                              <StatusBadge tone="ai" showDot={false}>
                                {t.transit.interchangeBadge}
                              </StatusBadge>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  </details>
                </div>

                {segIdx < route.interchanges.length && (
                  <div className="my-2.5 flex items-center gap-2.5 rounded-xl border-2 border-[#4285F4]/35 bg-[#4285F4]/10 px-4 py-3 text-sm font-bold text-[#1E40AF]">
                    <ArrowRightLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>
                      {t.transit.interchangeAt}: {route.interchanges[segIdx].name}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Honest Structured Accessibility Status Overview */}
        <div
          className={`mt-4 rounded-2xl border p-4 ${
            visualAlertHighlight
              ? 'border-2 border-amber-500 bg-amber-50'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Accessibility className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
              <span>{t.transit.accessibilityOverviewTitle}</span>
            </h4>
            <StatusBadge
              tone={
                route.accessibilityAssessment.documentedStepFreeSupport === 'documented'
                  ? 'ready'
                  : 'warning'
              }
            >
              {route.accessibilityAssessment.documentedStepFreeSupport === 'documented'
                ? t.transit.stepFreeDocumentedBadge
                : route.accessibilityAssessment.documentedStepFreeSupport === 'unavailable'
                  ? t.transit.accessibilityUnavailableBadge
                  : t.transit.confirmAtStationBadge}
            </StatusBadge>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span>{t.transit.confirmedFeaturesLabel}</span>
              </p>
              {route.accessibilityAssessment.confirmedFeatures &&
              route.accessibilityAssessment.confirmedFeatures.length > 0 ? (
                <ul className="mt-1 space-y-1 text-xs text-slate-800">
                  {route.accessibilityAssessment.confirmedFeatures.map((feat) => (
                    <li key={feat}>• {feat}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs font-medium text-amber-900">
                  {t.transit.accessibilityUnavailableBadge}
                </p>
              )}
            </div>

            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <HelpCircle className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                <span>{t.transit.unavailableAndStaffLabel}</span>
              </p>
              <ul className="mt-1 space-y-1 text-xs text-slate-700">
                {(route.accessibilityAssessment.staffConfirmationItems ?? route.accessibilityAssessment.notes)
                  .slice(0, 3)
                  .map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Simple Staff Reminder */}
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-[#FBBC05]/45 bg-[#FBBC05]/12 px-3.5 py-2.5 text-xs font-semibold text-[#713F12]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.transit.liveConfirmationWarning}</span>
        </p>

        {/* Last-mile Assistance (Destination in Google Maps) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#4285F4]/30 bg-[#4285F4]/6 p-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900">{t.lastMile.title}</p>
            <p className="mt-0.5 text-xs text-slate-600">{t.lastMile.honestyNote}</p>
          </div>
          <a
            href={buildGoogleMapsStationUrl(route.destination.name)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4285F4] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-600"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>{t.lastMile.openGoogleMapsBtn}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Collapsible Accessibility & Source Details (Keeps UI clean) */}
      <details className="group rounded-2xl border border-slate-200 bg-white shadow-xs">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50">
          <span className="flex items-center gap-2">
            <Accessibility className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            <span>{t.transit.detailsToggle}</span>
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="grid gap-4 border-t border-slate-200 p-5 md:grid-cols-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              {t.transit.documentedAccessibilityTitle}
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
              {route.accessibilityAssessment.notes.map((note) => (
                <li key={note}>• {note}</li>
              ))}
            </ul>
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                {t.transit.limitationsTitle}
              </h4>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              {t.transit.unpopulatedMetricsNote}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              {t.transit.dataSourceLabel}:{' '}
              <a
                href={route.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline"
              >
                <span>{route.sourceUrl}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>{' '}
              ({t.transit.verifiedOnLabel}: {route.verificationDate})
            </p>
          </div>
        </div>
      </details>
    </div>
  );
}
