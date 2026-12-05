import {
  Accessibility,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Compass,
  Eye,
  HelpCircle,
  ShieldAlert,
  Square,
  Volume2,
  Wrench,
} from 'lucide-react';
import type { AiApiResponse, EvidenceCategory } from '@shared/types';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';

const EVIDENCE_TONE: Record<EvidenceCategory, BadgeTone> = {
  VERIFIED: 'ready',
  OBSERVED: 'ai',
  UNCONFIRMED: 'warning',
};

interface AiGuidanceCardsProps {
  response: AiApiResponse;
}

export function AiGuidanceCards({ response }: AiGuidanceCardsProps) {
  const { t } = usePreferences();
  const { guidance, meta, trace } = response;
  const speech = useSpeechSynthesis(guidance.language);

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
    <div className="space-y-4">
      {/* Primary Friendly Answer Card: What it means + Next Actions + Voice Read-Aloud */}
      <section className="rounded-2xl border border-[#0F766E]/25 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900">{t.aiGuidance.meaningTitle}</h3>
          </div>

          <div className="flex items-center gap-2">
            {speech.supported && speech.voiceAvailable ? (
              speech.speaking ? (
                <button
                  type="button"
                  onClick={speech.stop}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#EA4335] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.aiGuidance.stopVoice}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => speech.play(buildSpokenSummary())}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#0F766E] bg-[#0F766E]/8 px-3.5 py-1.5 text-xs font-semibold text-[#0F766E] transition-colors hover:bg-[#0F766E]/15"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.aiGuidance.playVoice}</span>
                </button>
              )
            ) : (
              <p className="text-xs text-slate-500">{t.aiGuidance.voiceUnavailable}</p>
            )}
          </div>
        </div>

        <p className="mt-3.5 text-base leading-relaxed text-slate-900">{guidance.summary}</p>

        {/* Your next action */}
        <div className="mt-5 rounded-xl border border-[#0F766E]/20 bg-[#0F766E]/5 p-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            <h4 className="text-sm font-bold text-slate-900">{t.aiGuidance.nextActionTitle}</h4>
          </div>
          {guidance.nextActions.length > 0 ? (
            <ol className="mt-2.5 space-y-2 text-sm text-slate-800">
              {guidance.nextActions.map((action, idx) => (
                <li key={`${idx}-${action.slice(0, 20)}`} className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span>{action}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-sm text-slate-600">{t.aiGuidance.noNextActions}</p>
          )}
        </div>

        {/* Accessibility considerations */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2">
            <Accessibility className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            <h4 className="text-sm font-semibold text-slate-900">
              {t.aiGuidance.accessibilityTitle}
            </h4>
          </div>
          {guidance.accessibilityNotes.length > 0 ? (
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
              {guidance.accessibilityNotes.map((note, idx) => (
                <li key={`${idx}-${note.slice(0, 20)}`} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F766E]" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">{t.aiGuidance.noAccessibilityNotes}</p>
          )}
        </div>

        {guidance.requiresStaffConfirmation && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FBBC05]/45 bg-[#FBBC05]/12 px-3.5 py-2.5 text-xs font-medium text-[#713F12]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#854D0E]" aria-hidden="true" />
            <span>{t.aiGuidance.staffConfirmationAlert}</span>
          </div>
        )}
      </section>

      {/* Clarification Alert if image/prompt is unclear */}
      {guidance.clarificationQuestion && (
        <section
          aria-label={t.aiGuidance.clarificationTitle}
          className="rounded-2xl border border-[#FBBC05]/50 bg-[#FBBC05]/12 p-4"
        >
          <div className="flex items-start gap-2.5">
            <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#854D0E]" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[#713F12]">
                {t.aiGuidance.clarificationTitle}
              </h3>
              <p className="mt-1 text-sm text-[#713F12]">{guidance.clarificationQuestion}</p>
            </div>
          </div>
        </section>
      )}

      {/* Observations & Confirmation */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-[#4285F4]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              {t.aiGuidance.observedTitle}
            </h3>
          </div>
          {guidance.observations.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5 text-sm text-slate-700">
              {guidance.observations.map((obs, idx) => (
                <li key={`${idx}-${obs.slice(0, 20)}`} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#4285F4]" />
                  <span>{obs}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-sm text-slate-500">{t.aiGuidance.noObservations}</p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#854D0E]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              {t.aiGuidance.confirmationTitle}
            </h3>
          </div>
          {guidance.unknownInformation.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5 text-sm text-slate-700">
              {guidance.unknownInformation.map((item, idx) => (
                <li key={`${idx}-${item.slice(0, 20)}`} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FBBC05]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-sm text-slate-500">{t.aiGuidance.noUnknowns}</p>
          )}
        </section>
      </div>

      {/* Expandable Evidence & Sources + How MetroMitra helped you */}
      <details className="group rounded-2xl border border-slate-200 bg-white shadow-xs">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50">
          <span className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            <span>
              {t.aiGuidance.evidenceTitle} &amp; {t.aiGuidance.traceTitle}
            </span>
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="space-y-4 border-t border-slate-200 px-5 py-4 text-xs text-slate-700">
          <div>
            <p className="font-semibold text-slate-900">{t.aiGuidance.evidenceTitle}</p>
            <ul className="mt-2 space-y-2">
              {guidance.evidence.map((item, idx) => (
                <li
                  key={`${idx}-${item.category}-${item.detail.slice(0, 16)}`}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={EVIDENCE_TONE[item.category]}>
                      {t.aiGuidance.evidenceLabels[item.category]}
                    </StatusBadge>
                    {item.sourceRef && (
                      <span className="text-[11px] font-medium text-slate-500 break-all">
                        {t.aiGuidance.sourceRefPrefix}: {item.sourceRef}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-slate-700">{item.detail}</p>
                </li>
              ))}
            </ul>
          </div>

          {trace && (
            <>
              <div>
                <p className="font-semibold text-slate-900">{t.aiGuidance.tracePreferencesLabel}</p>
                <p className="mt-1">
                  {t.profiles[trace.preferencesApplied.profile].label} •{' '}
                  {t.languages[trace.preferencesApplied.language]}
                  {trace.preferencesApplied.activeAccessibilityFlags.length > 0
                    ? ` • ${trace.preferencesApplied.activeAccessibilityFlags.join(', ')}`
                    : ''}
                </p>
              </div>

              <div>
                <p className="font-semibold text-slate-900">{t.aiGuidance.traceToolsLabel}</p>
                {trace.toolsExecuted.length > 0 ? (
                  <ul className="mt-1.5 space-y-2">
                    {trace.toolsExecuted.map((tool, idx) => (
                      <li
                        key={`${idx}-${tool.toolName}`}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge tone={tool.status === 'ok' ? 'ready' : 'error'}>
                            {tool.toolName}
                          </StatusBadge>
                          {tool.sourceRefs.length > 0 && (
                            <span className="text-[11px] text-slate-500 break-all">
                              {tool.sourceRefs.join(', ')}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-slate-700">{tool.summary}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-slate-500">{t.aiGuidance.traceNoTools}</p>
                )}
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <span>
              {t.aiGuidance.metaModelLabel}: <strong>{meta.model}</strong>
            </span>
            <span>
              {t.aiGuidance.metaLatencyLabel}: <strong>{meta.latencyMs} ms</strong>
            </span>
            {meta.usage?.totalTokens !== undefined && (
              <span>
                {t.aiGuidance.metaTokensLabel}: <strong>{meta.usage.totalTokens}</strong>
              </span>
            )}
            {meta.downgradedVerifiedClaims > 0 && (
              <span className="font-medium text-[#854D0E]">
                {meta.downgradedVerifiedClaims} {t.aiGuidance.downgradedNote}
              </span>
            )}
          </div>
        </div>
      </details>
    </div>
  );
}
