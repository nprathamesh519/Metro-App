import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  ChevronDown,
  Loader2,
  Mic,
  RefreshCw,
  Send,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { JOURNEY_STAGES } from '@shared/preferences';
import type {
  AiApiResponse,
  ConversationHistoryTurn,
  JourneyStage,
  PassengerMobilityContext,
} from '@shared/types';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { AiGuidanceCards } from '@/components/AiGuidanceCards';
import { CameraCaptureModal } from '@/components/CameraCaptureModal';
import { OfflineAiNotice } from '@/components/OfflineAiNotice';
import {
  prepareImageForUpload,
  type PreparedImagePayload,
} from '@/utils/imageCompression';

export function VisualNavigatorPage() {
  const { preferences, journeyDraft, buildMobilityContext, t } = usePreferences();
  const { isOnline, capabilities } = useCapabilities();
  const speechRec = useSpeechRecognition(preferences.language);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [voiceTarget, setVoiceTarget] = useState<'question' | 'followup' | null>(null);
  const [preparedImage, setPreparedImage] = useState<PreparedImagePayload | null>(null);
  const [question, setQuestion] = useState('');
  const [followUpQuestion, setFollowUpQuestion] = useState('');
  const [journeyStage, setJourneyStage] = useState<JourneyStage>('concourse');
  const [currentStation, setCurrentStation] = useState('');

  const [preparingImage, setPreparingImage] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiApiResponse | null>(null);
  const [history, setHistory] = useState<ConversationHistoryTurn[]>([]);
  const [lastSubmittedQuestion, setLastSubmittedQuestion] = useState<string | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (preparedImage?.previewUrl) {
        URL.revokeObjectURL(preparedImage.previewUrl);
      }
      abortRef.current?.abort();
    };
  }, [preparedImage]);

  const buildContext = (): PassengerMobilityContext =>
    buildMobilityContext({
      journeyStage,
      currentStation: currentStation.trim() || journeyDraft?.currentStation,
    });

  const processImageFile = async (file: File) => {
    setError(null);
    setPreparingImage(true);
    try {
      const next = await prepareImageForUpload(file);
      if (preparedImage?.previewUrl) {
        URL.revokeObjectURL(preparedImage.previewUrl);
      }
      setPreparedImage(next);
      setResult(null);
      setHistory([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setPreparingImage(false);
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    await processImageFile(file);
  };

  const handleVoiceQuestion = (target: 'question' | 'followup') => {
    if (speechRec.listening) {
      speechRec.stopListening();
      setVoiceTarget(null);
      return;
    }
    setError(null);
    setVoiceTarget(target);
    speechRec.startListening(
      (transcript) => {
        setVoiceTarget(null);
        if (target === 'question') {
          setQuestion(transcript);
        } else {
          setFollowUpQuestion(transcript);
        }
      },
      (code) => {
        setVoiceTarget(null);
        if (code === 'unsupported') {
          setError(t.voiceSearch.unsupportedError);
        } else if (code === 'not-allowed' || code === 'service-not-allowed') {
          setError(t.voiceSearch.micDeniedError);
        }
      },
    );
  };

  const handleRemoveImage = () => {
    abortRef.current?.abort();
    if (preparedImage?.previewUrl) {
      URL.revokeObjectURL(preparedImage.previewUrl);
    }
    setPreparedImage(null);
    setResult(null);
    setHistory([]);
    setError(null);
  };

  const runAnalysis = async (promptText?: string, isFollowUp = false) => {
    if (!preparedImage) {
      setError(t.visualNavigatorPage.noImageSelectedError);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const cleanQuestion = promptText?.trim() || undefined;
    setLastSubmittedQuestion(cleanQuestion);
    setAnalyzing(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          image: {
            mimeType: preparedImage.mimeType,
            dataBase64: preparedImage.dataBase64,
          },
          question: cleanQuestion,
          context: buildContext(),
          history: isFollowUp ? history.slice(-6) : [],
        }),
      });

      const body = (await res.json()) as AiApiResponse & {
        error?: { message?: string };
      };

      if (!res.ok) {
        throw new Error(body.error?.message || `Request failed (${res.status})`);
      }

      setResult(body);
      const userTurnText = cleanQuestion || 'Analyze this transit image.';
      const nextHistory: ConversationHistoryTurn[] = [
        ...(isFollowUp ? history : []),
        { role: 'user', text: userTurnText },
        { role: 'assistant', text: body.guidance.summary },
      ];
      setHistory(nextHistory.slice(-6));
      if (isFollowUp) {
        setFollowUpQuestion('');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError(t.visualNavigatorPage.cancelledMessage);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to analyze image.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t.visualNavigatorPage.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.visualNavigatorPage.subtitle}</p>
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
          <span>{t.visualNavigatorPage.privacyNote}</span>
        </p>
      </section>

      <OfflineAiNotice />

      {capabilities && !capabilities.gemini.configured && (
        <section
          role="status"
          className="rounded-2xl border border-[#FBBC05]/50 bg-[#FBBC05]/12 p-4 text-sm text-[#713F12]"
        >
          {t.visualNavigatorPage.unconfiguredNotice}
        </section>
      )}

      {/* Clean Upload & Question Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={handleFileChange}
          className="sr-only"
          aria-label={t.visualNavigatorPage.capturePhotoBtn}
        />
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="sr-only"
          aria-label={t.visualNavigatorPage.uploadImageBtn}
        />

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={preparingImage || analyzing}
            onClick={() => setCameraOpen(true)}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] disabled:opacity-60"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>
              {preparedImage
                ? t.visualNavigatorPage.replaceImageBtn
                : t.visualNavigatorPage.capturePhotoBtn}
            </span>
          </button>

          <button
            type="button"
            disabled={preparingImage || analyzing}
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{t.visualNavigatorPage.uploadImageBtn}</span>
          </button>

          {preparedImage && (
            <button
              type="button"
              disabled={analyzing}
              onClick={handleRemoveImage}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-[#991B1B] hover:bg-red-100 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.visualNavigatorPage.removeImageBtn}</span>
            </button>
          )}
        </div>

        <p className="mt-2 text-xs text-slate-500">{t.visualNavigatorPage.supportedFormatsHint}</p>

        {preparedImage && (
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <img
              src={preparedImage.previewUrl}
              alt={t.visualNavigatorPage.previewAlt}
              className="max-h-64 w-full object-contain bg-slate-900/5"
            />
            <div className="border-t border-slate-200 px-3.5 py-1.5 text-xs text-slate-600">
              <span className="truncate font-medium">{preparedImage.fileName}</span>
            </div>
          </div>
        )}

        <div className="mt-4">
          <label htmlFor="vision-question" className="block text-sm font-semibold text-slate-800">
            {t.visualNavigatorPage.questionLabel}
          </label>
          <div className="mt-1 flex items-center gap-2">
            <input
              id="vision-question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t.visualNavigatorPage.questionPlaceholder}
              className="min-h-[46px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
            <button
              type="button"
              onClick={() => handleVoiceQuestion('question')}
              aria-label={t.voiceSearch.speakStationBtn}
              title={t.voiceSearch.speakStationBtn}
              className={`inline-flex h-[46px] shrink-0 items-center gap-1.5 rounded-xl border-2 px-3.5 text-xs font-bold transition-colors ${
                speechRec.listening && voiceTarget === 'question'
                  ? 'border-[#EA4335] bg-[#EA4335] text-white animate-pulse'
                  : 'border-[#0F766E]/40 bg-[#0F766E]/8 text-[#0F766E] hover:bg-[#0F766E]/15'
              }`}
            >
              {speechRec.listening && voiceTarget === 'question' ? (
                <Square className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{t.voiceSearch.speakStationBtn}</span>
            </button>
          </div>
        </div>

        {/* Optional Trip Context collapsed to keep UI uncluttered */}
        <details className="group mt-3 rounded-xl border border-slate-200 bg-slate-50/70">
          <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between px-3.5 py-2 text-xs font-semibold text-slate-700">
            <span>
              {t.visualNavigatorPage.journeyStageLabel}: {t.journeyStages[journeyStage]}
            </span>
            <ChevronDown
              className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="grid gap-3 border-t border-slate-200 p-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="vision-stage" className="block text-xs font-medium text-slate-700">
                {t.visualNavigatorPage.journeyStageLabel}
              </label>
              <select
                id="vision-stage"
                value={journeyStage}
                onChange={(e) => setJourneyStage(e.target.value as JourneyStage)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {JOURNEY_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {t.journeyStages[stage]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="vision-station" className="block text-xs font-medium text-slate-700">
                {t.visualNavigatorPage.currentStationLabel}
              </label>
              <input
                id="vision-station"
                type="text"
                value={currentStation}
                onChange={(e) => setCurrentStation(e.target.value)}
                placeholder={t.visualNavigatorPage.currentStationPlaceholder}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>
        </details>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!isOnline || !preparedImage || preparingImage || analyzing}
            onClick={() => void runAnalysis(question, false)}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#4285F4] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {analyzing ? t.visualNavigatorPage.analyzingBtn : t.visualNavigatorPage.analyzeBtn}
            </span>
          </button>

          {analyzing && (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>{t.visualNavigatorPage.cancelBtn}</span>
            </button>
          )}
        </div>
      </section>

      {error && (
        <section
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EA4335]/40 bg-[#EA4335]/10 p-4 text-sm text-[#991B1B]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          {preparedImage && !analyzing && (
            <button
              type="button"
              onClick={() => void runAnalysis(lastSubmittedQuestion, history.length > 0)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-red-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.visualNavigatorPage.retryBtn}</span>
            </button>
          )}
        </section>
      )}

      {result && (
        <div className="space-y-5">
          <AiGuidanceCards response={result} />

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (followUpQuestion.trim()) {
                  void runAnalysis(followUpQuestion, true);
                }
              }}
              className="space-y-3"
            >
              <label htmlFor="vision-followup" className="block text-sm font-semibold text-slate-900">
                {t.visualNavigatorPage.followUpTitle}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex flex-1 items-center gap-2">
                  <input
                    id="vision-followup"
                    type="text"
                    value={followUpQuestion}
                    onChange={(e) => setFollowUpQuestion(e.target.value)}
                    placeholder={t.visualNavigatorPage.followUpPlaceholder}
                    className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => handleVoiceQuestion('followup')}
                    aria-label={t.voiceSearch.speakStationBtn}
                    className={`inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border-2 transition-colors ${
                      speechRec.listening && voiceTarget === 'followup'
                        ? 'border-[#EA4335] bg-[#EA4335] text-white animate-pulse'
                        : 'border-[#0F766E]/40 bg-[#0F766E]/8 text-[#0F766E]'
                    }`}
                  >
                    {speechRec.listening && voiceTarget === 'followup' ? (
                      <Square className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Mic className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={!followUpQuestion.trim() || analyzing}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{t.visualNavigatorPage.followUpBtn}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <CameraCaptureModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCaptureFile={(file) => void processImageFile(file)}
        onFallbackFilePicker={() => cameraInputRef.current?.click()}
      />
    </div>
  );
}
