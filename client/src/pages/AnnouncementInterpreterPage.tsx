import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Mic,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { AnnouncementAiResponse } from '@shared/types';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { OfflineAiNotice } from '@/components/OfflineAiNotice';
import { StatusBadge } from '@/components/StatusBadge';
import {
  getPreferredRecorderMimeType,
  prepareAudioForUpload,
  type PreparedAudioPayload,
} from '@/utils/audioRecording';
import { formatBytes } from '@/utils/imageCompression';
import { parseApiJsonSafely } from '@/utils/safeApiResponse';
import {
  readLastAudioSummary,
  saveLastAudioSummary,
  type SavedAudioTranscriptRecord,
} from '@/utils/offlineStorage';

const MAX_RECORD_SECONDS = 45;

export function AnnouncementInterpreterPage() {
  const { preferences, buildMobilityContext, t } = usePreferences();
  const { isOnline, capabilities } = useCapabilities();
  const speech = useSpeechSynthesis(preferences.language, {
    ratePreference: preferences.speechRate ?? 'normal',
  });
  const highVisualAlert = Boolean(preferences.hearingImpaired || preferences.visualAlerts);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [recording, setRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [lastSavedSummary, setLastSavedSummary] = useState<SavedAudioTranscriptRecord | null>(() =>
    readLastAudioSummary(),
  );
  const [preparedAudio, setPreparedAudio] = useState<PreparedAudioPayload | null>(null);
  const [question, setQuestion] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnnouncementAiResponse | null>(null);

  const mediaRecorderSupported =
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  const stopActiveRecorder = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setRecording(false);
  };

  useEffect(() => {
    return () => {
      stopActiveRecorder();
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (preparedAudio?.previewUrl) {
        URL.revokeObjectURL(preparedAudio.previewUrl);
      }
    };
  }, [preparedAudio?.previewUrl]);

  const handleStartRecording = async () => {
    if (!mediaRecorderSupported) {
      setError(t.audioPage.micUnsupportedError);
      return;
    }

    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferredMime = getPreferredRecorderMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const rawMime = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: rawMime });
        chunksRef.current = [];
        try {
          const prepared = await prepareAudioForUpload(blob, rawMime);
          if (preparedAudio?.previewUrl) {
            URL.revokeObjectURL(preparedAudio.previewUrl);
          }
          setPreparedAudio(prepared);
          setResult(null);
        } catch (err) {
          setError(err instanceof Error ? err.message : t.audioPage.processingError);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setElapsedSeconds(0);

      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORD_SECONDS) {
            stopActiveRecorder();
          }
          return next;
        });
      }, 1000);
    } catch (err) {
      stopActiveRecorder();
      if (
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
      ) {
        setError(t.audioPage.micDeniedError);
      } else if (err instanceof DOMException && err.name === 'NotFoundError') {
        setError(t.audioPage.micNotFoundError);
      } else {
        setError(t.audioPage.micDeniedError);
      }
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    setError(null);
    try {
      const prepared = await prepareAudioForUpload(file);
      if (preparedAudio?.previewUrl) {
        URL.revokeObjectURL(preparedAudio.previewUrl);
      }
      setPreparedAudio(prepared);
      setResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.audioPage.processingError);
    }
  };

  const handleClearAudio = () => {
    stopActiveRecorder();
    abortRef.current?.abort();
    if (preparedAudio?.previewUrl) {
      URL.revokeObjectURL(preparedAudio.previewUrl);
    }
    setPreparedAudio(null);
    setResult(null);
    setError(null);
  };

  const runAnalysis = async () => {
    if (!preparedAudio) {
      setError(t.audioPage.noAudioError);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAnalyzing(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          audio: {
            mimeType: preparedAudio.mimeType,
            dataBase64: preparedAudio.dataBase64,
          },
          question: question.trim() || undefined,
          context: buildMobilityContext({ journeyStage: 'platform' }),
        }),
      });
      const body = await parseApiJsonSafely<AnnouncementAiResponse>(
        res,
        `Audio analysis failed (${res.status}).`,
      );
      setResult(body);
      saveLastAudioSummary(body.announcement);
      setLastSavedSummary(readLastAudioSummary());
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError(t.audioPage.cancelledMessage);
      } else {
        setError(err instanceof Error ? err.message : t.audioPage.processingError);
      }
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t.audioPage.title}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.audioPage.subtitle}</p>
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
          <span>{t.audioPage.privacyNote}</span>
        </p>
      </section>

      <OfflineAiNotice reason={t.audioPage.offlineReason} />

      {!isOnline && !result && lastSavedSummary && (
        <section
          aria-label={t.audioPage.lastSavedSummaryTitle}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {t.audioPage.lastSavedSummaryTitle}
          </p>
          <p className="mt-2 text-base font-bold text-slate-900">
            {lastSavedSummary.translatedSummary}
          </p>
          <p className="mt-1.5 text-xs text-slate-600">
            {lastSavedSummary.transcriptOrSummary}
          </p>
          {lastSavedSummary.recommendedNextAction.length > 0 && (
            <ul className="mt-2.5 list-disc space-y-1 pl-4 text-xs font-medium text-slate-800">
              {lastSavedSummary.recommendedNextAction.map((action, idx) => (
                <li key={idx}>{action}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {capabilities && !capabilities.gemini.configured && (
        <section
          role="status"
          className="rounded-2xl border border-[#FBBC05]/50 bg-[#FBBC05]/12 p-4 text-sm text-[#713F12]"
        >
          {t.visualNavigatorPage.unconfiguredNotice}
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFileChange}
          className="sr-only"
          aria-label={t.audioPage.uploadAudioBtn}
        />

        <div className="flex flex-wrap gap-3">
          {!recording ? (
            <button
              type="button"
              disabled={!mediaRecorderSupported || analyzing}
              onClick={handleStartRecording}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] disabled:opacity-50"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>{t.audioPage.recordBtn}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopActiveRecorder}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#EA4335] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              <span>
                {t.audioPage.stopRecordBtn} ({elapsedSeconds}s / {MAX_RECORD_SECONDS}s)
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={recording || analyzing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{t.audioPage.uploadAudioBtn}</span>
          </button>

          {preparedAudio && (
            <button
              type="button"
              disabled={analyzing || recording}
              onClick={handleClearAudio}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#EA4335]/35 bg-white px-4 py-2.5 text-sm font-semibold text-[#991B1B] hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.audioPage.removeAudioBtn}</span>
            </button>
          )}
        </div>

        <p className="mt-2.5 text-xs text-slate-500">{t.audioPage.supportedFormatsHint}</p>

        {preparedAudio && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">{preparedAudio.fileName}</span>
              <span>
                {preparedAudio.mimeType} • {formatBytes(preparedAudio.bytes)}
              </span>
            </div>
            <audio
              controls
              src={preparedAudio.previewUrl}
              className="mt-3 w-full"
              aria-label={t.audioPage.previewLabel}
            />
          </div>
        )}

        <div className="mt-4">
          <label htmlFor="audio-question" className="block text-sm font-semibold text-slate-800">
            {t.audioPage.questionLabel}
          </label>
          <input
            id="audio-question"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t.audioPage.questionPlaceholder}
            maxLength={400}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!isOnline || !preparedAudio || analyzing || recording}
            onClick={() => void runAnalysis()}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#4285F4] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
          >
            {analyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{analyzing ? t.audioPage.analyzingBtn : t.audioPage.analyzeBtn}</span>
          </button>

          {analyzing && (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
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
          {preparedAudio && isOnline && (
            <button
              type="button"
              onClick={() => void runAnalysis()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#EA4335]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#991B1B]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.visualNavigatorPage.retryBtn}</span>
            </button>
          )}
        </section>
      )}

      {result && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  tone={result.announcement.clarity === 'clear' ? 'ready' : 'warning'}
                >
                  {t.audioPage.clarityLabels[result.announcement.clarity]}
                </StatusBadge>
                <span className="text-xs font-medium text-slate-600">
                  {t.audioPage.heardLanguageLabel}: {result.announcement.heardAudioLanguage}
                </span>
              </div>

              {speech.supported && speech.voiceAvailable ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {!speech.speaking ? (
                    <button
                      type="button"
                      onClick={() =>
                        speech.play(
                          `${result.announcement.translatedSummary}. ${result.announcement.recommendedNextAction.join('. ')}`,
                        )
                      }
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#7C3AED] bg-[#7C3AED]/8 px-3.5 py-2 text-xs font-semibold text-[#7C3AED]"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t.aiGuidance.playVoice}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={speech.paused ? speech.resume : speech.pause}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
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
                        <span>{t.aiGuidance.stopVoice}</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      speech.repeat(
                        `${result.announcement.translatedSummary}. ${result.announcement.recommendedNextAction.join('. ')}`,
                      )
                    }
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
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

            {highVisualAlert && (
              <div
                role="status"
                className="mt-4 rounded-xl border-2 border-[#7C3AED] bg-[#7C3AED]/10 p-3.5 text-sm font-bold text-slate-900"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#7C3AED]" aria-hidden="true" />
                  <span>{t.audioPage.visualAlertBanner}</span>
                </div>
                {result.announcement.mentionedStationsOrPlatforms.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {result.announcement.mentionedStationsOrPlatforms.map((item) => (
                      <span
                        key={item}
                        className="rounded-lg border border-[#7C3AED] bg-white px-2.5 py-1 text-xs font-bold text-[#7C3AED]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {result.announcement.clarificationPrompt && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FBBC05]/50 bg-[#FBBC05]/15 p-3.5 text-sm text-[#713F12]">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-bold">{t.audioPage.unclearWarningTitle}</p>
                  <p className="mt-0.5">{result.announcement.clarificationPrompt}</p>
                </div>
              </div>
            )}

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h2 className="text-sm font-bold text-slate-900">{t.audioPage.transcriptTitle}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                  {result.announcement.transcriptOrSummary}
                </p>
              </div>

              <div className="rounded-xl border border-[#0F766E]/25 bg-[#0F766E]/6 p-4">
                <h2 className="text-sm font-bold text-[#0F766E]">{t.audioPage.translationTitle}</h2>
                <p className="mt-1.5 text-base font-medium leading-relaxed text-slate-900">
                  {result.announcement.translatedSummary}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="text-sm font-bold text-slate-900">{t.audioPage.nextActionTitle}</h2>
              <ol className="mt-2 space-y-1.5 text-sm text-slate-800">
                {result.announcement.recommendedNextAction.map((action, idx) => (
                  <li key={`${action}-${idx}`} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]"
                      aria-hidden="true"
                    />
                    <span>{action}</span>
                  </li>
                ))}
              </ol>
            </div>

            {result.announcement.unclearOrUnconfirmedDetails.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                <p className="font-bold">{t.audioPage.needsConfirmationTitle}</p>
                <ul className="mt-1.5 space-y-1">
                  {result.announcement.unclearOrUnconfirmedDetails.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mt-4 text-xs text-slate-500">
              {t.aiGuidance.metaModelLabel}: {result.meta.model} • {t.aiGuidance.metaLatencyLabel}:{' '}
              {result.meta.latencyMs} ms
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
