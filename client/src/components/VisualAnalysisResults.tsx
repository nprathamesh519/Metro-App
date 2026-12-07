import {
  Accessibility,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Compass,
  DoorOpen,
  Eye,
  FileText,
  HelpCircle,
  ShieldAlert,
  Square,
  TrainFront,
  Volume2,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '@shared/preferences';
import type {
  AiApiResponse,
  EvidenceCategory,
  SupportedLanguage,
  VisionArrowDirection,
} from '@shared/types';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';

interface VisualAnalysisResultsProps {
  response: AiApiResponse;
  onChangeLanguageAndReanalyze?: (lang: SupportedLanguage) => void;
  analyzing?: boolean;
}

const EVIDENCE_TONE: Record<EvidenceCategory, BadgeTone> = {
  VERIFIED: 'ready',
  OBSERVED: 'ai',
  UNCONFIRMED: 'warning',
};

function getArrowIcon(dir: VisionArrowDirection) {
  switch (dir) {
    case 'left':
      return ArrowLeft;
    case 'right':
      return ArrowRight;
    case 'straight':
    case 'up':
      return ArrowUp;
    case 'down':
      return ArrowDown;
    case 'exit':
      return DoorOpen;
    case 'platform':
      return TrainFront;
    default:
      return HelpCircle;
  }
}

export function VisualAnalysisResults({
  response,
  onChangeLanguageAndReanalyze,
  analyzing = false,
}: VisualAnalysisResultsProps) {
  const { preferences, setLanguage, t } = usePreferences();
  const { guidance, visualAnalysis, meta } = response;
  const speech = useSpeechSynthesis(guidance.language);

  const ocrItems = visualAnalysis?.extractedText ?? [];
  const signItems = visualAnalysis?.detectedSigns ?? [];
  const arrowItems = visualAnalysis?.detectedArrows ?? [];
  const facilityItems = visualAnalysis?.detectedFacilities ?? [];
  const platformInfo = visualAnalysis?.platformInformation;
  const qualityInfo = visualAnalysis?.imageQuality;

  const fullExplanationSpeech = [
    guidance.summary,
    guidance.nextActions.length > 0
      ? `${t.aiGuidance.nextActionTitle}: ${guidance.nextActions.join('. ')}`
      : '',
    guidance.requiresStaffConfirmation ? t.aiGuidance.staffConfirmationAlert : '',
  ]
    .filter(Boolean)
    .join('. ');

  const extractedTranslationSpeech = ocrItems
    .map((item) => item.translatedText)
    .filter(Boolean)
    .join('. ');

  const handleLanguageSwitch = (lang: SupportedLanguage) => {
    setLanguage(lang);
    onChangeLanguageAndReanalyze?.(lang);
  };

  return (
    <div className="space-y-4">
      {/* Main Answer, Read Aloud & Language Bar */}
      <section className="rounded-2xl border-2 border-[#7C3AED]/25 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-[#7C3AED]" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">{t.aiGuidance.meaningTitle}</h2>
            {visualAnalysis?.detectedLanguage && (
              <StatusBadge tone="neutral">{visualAnalysis.detectedLanguage}</StatusBadge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                disabled={analyzing}
                onClick={() => handleLanguageSwitch(lang)}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                  preferences.language === lang
                    ? 'bg-[#7C3AED] text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t.languages[lang]}
              </button>
            ))}
          </div>
        </div>

        {/* Read Aloud Controls */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {speech.supported && speech.voiceAvailable ? (
            speech.speaking ? (
              <button
                type="button"
                onClick={speech.stop}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#EA4335] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.aiGuidance.stopVoice}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => speech.play(fullExplanationSpeech)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#7C3AED] bg-[#7C3AED]/8 px-3.5 py-1.5 text-xs font-semibold text-[#6D28D9] hover:bg-[#7C3AED]/15"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.visualNavigatorPage.listenExplanationBtn}</span>
                </button>
                {extractedTranslationSpeech && (
                  <button
                    type="button"
                    onClick={() => speech.play(extractedTranslationSpeech)}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#0F766E] bg-[#0F766E]/8 px-3.5 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-[#0F766E]/15"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t.visualNavigatorPage.listenTranslationBtn}</span>
                  </button>
                )}
              </>
            )
          ) : (
            <p className="text-xs text-slate-500">{t.aiGuidance.voiceUnavailable}</p>
          )}
        </div>

        {/* AI Image Quality Warning if Unclear/Blurry/Dark */}
        {qualityInfo && qualityInfo.assessment !== 'clear' && (
          <div className="mt-4 rounded-xl border border-[#FBBC05]/50 bg-[#FBBC05]/15 p-3.5 text-sm text-[#713F12]">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-bold">
                  {t.visualNavigatorPage.qualityWarningTitle} ({qualityInfo.assessment})
                </p>
                {qualityInfo.warnings.map((w) => (
                  <p key={w} className="text-xs">
                    • {w}
                  </p>
                ))}
                {qualityInfo.suggestions.length > 0 && (
                  <p className="text-xs font-semibold">
                    {qualityInfo.suggestions.join(' • ')}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <p className="mt-4 text-base leading-relaxed text-slate-900">{guidance.summary}</p>

        {/* Clarification prompt */}
        {guidance.clarificationQuestion && (
          <div className="mt-3 rounded-xl border border-[#4285F4]/35 bg-[#4285F4]/8 p-3.5 text-sm font-medium text-[#1E3A8A]">
            {guidance.clarificationQuestion}
          </div>
        )}

        {/* What I Can See & Next Actions */}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900">
                {t.visualNavigatorPage.whatISeeTitle}
              </h3>
            </div>
            {guidance.observations.length > 0 ? (
              <ul className="mt-2 space-y-1.5 text-sm text-slate-800">
                {guidance.observations.map((obs) => (
                  <li key={obs}>• {obs}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-slate-500">{t.aiGuidance.noObservations}</p>
            )}
          </div>

          <div className="rounded-xl border border-[#0F766E]/25 bg-[#0F766E]/6 p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900">{t.aiGuidance.nextActionTitle}</h3>
            </div>
            {guidance.nextActions.length > 0 ? (
              <ol className="mt-2 space-y-1.5 text-sm text-slate-800">
                {guidance.nextActions.map((act, idx) => (
                  <li key={`${act}-${idx}`} className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <span>{act}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-xs text-slate-500">{t.aiGuidance.noNextActions}</p>
            )}
          </div>
        </div>
      </section>

      {/* OCR: Text Detected & Translation */}
      {ocrItems.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900">
                {t.visualNavigatorPage.textDetectedTitle}
              </h3>
            </div>
            {visualAnalysis?.detectedLanguage && (
              <span className="text-xs font-medium text-slate-500">
                {t.visualNavigatorPage.detectedLangLabel}: {visualAnalysis.detectedLanguage}
              </span>
            )}
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {ocrItems.map((item, idx) => (
              <div
                key={`${item.originalText}-${idx}`}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {item.detectedLanguage}
                    {item.locationHint ? ` • ${item.locationHint}` : ''}
                  </span>
                  {item.uncertain && (
                    <StatusBadge tone="warning" showDot={false}>
                      {t.visualNavigatorPage.ocrUncertainBadge}
                    </StatusBadge>
                  )}
                </div>
                <p className="mt-1.5 font-mono text-sm font-bold text-slate-900">
                  {item.originalText}
                </p>
                <p className="mt-1 text-sm text-[#0F766E] font-medium">{item.translatedText}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Signs & Directional Arrows */}
      {(signItems.length > 0 || arrowItems.length > 0) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          {signItems.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t.visualNavigatorPage.signsIdentifiedTitle}
              </h3>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {signItems.map((sign, idx) => (
                  <div
                    key={`${sign.title}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <p className="text-xs font-bold uppercase text-[#7C3AED]">{sign.category}</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">{sign.title}</p>
                    {sign.rawText && (
                      <p className="mt-0.5 font-mono text-xs text-slate-600">{sign.rawText}</p>
                    )}
                    <p className="mt-1 text-xs text-slate-700">{sign.meaning}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {arrowItems.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t.visualNavigatorPage.directionInfoTitle}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {t.visualNavigatorPage.arrowCautionNote}
              </p>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {arrowItems.map((arrow, idx) => {
                  const Icon = getArrowIcon(arrow.direction);
                  return (
                    <div
                      key={`${arrow.direction}-${idx}`}
                      className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7C3AED]/12 text-[#6D28D9]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold uppercase text-slate-900">
                            {arrow.direction}
                          </span>
                          <StatusBadge
                            tone={arrow.clarity === 'clear' ? 'ready' : 'warning'}
                            showDot={false}
                          >
                            {arrow.clarity}
                          </StatusBadge>
                        </div>
                        {arrow.associatedText && (
                          <p className="mt-0.5 text-sm font-semibold text-slate-900">
                            {arrow.associatedText}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs text-slate-600">{arrow.evidence}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Platform, Line & Facility Recognition */}
      {(platformInfo?.detectedStationName ||
        platformInfo?.detectedLine ||
        (platformInfo?.platformNumbers.length ?? 0) > 0 ||
        facilityItems.length > 0) && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          {platformInfo &&
            (platformInfo.detectedStationName ||
              platformInfo.detectedLine ||
              platformInfo.platformNumbers.length > 0) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    {t.visualNavigatorPage.platformInfoTitle}
                  </h3>
                  <StatusBadge
                    tone={
                      platformInfo.datasetVerificationStatus === 'verified_match'
                        ? 'ready'
                        : platformInfo.datasetVerificationStatus === 'conflict_warning'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {platformInfo.datasetVerificationStatus}
                  </StatusBadge>
                </div>

                <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-slate-800">
                  {platformInfo.detectedStationName && (
                    <span className="rounded-lg bg-white px-2.5 py-1 border border-slate-200">
                      Station: {platformInfo.detectedStationName}
                    </span>
                  )}
                  {platformInfo.detectedLine && (
                    <span className="rounded-lg bg-white px-2.5 py-1 border border-slate-200">
                      Line: {platformInfo.detectedLine}
                    </span>
                  )}
                  {platformInfo.platformNumbers.map((pf) => (
                    <span
                      key={pf}
                      className="rounded-lg bg-[#7C3AED] px-2.5 py-1 text-white"
                    >
                      {pf}
                    </span>
                  ))}
                </div>

                {platformInfo.datasetWarning && (
                  <p className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
                    {platformInfo.datasetWarning}
                  </p>
                )}
              </div>
            )}

          {facilityItems.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t.visualNavigatorPage.facilitiesTitle}
              </h3>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {facilityItems.map((fac, idx) => (
                  <div
                    key={`${fac.facilityType}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-sm font-bold text-slate-900">{fac.name}</span>
                      <StatusBadge
                        tone={
                          fac.recognitionStatus === 'verified_station_data'
                            ? 'ready'
                            : fac.recognitionStatus === 'visually_observed'
                              ? 'ai'
                              : 'warning'
                        }
                        showDot={false}
                      >
                        {t.visualNavigatorPage.facilityStatusLabels[fac.recognitionStatus]}
                      </StatusBadge>
                    </div>
                    {fac.extractedSignText && (
                      <p className="mt-1 font-mono text-xs text-slate-600">
                        “{fac.extractedSignText}”
                      </p>
                    )}
                    <p className="mt-1 text-xs text-slate-700">{fac.explanation}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{fac.visualEvidence}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Accessibility, Unconfirmed Info & Evidence */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        {guidance.accessibilityNotes.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center gap-2">
              <Accessibility className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900">{t.aiGuidance.accessibilityTitle}</h3>
            </div>
            <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-slate-700">
              {guidance.accessibilityNotes.map((n) => (
                <li key={n}>• {n}</li>
              ))}
            </ul>
          </div>
        )}

        {(guidance.unknownInformation.length > 0 || guidance.requiresStaffConfirmation) && (
          <div className="rounded-xl border border-[#FBBC05]/45 bg-[#FBBC05]/12 p-3.5 text-xs text-[#713F12]">
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.aiGuidance.confirmationTitle}</span>
            </div>
            {guidance.requiresStaffConfirmation && (
              <p className="mt-1 font-semibold">{t.aiGuidance.staffConfirmationAlert}</p>
            )}
            {guidance.unknownInformation.length > 0 && (
              <ul className="mt-1.5 space-y-1">
                {guidance.unknownInformation.map((u) => (
                  <li key={u}>• {u}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {guidance.evidence.map((ev, idx) => (
            <div
              key={`${ev.category}-${idx}`}
              className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
            >
              <StatusBadge tone={EVIDENCE_TONE[ev.category]} showDot={false}>
                {t.aiGuidance.evidenceLabels[ev.category]}
              </StatusBadge>
              <span className="text-slate-700">{ev.detail}</span>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-slate-500">
          {t.aiGuidance.metaModelLabel}: {meta.model} • {t.aiGuidance.metaLatencyLabel}:{' '}
          {meta.latencyMs} ms
        </p>
      </section>
    </div>
  );
}
