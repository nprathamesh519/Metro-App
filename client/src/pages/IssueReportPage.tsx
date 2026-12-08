import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Mic,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { ACCESSIBILITY_ISSUE_CATEGORY_IDS } from '@shared/preferences';
import type { AccessibilityIssueCategoryId, IssueReportResponse } from '@shared/types';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useStations } from '@/hooks/useStations';
import { CameraCaptureModal } from '@/components/CameraCaptureModal';
import { OfflineAiNotice } from '@/components/OfflineAiNotice';
import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { prepareImageForUpload, type PreparedImagePayload } from '@/utils/imageCompression';
import { parseApiJsonSafely } from '@/utils/safeApiResponse';

export function IssueReportPage() {
  const { preferences, journeyDraft, t } = usePreferences();
  const { isOnline, capabilities } = useCapabilities();
  const { stations, loading: stationsLoading } = useStations();
  const speechRec = useSpeechRecognition(preferences.language);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [preparedImage, setPreparedImage] = useState<PreparedImagePayload | null>(null);
  const [category, setCategory] = useState<AccessibilityIssueCategoryId>('blocked_ramp');
  const [stationId, setStationId] = useState(journeyDraft?.currentStationId ?? '');
  const [description, setDescription] = useState('');
  const [preparingImage, setPreparingImage] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IssueReportResponse | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [copied, setCopied] = useState(false);

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    return () => {
      if (preparedImage?.previewUrl) {
        URL.revokeObjectURL(preparedImage.previewUrl);
      }
    };
  }, [preparedImage]);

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
      setReviewed(false);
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

  const handleVoiceDescription = () => {
    if (speechRec.listening) {
      speechRec.stopListening();
      return;
    }
    setError(null);
    speechRec.startListening(
      (transcript) => setDescription(transcript),
      (code) => {
        if (code === 'unsupported') {
          setError(t.voiceSearch.unsupportedError);
        } else if (code === 'not-allowed' || code === 'service-not-allowed') {
          setError(t.voiceSearch.micDeniedError);
        }
      },
    );
  };

  const handleRemoveImage = () => {
    if (preparedImage?.previewUrl) {
      URL.revokeObjectURL(preparedImage.previewUrl);
    }
    setPreparedImage(null);
    setResult(null);
    setReviewed(false);
    setError(null);
  };

  const handleGenerate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!preparedImage) {
      setError(t.issueReportPage.noImageError);
      return;
    }
    if (!stationId) {
      setError(t.issueReportPage.noStationError);
      return;
    }

    setGenerating(true);
    setError(null);
    setReviewed(false);
    setCopied(false);

    try {
      const res = await fetch('/api/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: {
            mimeType: preparedImage.mimeType,
            dataBase64: preparedImage.dataBase64,
          },
          category,
          stationId,
          description: description.trim() || undefined,
          language: preferences.language,
        }),
      });
      const body = await parseApiJsonSafely<IssueReportResponse>(
        res,
        `Report generation failed (${res.status}).`,
      );
      setResult(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate report draft.');
    } finally {
      setGenerating(false);
    }
  };

  const formatPlainReportText = () => {
    if (!result) {
      return '';
    }
    const { report } = result;
    return [
      'MetroMitra AI — Accessibility & Infrastructure Issue Draft (Passenger Reviewed)',
      `Station: ${report.confirmedStation}`,
      `Category: ${report.issueCategoryLabel}`,
      `Timestamp: ${new Date(report.timestamp).toLocaleString()}`,
      '',
      `Description: ${report.description}`,
      `Passenger Impact: ${report.passengerImpact}`,
      '',
      'Observed Details:',
      ...report.observedInformation.map((item) => `- ${item}`),
      '',
      'Suggested Inspection / Corrective Action:',
      ...report.suggestedCorrectiveAction.map((item) => `- ${item}`),
      '',
      'Unconfirmed / Not Visible Details:',
      ...report.unconfirmedInformation.map((item) => `- ${item}`),
      '',
      'Note: Draft prepared for manual passenger submission. Not auto-submitted; no official ticket ID assigned.',
    ].join('\n');
  };

  const handleCopy = async () => {
    if (!reviewed) {
      return;
    }
    try {
      await navigator.clipboard.writeText(formatPlainReportText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Clipboard copy failed in this browser.');
    }
  };

  const handleShare = async () => {
    if (!reviewed || !canShare) {
      return;
    }
    try {
      await navigator.share({
        title: `Metro Issue Draft — ${result?.report.confirmedStation ?? ''}`,
        text: formatPlainReportText(),
      });
    } catch {
      // Ignore cancelled share
    }
  };

  const handleDownload = () => {
    if (!reviewed) {
      return;
    }
    const blob = new Blob([formatPlainReportText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `metromitra-issue-report-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {t.issueReportPage.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.issueReportPage.subtitle}</p>
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
          <span>{t.issueReportPage.draftOnlyNotice}</span>
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EA4335]/35 bg-[#EA4335]/8 px-3.5 py-2.5 text-xs">
          <span className="flex items-center gap-2 font-semibold text-[#991B1B]">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.emergencyPage.topBannerUrgent}</span>
          </span>
          <Link
            to="/emergency-assistance"
            className="inline-flex min-h-[34px] items-center rounded-lg bg-[#EA4335] px-3 py-1 font-bold text-white hover:bg-red-700"
          >
            {t.nav.emergencyAssistance}
          </Link>
        </div>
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

      <form
        onSubmit={handleGenerate}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="sr-only"
          aria-label={t.visualNavigatorPage.capturePhotoBtn}
        />
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
          aria-label={t.visualNavigatorPage.uploadImageBtn}
        />

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={preparingImage || generating}
            onClick={() => {
              if (
                typeof navigator !== 'undefined' &&
                typeof navigator.mediaDevices?.getUserMedia === 'function'
              ) {
                setCameraOpen(true);
              } else {
                cameraInputRef.current?.click();
              }
            }}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D655E] disabled:opacity-50"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>{t.visualNavigatorPage.capturePhotoBtn}</span>
          </button>

          <button
            type="button"
            disabled={preparingImage || generating}
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{t.visualNavigatorPage.uploadImageBtn}</span>
          </button>

          {preparedImage && (
            <button
              type="button"
              disabled={generating}
              onClick={handleRemoveImage}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#EA4335]/35 bg-white px-4 py-2.5 text-sm font-semibold text-[#991B1B] hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.visualNavigatorPage.removeImageBtn}</span>
            </button>
          )}
        </div>

        {preparedImage && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <img
              src={preparedImage.previewUrl}
              alt={t.visualNavigatorPage.previewAlt}
              className="max-h-64 w-full object-contain bg-slate-900/5"
            />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="report-category" className="block text-sm font-semibold text-slate-800">
              {t.issueReportPage.categoryLabel}
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as AccessibilityIssueCategoryId)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            >
              {ACCESSIBILITY_ISSUE_CATEGORY_IDS.map((catId) => (
                <option key={catId} value={catId}>
                  {t.issueReportPage.categories[catId]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-station" className="block text-sm font-semibold text-slate-800">
              {t.issueReportPage.stationLabel}
            </label>
            <select
              id="report-station"
              value={stationId}
              disabled={stationsLoading}
              onChange={(e) => setStationId(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            >
              <option value="">-- {t.issueReportPage.stationPlaceholder} --</option>
              {stations.map((st) => (
                <option key={st.stationId} value={st.stationId}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="report-description"
              className="block text-sm font-semibold text-slate-800"
            >
              {t.issueReportPage.descriptionLabel}
            </label>
            <button
              type="button"
              onClick={handleVoiceDescription}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                speechRec.listening
                  ? 'border-[#EA4335] bg-[#EA4335] text-white animate-pulse'
                  : 'border-[#0F766E]/35 bg-[#0F766E]/8 text-[#0F766E]'
              }`}
            >
              {speechRec.listening ? (
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{t.voiceSearch.speakStationBtn}</span>
            </button>
          </div>
          <textarea
            id="report-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.issueReportPage.descriptionPlaceholder}
            maxLength={1000}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
          />
        </div>

        <button
          type="submit"
          disabled={!isOnline || !preparedImage || !stationId || generating}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#4285F4] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-600 disabled:opacity-50"
        >
          {generating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{generating ? t.issueReportPage.generatingBtn : t.issueReportPage.generateBtn}</span>
        </button>
      </form>

      {error && (
        <section
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#EA4335]/40 bg-[#EA4335]/10 p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </section>
      )}

      {result && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="warning">{t.issueReportPage.draftBadge}</StatusBadge>
              <span className="text-sm font-bold text-slate-900">
                {result.report.confirmedStation}
              </span>
            </div>
            <span className="text-xs text-slate-500">
              {new Date(result.report.timestamp).toLocaleString()}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                {t.issueReportPage.observedTitle}
              </h2>
              <ul className="mt-1.5 space-y-1 text-sm text-slate-800">
                {result.report.observedInformation.map((obs) => (
                  <li key={obs}>• {obs}</li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                {t.issueReportPage.impactTitle}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                {result.report.passengerImpact}
              </p>
            </div>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600">
              {t.issueReportPage.summaryTitle}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-900">
              {result.report.description}
            </p>
          </div>

          <div className="rounded-xl border border-[#0F766E]/25 bg-[#0F766E]/6 p-4">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#0F766E]">
              {t.issueReportPage.correctiveActionTitle}
            </h2>
            <ul className="mt-1.5 space-y-1 text-sm text-slate-800">
              {result.report.suggestedCorrectiveAction.map((action) => (
                <li key={action} className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]"
                    aria-hidden="true"
                  />
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <p className="font-bold">{t.issueReportPage.unconfirmedTitle}</p>
            <ul className="mt-1 space-y-1">
              {result.report.unconfirmedInformation.map((u) => (
                <li key={u}>• {u}</li>
              ))}
            </ul>
          </div>

          {/* Mandatory Passenger Review Gate */}
          <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border-2 border-slate-200 bg-slate-50 p-3.5 text-sm font-semibold text-slate-900">
            <input
              type="checkbox"
              checked={reviewed}
              onChange={(e) => setReviewed(e.target.checked)}
              className="mt-0.5 h-5 w-5 accent-[#0F766E]"
            />
            <span>{t.issueReportPage.reviewConfirmLabel}</span>
          </label>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={!reviewed}
              onClick={() => void handleCopy()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-45"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{copied ? t.assistanceCardPage.copiedBtn : t.assistanceCardPage.copyBtn}</span>
            </button>

            {canShare && (
              <button
                type="button"
                disabled={!reviewed}
                onClick={() => void handleShare()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-45"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.assistanceCardPage.shareBtn}</span>
              </button>
            )}

            <button
              type="button"
              disabled={!reviewed}
              onClick={handleDownload}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-45"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t.assistanceCardPage.downloadBtn}</span>
            </button>
          </div>
        </section>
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
