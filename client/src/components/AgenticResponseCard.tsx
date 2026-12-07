import { useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  BookmarkCheck,
  Bot,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Eye,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  Volume2,
  Wrench,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AiApiResponse, EvidenceCategory } from '@shared/types';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { RouteVisualization } from '@/components/RouteVisualization';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import { VisualAnalysisResults } from '@/components/VisualAnalysisResults';

const EVIDENCE_TONE: Record<EvidenceCategory, BadgeTone> = {
  VERIFIED: 'ready',
  OBSERVED: 'ai',
  UNCONFIRMED: 'warning',
};

interface AgenticResponseCardProps {
  response: AiApiResponse;
}

export function AgenticResponseCard({ response }: AgenticResponseCardProps) {
  const { preferences, startJourney, t } = usePreferences();
  const { guidance, agentResponse, visualAnalysis, announcementAnalysis, trace, meta } = response;
  const speech = useSpeechSynthesis(guidance.language, {
    ratePreference: preferences.speechRate ?? 'normal',
  });
  const [tripSaved, setTripSaved] = useState(false);

  const routeInfo = agentResponse?.routeInformation ?? null;
  const assistanceCard = agentResponse?.assistanceCard ?? null;
  const understoodRequest = agentResponse?.understoodRequest || trace?.understoodRequest || '';
  const largeText = preferences.largeText;

  const buildSpokenSummary = () => {
    const parts = [
      guidance.summary,
      guidance.nextActions.length > 0
        ? `${t.aiGuidance.nextActionTitle}: ${guidance.nextActions.join('. ')}`
        : '',
      guidance.accessibilityNotes.length > 0
        ? `${t.aiGuidance.accessibilityTitle}: ${guidance.accessibilityNotes.join('. ')}`
        : '',
      guidance.requiresStaffConfirmation ? t.aiGuidance.staffConfirmationAlert : '',
    ];
    return parts.filter(Boolean).join('. ');
  };

  return (
    <div className="space-y-3.5">
      {/* Subtle notice when a secondary AI provider fulfilled the request */}
      {meta?.alternativeProviderUsed && !agentResponse?.fallbackUsed && (
        <div
          role="status"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-600"
        >
          <span>{t.assistantPage.alternativeProviderNotice}</span>
        </div>
      )}

      {/* Fallback mode notice when deterministic data recovered from AI outage */}
      {agentResponse?.fallbackUsed && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-[#FBBC05]/50 bg-[#FBBC05]/12 p-3.5 text-xs font-medium text-[#713F12]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#854D0E]" aria-hidden="true" />
          <span>{t.assistantPage.fallbackNotice}</span>
        </div>
      )}

      {/* Main Agentic Answer Card */}
      <section className="rounded-2xl border border-[#7C3AED]/25 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#7C3AED]/10 text-[#7C3AED]">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t.aiGuidance.meaningTitle}</h3>
              {understoodRequest && (
                <p className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {t.assistantPage.understoodLabel}:
                  </span>{' '}
                  {understoodRequest}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="ai">{agentResponse?.intent || guidance.intent}</StatusBadge>
            {speech.supported && speech.voiceAvailable ? (
              <>
                {!speech.speaking ? (
                  <button
                    type="button"
                    onClick={() => speech.play(buildSpokenSummary())}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#7C3AED]/35 bg-[#7C3AED]/8 px-3 py-1.5 text-xs font-semibold text-[#7C3AED] hover:bg-[#7C3AED]/15"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t.aiGuidance.playVoice}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={speech.paused ? speech.resume : speech.pause}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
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
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#EA4335] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.aiGuidance.stopVoice}</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => speech.repeat(buildSpokenSummary())}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.quickToolbar.repeatBtn}</span>
                </button>
              </>
            ) : (
              <span className="text-xs font-medium text-amber-800">
                {t.aiGuidance.voiceUnavailable}
              </span>
            )}
          </div>
        </div>

        {/* Summary */}
        <p
          className={`mt-3.5 leading-relaxed text-slate-900 ${
            largeText ? 'text-lg font-medium' : 'text-base'
          }`}
        >
          {guidance.summary}
        </p>

        {/* Clarification Alert */}
        {guidance.clarificationQuestion && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FBBC05]/50 bg-[#FBBC05]/12 p-3.5"
          >
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#854D0E]" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-[#713F12]">{t.aiGuidance.clarificationTitle}</p>
              <p className="mt-0.5 text-sm text-[#713F12]">{guidance.clarificationQuestion}</p>
            </div>
          </div>
        )}

        {/* Recommended Next Actions */}
        {guidance.nextActions.length > 0 && (
          <div className="mt-4 rounded-xl border border-[#7C3AED]/20 bg-[#7C3AED]/5 p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
              <h4 className="text-sm font-bold text-slate-900">{t.aiGuidance.nextActionTitle}</h4>
            </div>
            <ol
              className={`mt-2.5 space-y-2 text-slate-800 ${
                largeText ? 'text-base' : 'text-sm'
              }`}
            >
              {guidance.nextActions.map((action, idx) => (
                <li key={`${idx}-${action.slice(0, 18)}`} className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span>{action}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Accessibility Information */}
        {guidance.accessibilityNotes.length > 0 && (
          <div className="mt-3.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2">
              <Accessibility className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-slate-900">
                {t.aiGuidance.accessibilityTitle}
              </h4>
            </div>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
              {guidance.accessibilityNotes.map((note, idx) => (
                <li key={`${idx}-${note.slice(0, 18)}`} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7C3AED]" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {guidance.requiresStaffConfirmation && (
          <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-[#FBBC05]/45 bg-[#FBBC05]/12 px-3.5 py-2.5 text-xs font-medium text-[#713F12]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#854D0E]" aria-hidden="true" />
            <span>{t.aiGuidance.staffConfirmationAlert}</span>
          </div>
        )}

        {/* Real Executed Tool Badges Strip */}
        {trace && trace.toolsExecuted.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {t.assistantPage.toolsExecutedTitle}:
            </span>
            {trace.toolsExecuted.map((tool, idx) => (
              <span
                key={`${tool.toolName}-${idx}`}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  tool.status === 'ok'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {tool.status === 'ok' ? (
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <XCircle className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{tool.toolName}</span>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Verified Route Card from Deterministic Tool */}
      {routeInfo && (
        <div className="space-y-2.5">
          <RouteVisualization route={routeInfo} />
          {routeInfo.reachable && !routeInfo.sameStation && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  startJourney(routeInfo);
                  setTripSaved(true);
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white hover:bg-[#6D28D9]"
              >
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                <span>
                  {tripSaved ? t.assistantPage.tripSavedBanner : t.assistantPage.saveTripBtn}
                </span>
              </button>

              <Link
                to="/assistance-card"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <CreditCard className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
                <span>{t.assistantPage.openStaffCardLink}</span>
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Visual Navigator Results (when analyzeMetroSign ran) */}
      {visualAnalysis && <VisualAnalysisResults response={response} />}

      {/* Announcement Translation Results (when interpretMetroAnnouncement ran) */}
      {announcementAnalysis && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900">{t.assistantPage.announcementTitle}</h4>
            <StatusBadge tone={announcementAnalysis.clarity === 'clear' ? 'ready' : 'warning'}>
              {announcementAnalysis.heardAudioLanguage}
            </StatusBadge>
          </div>
          <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            {announcementAnalysis.transcriptOrSummary}
          </p>
          <p className="text-sm font-medium text-slate-900">
            {announcementAnalysis.translatedSummary}
          </p>
        </section>
      )}

      {/* Multilingual Staff Assistance Card (when generateAssistanceCard ran) */}
      {assistanceCard && (
        <section className="rounded-2xl border border-[#7C3AED]/30 bg-white p-4 shadow-xs space-y-2.5">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
            <h4 className="text-sm font-bold text-slate-900">{t.assistantPage.staffCardTitle}</h4>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-bold text-slate-900">{assistanceCard.titleEn}</p>
              <p className="mt-1 text-slate-700">{assistanceCard.messageEn}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-bold text-slate-900">{assistanceCard.titleMr}</p>
              <p className="mt-1 text-slate-700">{assistanceCard.messageMr}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-bold text-slate-900">{assistanceCard.titleHi}</p>
              <p className="mt-1 text-slate-700">{assistanceCard.messageHi}</p>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">{assistanceCard.disclaimerNote}</p>
        </section>
      )}

      {/* Expandable Decision Trace (User-Friendly Transparency — No Hidden CoT) */}
      <details className="group rounded-2xl border border-slate-200 bg-white shadow-xs">
        <summary className="flex min-h-[46px] cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50">
          <span className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
            <span>{t.assistantPage.decisionTraceTitle}</span>
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="space-y-3.5 border-t border-slate-200 px-4 py-4 text-xs text-slate-700">
          {understoodRequest && (
            <div>
              <p className="font-semibold text-slate-900">{t.assistantPage.understoodLabel}</p>
              <p className="mt-0.5">{understoodRequest}</p>
            </div>
          )}

          {trace && (
            <div>
              <p className="font-semibold text-slate-900">{t.assistantPage.prefsAppliedLabel}</p>
              <p className="mt-0.5">
                {t.profiles[trace.preferencesApplied.profile].label} •{' '}
                {t.languages[trace.preferencesApplied.language]}
                {trace.preferencesApplied.activeAccessibilityFlags.length > 0
                  ? ` • ${trace.preferencesApplied.activeAccessibilityFlags.join(', ')}`
                  : ''}
              </p>
            </div>
          )}

          {trace && trace.toolsExecuted.length > 0 && (
            <div>
              <p className="font-semibold text-slate-900">{t.assistantPage.toolsExecutedTitle}</p>
              <ul className="mt-1.5 space-y-1.5">
                {trace.toolsExecuted.map((tool, idx) => (
                  <li
                    key={`${tool.toolName}-${idx}`}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={tool.status === 'ok' ? 'ready' : 'warning'}>
                        {tool.toolName}
                      </StatusBadge>
                      {tool.durationMs !== undefined && (
                        <span className="text-[11px] text-slate-400">{tool.durationMs}ms</span>
                      )}
                    </div>
                    <p className="mt-1">{tool.summary}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="font-semibold text-slate-900">{t.assistantPage.verifiedInfoLabel}</p>
            <ul className="mt-1.5 space-y-1.5">
              {guidance.evidence.map((item, idx) => (
                <li
                  key={`${idx}-${item.category}-${item.detail.slice(0, 14)}`}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-2.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={EVIDENCE_TONE[item.category]}>
                      {t.aiGuidance.evidenceLabels[item.category]}
                    </StatusBadge>
                    {item.sourceRef && (
                      <span className="text-[11px] text-slate-500 break-all">{item.sourceRef}</span>
                    )}
                  </div>
                  <p className="mt-1">{item.detail}</p>
                </li>
              ))}
            </ul>
          </div>

          {guidance.unknownInformation.length > 0 && (
            <div>
              <p className="font-semibold text-slate-900">{t.assistantPage.unavailableInfoLabel}</p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {guidance.unknownInformation.map((u, idx) => (
                  <li key={`${idx}-${u.slice(0, 16)}`}>{u}</li>
                ))}
              </ul>
            </div>
          )}

          {guidance.observations.length > 0 && (
            <div>
              <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
                <span>{t.aiGuidance.observedTitle}</span>
              </p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {guidance.observations.map((obs, idx) => (
                  <li key={`${idx}-${obs.slice(0, 16)}`}>{obs}</li>
                ))}
              </ul>
            </div>
          )}

          <p className="border-t border-slate-100 pt-2 text-[11px] text-slate-400">
            Model: {meta.model} • {meta.latencyMs}ms • Request: {meta.requestId}
          </p>
        </div>
      </details>
    </div>
  );
}
