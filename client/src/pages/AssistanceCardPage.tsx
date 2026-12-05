import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  CreditCard,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  Printer,
  Share2,
  ShieldCheck,
  Square,
  Volume2,
} from 'lucide-react';
import { ASSISTANCE_NEED_IDS } from '@shared/preferences';
import type { AssistanceNeedId, SmartAssistanceCardResponse } from '@shared/types';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { OfflineAiNotice } from '@/components/OfflineAiNotice';

export function AssistanceCardPage() {
  const { preferences, buildMobilityContext, t } = usePreferences();
  const { isOnline, capabilities } = useCapabilities();
  const speech = useSpeechSynthesis(preferences.language);

  const [selectedNeeds, setSelectedNeeds] = useState<AssistanceNeedId[]>(['finding_lift']);
  const [customNote, setCustomNote] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SmartAssistanceCardResponse | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!fullscreen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen]);

  const toggleNeed = (id: AssistanceNeedId) => {
    setSelectedNeeds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleGenerate = async () => {
    if (selectedNeeds.length === 0 && !customNote.trim()) {
      setError(t.assistanceCardPage.emptySelectionError);
      return;
    }

    setGenerating(true);
    setError(null);
    setCopied(false);

    try {
      const res = await fetch('/api/ai/assistance-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedNeeds,
          customNote: customNote.trim() || undefined,
          context: buildMobilityContext(),
        }),
      });
      const body = (await res.json()) as SmartAssistanceCardResponse & {
        error?: { message?: string };
      };
      if (!res.ok) {
        throw new Error(body.error?.message || `Request failed (${res.status}).`);
      }
      setResult(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate assistance card.');
    } finally {
      setGenerating(false);
    }
  };

  const formatPlainCardText = () => {
    if (!result) {
      return '';
    }
    const { card } = result;
    return [
      'MetroMitra AI — Passenger Assistance Card',
      card.stationContextLabel ? `Station Context: ${card.stationContextLabel}` : '',
      '',
      `[English] ${card.titleEn}`,
      card.messageEn,
      '',
      `[मराठी] ${card.titleMr}`,
      card.messageMr,
      '',
      `[हिन्दी] ${card.titleHi}`,
      card.messageHi,
      '',
      card.disclaimerNote,
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');
  };

  const handleCopy = async () => {
    const text = formatPlainCardText();
    if (!text) {
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Clipboard access failed in this browser.');
    }
  };

  const handleShare = async () => {
    const text = formatPlainCardText();
    if (!canShare || !text) {
      return;
    }
    try {
      await navigator.share({
        title: 'MetroMitra Passenger Assistance Card',
        text,
      });
    } catch {
      // Ignore user share cancellation
    }
  };

  const handleDownload = () => {
    const text = formatPlainCardText();
    if (!text) {
      return;
    }
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'metromitra-assistance-card.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  const spokenTextForPreference = result
    ? preferences.language === 'mr'
      ? `${result.card.titleMr}. ${result.card.messageMr}`
      : preferences.language === 'hi'
        ? `${result.card.titleHi}. ${result.card.messageHi}`
        : `${result.card.titleEn}. ${result.card.messageEn}`
    : '';

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 print:hidden">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t.assistanceCardPage.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.assistanceCardPage.subtitle}</p>
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
          <span>{t.assistanceCardPage.privacyNote}</span>
        </p>
      </section>

      <div className="print:hidden">
        <OfflineAiNotice />
      </div>

      {capabilities && !capabilities.gemini.configured && (
        <section
          role="status"
          className="rounded-2xl border border-[#FBBC05]/50 bg-[#FBBC05]/12 p-4 text-sm text-[#713F12] print:hidden"
        >
          {t.visualNavigatorPage.unconfiguredNotice}
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 print:hidden">
        <h2 className="text-sm font-bold text-slate-900">
          {t.assistanceCardPage.selectNeedsTitle}
        </h2>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {ASSISTANCE_NEED_IDS.map((needId) => {
            const active = selectedNeeds.includes(needId);
            return (
              <button
                key={needId}
                type="button"
                aria-pressed={active}
                onClick={() => toggleNeed(needId)}
                className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
                  active
                    ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E]'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <span>{t.assistanceCardPage.needs[needId]}</span>
                {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <div className="mt-4">
          <label
            htmlFor="assistance-custom-note"
            className="block text-sm font-semibold text-slate-800"
          >
            {t.assistanceCardPage.customNoteLabel}
          </label>
          <textarea
            id="assistance-custom-note"
            rows={2}
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder={t.assistanceCardPage.customNotePlaceholder}
            maxLength={400}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
          />
        </div>

        <div className="mt-4">
          <button
            type="button"
            disabled={!isOnline || generating}
            onClick={() => void handleGenerate()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0D655E] disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CreditCard className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {generating ? t.assistanceCardPage.generatingBtn : t.assistanceCardPage.generateBtn}
            </span>
          </button>
        </div>
      </section>

      {error && (
        <section
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#EA4335]/40 bg-[#EA4335]/10 p-4 text-sm text-[#991B1B] print:hidden"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </section>
      )}

      {result && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.assistanceCardPage.fullscreenBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{copied ? t.assistanceCardPage.copiedBtn : t.assistanceCardPage.copyBtn}</span>
            </button>

            {speech.supported && speech.voiceAvailable && (
              speech.speaking ? (
                <button
                  type="button"
                  onClick={speech.stop}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#EA4335] px-3.5 py-2 text-sm font-semibold text-white"
                >
                  <Square className="h-4 w-4" aria-hidden="true" />
                  <span>{t.aiGuidance.stopVoice}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => speech.play(spokenTextForPreference)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0F766E] bg-[#0F766E]/8 px-3.5 py-2 text-sm font-semibold text-[#0F766E]"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.assistanceCardPage.readAloudBtn}</span>
                </button>
              )
            )}

            {canShare && (
              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.assistanceCardPage.shareBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t.assistanceCardPage.downloadBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{t.assistanceCardPage.printBtn}</span>
            </button>
          </div>

          {/* High-Contrast Trilingual Display Card */}
          <article className="rounded-3xl border-4 border-slate-900 bg-slate-950 p-6 text-white shadow-lg sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-4">
              <p className="text-sm font-bold uppercase tracking-wider text-amber-300">
                MetroMitra AI • {t.assistanceCardPage.cardBannerLabel}
              </p>
              {result.card.stationContextLabel && (
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                  {result.card.stationContextLabel}
                </span>
              )}
            </div>

            <div className="mt-5 space-y-5">
              <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-300">मराठी</p>
                <h2 className="mt-1 text-xl font-bold text-white">{result.card.titleMr}</h2>
                <p className="mt-1.5 text-lg leading-relaxed text-slate-100">
                  {result.card.messageMr}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-300">हिन्दी</p>
                <h2 className="mt-1 text-xl font-bold text-white">{result.card.titleHi}</h2>
                <p className="mt-1.5 text-lg leading-relaxed text-slate-100">
                  {result.card.messageHi}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-300">English</p>
                <h2 className="mt-1 text-xl font-bold text-white">{result.card.titleEn}</h2>
                <p className="mt-1.5 text-lg leading-relaxed text-slate-100">
                  {result.card.messageEn}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-300">{result.card.disclaimerNote}</p>
          </article>
        </section>
      )}

      {/* Fullscreen High-Contrast Modal */}
      {fullscreen && result && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.assistanceCardPage.cardBannerLabel}
          className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-black p-5 text-white sm:p-8"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold uppercase tracking-wider text-amber-300">
              {result.card.stationContextLabel || 'Pune Metro Assistance Card'}
            </span>
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-950"
            >
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.assistanceCardPage.exitFullscreenBtn}</span>
            </button>
          </div>

          <div className="mx-auto my-6 w-full max-w-3xl space-y-6">
            <div className="rounded-2xl border-2 border-amber-300 bg-slate-900 p-5">
              <p className="text-xs font-bold uppercase text-amber-300">मराठी</p>
              <p className="mt-1 text-2xl font-extrabold">{result.card.titleMr}</p>
              <p className="mt-2 text-xl leading-relaxed">{result.card.messageMr}</p>
            </div>

            <div className="rounded-2xl border-2 border-amber-300 bg-slate-900 p-5">
              <p className="text-xs font-bold uppercase text-amber-300">हिन्दी</p>
              <p className="mt-1 text-2xl font-extrabold">{result.card.titleHi}</p>
              <p className="mt-2 text-xl leading-relaxed">{result.card.messageHi}</p>
            </div>

            <div className="rounded-2xl border-2 border-slate-500 bg-slate-900 p-5">
              <p className="text-xs font-bold uppercase text-amber-300">English</p>
              <p className="mt-1 text-2xl font-extrabold">{result.card.titleEn}</p>
              <p className="mt-2 text-xl leading-relaxed">{result.card.messageEn}</p>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400">{result.card.disclaimerNote}</p>
        </div>
      )}
    </div>
  );
}
