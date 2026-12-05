import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Bot,
  Camera,
  RotateCcw,
  Route,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { useStations } from '@/hooks/useStations';
import { LanguageSelector } from '@/components/LanguageSelector';

export function HomePage() {
  const navigate = useNavigate();
  const { preferences, t, journeyDraft, saveJourneyDraft } = usePreferences();
  const { isOnline, capabilities } = useCapabilities();
  const { stations } = useStations();
  const speech = useSpeechSynthesis(preferences.language);

  const operationalStations = stations.filter((s) => s.operationalStatus === 'operational');

  const [originId, setOriginId] = useState(journeyDraft?.originId ?? '');
  const [destinationId, setDestinationId] = useState(journeyDraft?.destinationId ?? '');

  useEffect(() => {
    if (journeyDraft?.originId) {
      setOriginId(journeyDraft.originId);
    }
    if (journeyDraft?.destinationId) {
      setDestinationId(journeyDraft.destinationId);
    }
  }, [journeyDraft]);

  const activeFlags = (
    [
      'avoidStairs',
      'preferStepFree',
      'minimizeWalking',
      'simplifiedInstructions',
      'largeText',
      'voiceAssistance',
    ] as const
  ).filter((flag) => preferences[flag]);

  const handleSwap = () => {
    setOriginId(destinationId);
    setDestinationId(originId);
  };

  const handleFindRoute = (event: React.FormEvent) => {
    event.preventDefault();
    if (!originId || !destinationId) {
      navigate('/journey-planner');
      return;
    }
    const originStation = stations.find((s) => s.stationId === originId);
    const destStation = stations.find((s) => s.stationId === destinationId);
    saveJourneyDraft(
      originStation?.name ?? originId,
      destStation?.name ?? destinationId,
      originId,
      destinationId,
    );
    navigate(
      `/journey-planner?from=${encodeURIComponent(originId)}&to=${encodeURIComponent(destinationId)}`,
    );
  };

  return (
    <div className="space-y-5">
      {!isOnline && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[#EA4335]/40 bg-[#EA4335]/10 px-4 py-3 text-sm font-semibold text-[#991B1B]"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.status.offline} — {t.status.apiDisconnected}</span>
        </div>
      )}

      {/* Simple Welcome, Language Picker & Audio Guide */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {t.home.heroTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{t.home.heroDescription}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageSelector />
            {speech.supported && speech.voiceAvailable && (
              speech.speaking ? (
                <button
                  type="button"
                  onClick={speech.stop}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#EA4335] px-4 py-2 text-sm font-semibold text-white"
                >
                  <Square className="h-4 w-4" aria-hidden="true" />
                  <span>{t.aiGuidance.stopVoice}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => speech.play(t.home.welcomeSpokenText)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0F766E] bg-[#0F766E]/8 px-4 py-2 text-sm font-semibold text-[#0F766E] hover:bg-[#0F766E]/15"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.home.listenWelcome}</span>
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* Step 1: Big Simple Trip Finder */}
      <section
        aria-labelledby="quick-trip-heading"
        className="rounded-2xl border-2 border-[#0F766E]/30 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white">
            <Route className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 id="quick-trip-heading" className="text-lg font-bold text-slate-900">
            {t.nav.journeyPlanner}
          </h2>
        </div>

        <form onSubmit={handleFindRoute} className="mt-4 space-y-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="home-origin" className="block text-sm font-semibold text-slate-800">
                {t.home.originLabel}
              </label>
              <select
                id="home-origin"
                value={originId}
                onChange={(e) => setOriginId(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base font-medium text-slate-900 focus:border-[#0F766E]"
              >
                <option value="">{t.home.originPlaceholder}</option>
                {operationalStations.map((s) => (
                  <option key={s.stationId} value={s.stationId}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="home-destination"
                className="block text-sm font-semibold text-slate-800"
              >
                {t.home.destinationLabel}
              </label>
              <select
                id="home-destination"
                value={destinationId}
                onChange={(e) => setDestinationId(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base font-medium text-slate-900 focus:border-[#0F766E]"
              >
                <option value="">{t.home.destinationPlaceholder}</option>
                {operationalStations.map((s) => (
                  <option key={s.stationId} value={s.stationId}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleSwap}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
              <span>{t.home.swapStations}</span>
            </button>

            <button
              type="submit"
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-6 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#0D655E] sm:flex-none"
            >
              <span>{t.home.openPlannerAction}</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </form>

        {journeyDraft && (journeyDraft.origin || journeyDraft.destination) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0F766E]/25 bg-[#0F766E]/6 px-4 py-3 text-sm">
            <div>
              <p className="text-xs font-bold text-[#0F766E]">{t.home.journeySummaryActive}</p>
              <p className="text-base font-bold text-slate-900">
                {journeyDraft.origin || '—'} → {journeyDraft.destination || '—'}
                {journeyDraft.selectedRoute?.reachable
                  ? ` (${journeyDraft.selectedRoute.totalStops} ${t.transit.stopsUnit})`
                  : ''}
              </p>
              {journeyDraft.currentStation && (
                <p className="text-xs text-slate-700">
                  {t.home.currentStationLabel}: <strong>{journeyDraft.currentStation}</strong>
                </p>
              )}
            </div>
            <Link
              to="/journey-recovery"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#0F766E]/30 bg-white px-3.5 py-2 text-xs font-bold text-[#0F766E] hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t.home.openRecoveryAction}</span>
            </Link>
          </div>
        )}
      </section>

      {/* Big Picture Action Tiles */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/visual-navigator"
          className="group flex flex-col justify-between rounded-2xl border-2 border-[#4285F4]/30 bg-white p-5 shadow-xs transition-colors hover:border-[#4285F4]"
        >
          <div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4285F4]/15 text-[#1E40AF]">
              <Camera className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-3.5 text-lg font-bold text-slate-900">{t.home.visualNavTitle}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{t.home.visualNavDesc}</p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#1E40AF]">
            <span>{t.home.visualNavCta}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </Link>

        <Link
          to="/assistant"
          className="group flex flex-col justify-between rounded-2xl border-2 border-[#0F766E]/25 bg-white p-5 shadow-xs transition-colors hover:border-[#0F766E]"
        >
          <div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F766E]/15 text-[#0F766E]">
              <Bot className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-3.5 text-lg font-bold text-slate-900">{t.home.assistantTitle}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{t.home.assistantDesc}</p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#0F766E]">
            <span>{t.home.assistantCta}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </Link>

        <Link
          to="/journey-recovery"
          className="group flex flex-col justify-between rounded-2xl border-2 border-[#FBBC05]/45 bg-white p-5 shadow-xs transition-colors hover:border-[#FBBC05]"
        >
          <div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBBC05]/20 text-[#854D0E]">
              <RotateCcw className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-3.5 text-lg font-bold text-slate-900">{t.nav.journeyRecovery}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {t.journeyRecoveryPage.subtitle}
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#854D0E]">
            <span>{t.nav.journeyRecovery}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </Link>
      </div>

      {/* Simple Comfort & Safety Strip */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500">{t.home.preferencesSummaryTitle}</p>
            <p className="mt-0.5 truncate text-base font-bold text-slate-900">
              {t.profiles[preferences.profile].label} • {t.languages[preferences.language]}
            </p>
            {activeFlags.length > 0 && (
              <p className="mt-0.5 truncate text-xs font-medium text-[#0F766E]">
                {activeFlags.map((f) => t.preferenceFlags[f].label).join(' • ')}
              </p>
            )}
          </div>
          <Link
            to="/preferences"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            <span>{t.home.editPreferencesCta}</span>
          </Link>
        </section>

        <section className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
              <p className="text-sm font-bold text-slate-800">{t.home.responsibleAiTitle}</p>
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-slate-600">{t.home.responsibleAiSummary}</p>
            {capabilities && !capabilities.gemini.configured && (
              <p className="mt-1 text-xs font-semibold text-[#854D0E]">
                {t.status.geminiUnconfigured}
              </p>
            )}
          </div>
          <Link
            to="/about"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-[#0F766E] hover:bg-slate-50"
          >
            <span>{t.home.learnMoreCta}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}
