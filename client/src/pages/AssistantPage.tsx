import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  ChevronDown,
  FileAudio,
  ImagePlus,
  Loader2,
  Mic,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { JOURNEY_STAGES } from '@shared/preferences';
import type {
  AiApiResponse,
  ConversationHistoryTurn,
  JourneyStage,
  PassengerMobilityContext,
  SupportedLanguage,
} from '@shared/types';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { AgenticResponseCard } from '@/components/AgenticResponseCard';
import { OfflineAiNotice } from '@/components/OfflineAiNotice';
import { prepareAudioForUpload, type PreparedAudioPayload } from '@/utils/audioRecording';
import { prepareImageForUpload, type PreparedImagePayload } from '@/utils/imageCompression';
import { parseApiJsonSafely } from '@/utils/safeApiResponse';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  hasImage?: boolean;
  hasAudio?: boolean;
  response?: AiApiResponse;
}

const SESSION_CHAT_STORAGE_KEY = 'metromitra.assistantSession.v1';

const STARTER_PROMPTS: Record<SupportedLanguage, string[]> = {
  en: [
    'I am at Vanaz station. I use a wheelchair and want to go to Ramwadi.',
    'Does District Court station have lifts?',
    'I missed my stop at Shivaji Nagar, help me reach Swargate.',
    'Is Range Hill station open right now?',
  ],
  mr: [
    'मी वनाझ स्थानकात आहे. मला रामवाडीला जायचे आहे.',
    'जिल्हा न्यायालय स्थानकात लिफ्ट आहे का?',
    'माझे शिवाजीनगर स्थानक सुटले, स्वारगेटला कसे जाऊ?',
    'रेंज हिल स्थानक सध्या सुरू आहे का?',
  ],
  hi: [
    'मैं वनाज़ स्टेशन पर हूँ और रामवाड़ी जाना चाहता हूँ।',
    'ज़िला न्यायालय स्टेशन पर लिफ़्ट है क्या?',
    'मेरा शिवाजीनगर स्टॉप छूट गया, स्वारगेट कैसे पहुँचें?',
    'क्या रेंज हिल स्टेशन अभी खुला है?',
  ],
};

function loadSessionTurns(): ChatTurn[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(SESSION_CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatTurn[];
    return Array.isArray(parsed) ? parsed.slice(-16) : [];
  } catch {
    return [];
  }
}

export function AssistantPage() {
  const { preferences, journeyDraft, buildMobilityContext, t } = usePreferences();
  const { isOnline, capabilities } = useCapabilities();
  const speechRec = useSpeechRecognition(preferences.language);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [turns, setTurns] = useState<ChatTurn[]>(() => loadSessionTurns());
  const [message, setMessage] = useState('');
  const [attachment, setAttachment] = useState<PreparedImagePayload | null>(null);
  const [audioAttachment, setAudioAttachment] = useState<PreparedAudioPayload | null>(null);
  const [journeyStage, setJourneyStage] = useState<JourneyStage>(
    journeyDraft?.journeyStage ?? 'pre_trip',
  );
  const [currentStation, setCurrentStation] = useState(journeyDraft?.currentStation ?? '');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<{
    message: string;
    image?: PreparedImagePayload | null;
    audio?: PreparedAudioPayload | null;
  } | null>(null);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(SESSION_CHAT_STORAGE_KEY, JSON.stringify(turns.slice(-16)));
    } catch {
      // Ignore sessionStorage failures safely
    }
  }, [turns]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (attachment?.previewUrl) {
        URL.revokeObjectURL(attachment.previewUrl);
      }
    };
  }, [attachment?.previewUrl]);

  useEffect(() => {
    return () => {
      if (audioAttachment?.previewUrl) {
        URL.revokeObjectURL(audioAttachment.previewUrl);
      }
    };
  }, [audioAttachment?.previewUrl]);

  const buildContext = (): PassengerMobilityContext =>
    buildMobilityContext({
      journeyStage,
      currentStation: currentStation.trim() || journeyDraft?.currentStation,
    });

  const handleAttachFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    try {
      const prepared = await prepareImageForUpload(file);
      if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
      setAttachment(prepared);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image attachment.');
    }
  };

  const handleAttachAudio = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    try {
      const prepared = await prepareAudioForUpload(file);
      if (audioAttachment?.previewUrl) URL.revokeObjectURL(audioAttachment.previewUrl);
      setAudioAttachment(prepared);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process audio attachment.');
    }
  };

  const clearAttachment = () => {
    if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
    setAttachment(null);
  };

  const clearAudioAttachment = () => {
    if (audioAttachment?.previewUrl) URL.revokeObjectURL(audioAttachment.previewUrl);
    setAudioAttachment(null);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    clearAttachment();
    clearAudioAttachment();
    setTurns([]);
    setMessage('');
    setError(null);
    setLastPayload(null);
    try {
      window.sessionStorage.removeItem(SESSION_CHAT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const submitMessage = async (
    textToSend: string,
    attachedImage: PreparedImagePayload | null,
    attachedAudio: PreparedAudioPayload | null,
    appendUserTurn: boolean,
  ) => {
    const cleanText = textToSend.trim();
    if (!cleanText) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLastPayload({ message: cleanText, image: attachedImage, audio: attachedAudio });
    setSending(true);
    setError(null);

    const historySnapshot: ConversationHistoryTurn[] = turns.slice(-8).map((turn) => ({
      role: turn.role,
      text: turn.role === 'assistant' && turn.response ? turn.response.guidance.summary : turn.text,
    }));

    if (appendUserTurn) {
      setTurns((prev) => [
        ...prev,
        {
          id: `${Date.now()}-user`,
          role: 'user',
          text: cleanText,
          hasImage: Boolean(attachedImage),
          hasAudio: Boolean(attachedAudio),
        },
      ]);
      setMessage('');
      clearAttachment();
      clearAudioAttachment();
    }

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: cleanText,
          ...(attachedImage
            ? {
                image: {
                  mimeType: attachedImage.mimeType,
                  dataBase64: attachedImage.dataBase64,
                },
              }
            : {}),
          ...(attachedAudio
            ? {
                audio: {
                  mimeType: attachedAudio.mimeType,
                  dataBase64: attachedAudio.dataBase64,
                },
              }
            : {}),
          context: buildContext(),
          history: historySnapshot,
        }),
      });

      const body = await parseApiJsonSafely<AiApiResponse>(
        res,
        `Request failed (${res.status})`,
      );

      setTurns((prev) => [
        ...prev,
        {
          id: `${Date.now()}-assistant`,
          role: 'assistant',
          text: body.guidance.summary,
          response: body,
        },
      ]);
      setLastPayload(null);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError(t.assistantPage.cancelledMessage);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to reach MetroMitra AI.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Collapsible Journey Context */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#7C3AED]/10 px-3 py-1 text-xs font-semibold text-[#7C3AED]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.assistantPage.badge}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {t.assistantPage.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{t.assistantPage.subtitle}</p>
          </div>

          {turns.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.assistantPage.resetConversationBtn}</span>
            </button>
          )}
        </div>

        {/* Collapsible Context Details */}
        <details className="group mt-4 rounded-xl border border-slate-200 bg-slate-50/70">
          <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2 text-xs font-medium text-slate-700">
            <span className="truncate">
              <span className="font-semibold text-[#7C3AED]">
                {t.profiles[preferences.profile].label}
              </span>{' '}
              • {t.languages[preferences.language]}
              {journeyDraft?.origin || journeyDraft?.destination
                ? ` • ${journeyDraft.origin || '—'} → ${journeyDraft.destination || '—'}`
                : ''}
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>

          <div className="grid gap-3 border-t border-slate-200 p-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="assistant-stage" className="block text-xs font-medium text-slate-700">
                {t.assistantPage.journeyStageLabel}
              </label>
              <select
                id="assistant-stage"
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
              <label
                htmlFor="assistant-station"
                className="block text-xs font-medium text-slate-700"
              >
                {t.assistantPage.currentStationLabel}
              </label>
              <input
                id="assistant-station"
                type="text"
                value={currentStation}
                onChange={(e) => setCurrentStation(e.target.value)}
                placeholder={t.assistantPage.currentStationPlaceholder}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>
        </details>
      </section>

      <OfflineAiNotice />

      {capabilities && !capabilities.gemini.configured && (
        <section
          role="status"
          className="rounded-2xl border border-[#FBBC05]/50 bg-[#FBBC05]/12 p-4 text-sm text-[#713F12]"
        >
          {t.assistantPage.unconfiguredNotice}
        </section>
      )}

      {/* Conversation or Suggested Questions */}
      <div className="space-y-4">
        {turns.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xs sm:p-6">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#7C3AED]/10 text-[#7C3AED]">
              <Bot className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-2.5 text-base font-bold text-slate-900">
              {t.assistantPage.emptyStateTitle}
            </h2>
            <p className="mx-auto mt-1 max-w-lg text-sm text-slate-600">
              {t.assistantPage.emptyStateBody}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {STARTER_PROMPTS[preferences.language].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={!isOnline || sending}
                  onClick={() => void submitMessage(prompt, null, null, true)}
                  className="min-h-[40px] rounded-xl border border-[#7C3AED]/30 bg-[#7C3AED]/6 px-3.5 py-2 text-left text-xs font-semibold text-[#7C3AED] transition-colors hover:bg-[#7C3AED]/12 disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </section>
        ) : (
          turns.map((turn) =>
            turn.role === 'user' ? (
              <div key={turn.id} className="flex justify-end">
                <div className="max-w-2xl rounded-2xl bg-[#7C3AED] px-4 py-3 text-sm text-white shadow-xs">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-purple-100">
                    {t.assistantPage.youLabel}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">{turn.text}</p>
                  {(turn.hasImage || turn.hasAudio) && (
                    <p className="mt-1.5 text-[11px] text-purple-100">
                      {[
                        turn.hasImage ? `[${t.assistantPage.attachImageBtn}]` : '',
                        turn.hasAudio ? `[${t.assistantPage.attachAudioBtn}]` : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div key={turn.id} className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t.assistantPage.assistantLabel}
                </p>
                {turn.response ? (
                  <AgenticResponseCard response={turn.response} />
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
                    {turn.text}
                  </div>
                )}
              </div>
            ),
          )
        )}

        {/* Genuine active execution indicator (no fake statuses) */}
        {sending && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-3 rounded-2xl border border-[#7C3AED]/25 bg-[#7C3AED]/6 px-4 py-3 text-sm font-medium text-[#5B21B6]"
          >
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#7C3AED]" aria-hidden="true" />
            <span>{t.assistantPage.activeStatusMessage}</span>
          </div>
        )}
      </div>

      {/* Error Banner with Retry & Deterministic Planner/Recovery Links */}
      {error && (
        <section
          role="alert"
          className="space-y-3 rounded-2xl border border-[#EA4335]/40 bg-[#EA4335]/10 p-4 text-sm text-[#991B1B]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            {lastPayload && !sending && (
              <button
                type="button"
                onClick={() =>
                  void submitMessage(
                    lastPayload.message,
                    lastPayload.image ?? null,
                    lastPayload.audio ?? null,
                    false,
                  )
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-red-50"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.assistantPage.retryBtn}</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/journey-planner"
              className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              {t.assistantPage.openPlannerFallback}
            </Link>
            <Link
              to="/journey-recovery"
              className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              {t.assistantPage.openRecoveryFallback}
            </Link>
          </div>
        </section>
      )}

      {/* Composer */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleAttachFile}
          className="sr-only"
          aria-label={t.assistantPage.attachImageBtn}
        />
        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*"
          onChange={handleAttachAudio}
          className="sr-only"
          aria-label={t.assistantPage.attachAudioBtn}
        />

        {(attachment || audioAttachment) && (
          <div className="mb-3 space-y-2">
            {attachment && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={attachment.previewUrl}
                    alt={attachment.fileName}
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                  <span className="truncate text-xs font-medium text-slate-700">
                    {attachment.fileName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={clearAttachment}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#991B1B]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.assistantPage.removeAttachmentBtn}</span>
                </button>
              </div>
            )}

            {audioAttachment && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileAudio className="h-5 w-5 shrink-0 text-[#7C3AED]" aria-hidden="true" />
                  <span className="truncate text-xs font-medium text-slate-700">
                    {audioAttachment.fileName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={clearAudioAttachment}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#991B1B]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.assistantPage.removeAttachmentBtn}</span>
                </button>
              </div>
            )}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitMessage(message, attachment, audioAttachment, true);
          }}
          className="space-y-3"
        >
          <label htmlFor="assistant-message" className="block text-sm font-semibold text-slate-800">
            {t.assistantPage.messageLabel}
          </label>
          <textarea
            id="assistant-message"
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t.assistantPage.messagePlaceholder}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#7C3AED] focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={sending}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>{t.assistantPage.attachImageBtn}</span>
              </button>

              <button
                type="button"
                disabled={sending}
                onClick={() => audioInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <FileAudio className="h-4 w-4" aria-hidden="true" />
                <span>{t.assistantPage.attachAudioBtn}</span>
              </button>

              <button
                type="button"
                disabled={sending}
                onClick={() => {
                  if (speechRec.listening) {
                    speechRec.stopListening();
                    return;
                  }
                  setError(null);
                  speechRec.startListening(
                    (transcript) => setMessage(transcript),
                    (code) => {
                      if (code === 'unsupported') {
                        setError(t.voiceSearch.unsupportedError);
                      } else if (code === 'not-allowed' || code === 'service-not-allowed') {
                        setError(t.voiceSearch.micDeniedError);
                      }
                    },
                  );
                }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-sm font-semibold transition-colors ${
                  speechRec.listening
                    ? 'border-[#EA4335] bg-[#EA4335] text-white animate-pulse'
                    : 'border-[#7C3AED]/40 bg-[#7C3AED]/8 text-[#7C3AED] hover:bg-[#7C3AED]/15'
                }`}
              >
                {speechRec.listening ? (
                  <Square className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{t.voiceSearch.speakStationBtn}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {sending && (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{t.assistantPage.cancelBtn}</span>
                </button>
              )}

              <button
                type="submit"
                disabled={!isOnline || !message.trim() || sending}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#6D28D9] disabled:opacity-50"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{sending ? t.assistantPage.sendingBtn : t.assistantPage.sendBtn}</span>
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
