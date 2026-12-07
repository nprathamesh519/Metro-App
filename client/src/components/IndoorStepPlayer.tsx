import { useState } from 'react';
import {
  Accessibility,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Footprints,
  Loader2,
  Navigation,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import type { IndoorDirectionType, IndoorRouteResult } from '@shared/indoorTypes';
import type { AiApiResponse } from '@shared/types';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { AiGuidanceCards } from '@/components/AiGuidanceCards';
import { StatusBadge } from '@/components/StatusBadge';

interface IndoorStepPlayerProps {
  route: IndoorRouteResult;
  onActiveNodeChange?: (nodeId: string | null) => void;
}

function getDirectionIcon(direction: IndoorDirectionType) {
  switch (direction) {
    case 'turn_left':
      return ArrowLeft;
    case 'turn_right':
      return ArrowRight;
    case 'go_up':
    case 'take_lift':
    case 'take_escalator':
    case 'take_stairs':
      return ArrowUp;
    case 'go_down':
      return ArrowDown;
    case 'arrive':
      return CheckCircle2;
    case 'take_ramp':
      return Accessibility;
    default:
      return Navigation;
  }
}

export function IndoorStepPlayer({ route, onActiveNodeChange }: IndoorStepPlayerProps) {
  const { preferences, buildMobilityContext, t } = usePreferences();
  const { isOnline, capabilities } = useCapabilities();
  const speech = useSpeechSynthesis(preferences.language);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [assistQuestion, setAssistQuestion] = useState('');
  const [assistLoading, setAssistLoading] = useState(false);
  const [assistError, setAssistError] = useState<string | null>(null);
  const [assistResponse, setAssistResponse] = useState<AiApiResponse | null>(null);

  const safeIndex = Math.min(currentIndex, Math.max(0, route.steps.length - 1));
  const currentStep = route.steps[safeIndex];

  const moveToStep = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(route.steps.length - 1, nextIndex));
    setCurrentIndex(clamped);
    onActiveNodeChange?.(route.steps[clamped]?.nodeId ?? null);
  };

  const handleRestart = () => {
    speech.stop();
    moveToStep(0);
  };

  const handleReadAll = () => {
    const text = route.steps
      .map(
        (s) =>
          `${t.indoorPage.stepWord} ${s.stepNumber}: ${s.description}${s.accessibilityNote ? `. ${s.accessibilityNote}` : ''}`,
      )
      .join('. ');
    speech.play(text);
  };

  const handleAskGeminiAboutRoute = async () => {
    setAssistLoading(true);
    setAssistError(null);
    try {
      const res = await fetch('/api/indoor/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stationId: route.stationId,
          startLocationId: route.startLocation.locationId,
          destinationLocationId: route.destinationLocation.locationId,
          question: assistQuestion.trim() || undefined,
          context: buildMobilityContext({
            journeyStage: 'concourse',
            currentStationId: route.stationId,
            currentStation: route.stationName,
          }),
        }),
      });
      const body = (await res.json()) as AiApiResponse & { error?: { message?: string } };
      if (!res.ok) {
        throw new Error(body.error?.message || `AI helper unavailable (${res.status}).`);
      }
      setAssistResponse(body);
    } catch (err) {
      setAssistError(err instanceof Error ? err.message : 'Unable to reach AI helper.');
    } finally {
      setAssistLoading(false);
    }
  };

  if (!currentStep) {
    return null;
  }

  const StepIcon = getDirectionIcon(currentStep.direction);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-[#7C3AED]/30 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="ai">
              {route.startLocation.name} → {route.destinationLocation.name}
            </StatusBadge>
            <StatusBadge tone={route.accessibilityUsed.stepFreeVerified ? 'ready' : 'warning'}>
              {route.accessibilityUsed.stepFreeVerified
                ? t.indoorPage.stepFreeBadge
                : t.indoorPage.mayIncludeStairsBadge}
            </StatusBadge>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
              {route.totalDistanceMeters !== null
                ? `${route.totalDistanceMeters} m`
                : t.indoorPage.distanceUnverified}
            </span>
          </div>

          {speech.supported && speech.voiceAvailable && (
            speech.speaking ? (
              <button
                type="button"
                onClick={speech.stop}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#EA4335] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.aiGuidance.stopVoice}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleReadAll}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#7C3AED] bg-[#7C3AED]/8 px-3.5 py-1.5 text-xs font-semibold text-[#6D28D9] hover:bg-[#7C3AED]/15"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.indoorPage.readAllBtn}</span>
              </button>
            )
          )}
        </div>

        {/* Focused Active Step Card */}
        <div className="mt-4 rounded-2xl border-2 border-[#7C3AED]/25 bg-[#7C3AED]/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#6D28D9]">
              <StepIcon className="h-4 w-4" aria-hidden="true" />
              <span>
                {t.indoorPage.stepWord} {currentStep.stepNumber} / {route.steps.length} •{' '}
                {currentStep.floorName}
              </span>
            </span>
            {currentStep.distanceMeters !== null && (
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-800 border border-slate-200">
                {currentStep.distanceMeters} m
              </span>
            )}
          </div>

          <p className="mt-2.5 text-lg font-bold leading-snug text-slate-900">
            {currentStep.description}
          </p>

          {currentStep.accessibilityNote && (
            <p className="mt-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
              {currentStep.accessibilityNote}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => moveToStep(safeIndex - 1)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t.indoorPage.prevStepBtn}</span>
            </button>

            <button
              type="button"
              disabled={safeIndex >= route.steps.length - 1}
              onClick={() => moveToStep(safeIndex + 1)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white hover:bg-[#6D28D9] disabled:opacity-45"
            >
              <span>{t.indoorPage.nextStepBtn}</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.indoorPage.restartBtn}</span>
            </button>
          </div>
        </div>

        {/* Full Step Checklist */}
        <ol className="mt-4 space-y-2">
          {route.steps.map((step, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <li key={`${step.stepNumber}-${step.nodeId}`}>
                <button
                  type="button"
                  onClick={() => moveToStep(idx)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition-colors ${
                    isCurrent
                      ? 'border-[#7C3AED] bg-[#7C3AED]/8 font-semibold text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      isCurrent ? 'bg-[#7C3AED] text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {step.stepNumber}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block">{step.description}</span>
                    {step.distanceMeters !== null && (
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {step.floorName} • {step.distanceMeters} m
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Optional Gemini Route Simplifier / Q&A */}
      {capabilities?.gemini.configured && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900">{t.indoorPage.aiAssistTitle}</h3>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={assistQuestion}
              onChange={(e) => setAssistQuestion(e.target.value)}
              placeholder={t.indoorPage.aiAssistPlaceholder}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
            <button
              type="button"
              disabled={!isOnline || assistLoading}
              onClick={() => void handleAskGeminiAboutRoute()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D655E] disabled:opacity-50"
            >
              {assistLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{t.indoorPage.aiAssistBtn}</span>
            </button>
          </div>

          {assistError && (
            <p role="alert" className="mt-2.5 text-xs font-semibold text-[#991B1B]">
              {assistError}
            </p>
          )}
          {assistResponse && (
            <div className="mt-4">
              <AiGuidanceCards response={assistResponse} />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
