import React, { useEffect, useRef, useState } from 'react';
import {
  Accessibility,
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  ArrowUp,
  Briefcase,
  CheckCircle2,
  Compass,
  Flame,
  HeartPulse,
  Info,
  Loader2,
  MapPin,
  Mic,
  Phone,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  Users,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CATEGORY_DEFAULT_SITUATION,
  CATEGORY_SITUATIONS,
  EMERGENCY_CATEGORY_IDS,
  EMERGENCY_GUIDANCE_LIBRARY,
  EMERGENCY_OFFLINE_REPORT_NOTICE,
  EMERGENCY_REPORT_DISCLAIMER,
  EMERGENCY_SERVICE_DISCLAIMER,
  EMERGENCY_STATION_UNAVAILABLE_MSG,
  VERIFIED_STATIC_EMERGENCY_CONTACTS,
  classifyEmergencyMessage,
  type EmergencyCategoryId,
  type EmergencyContactItem,
  type EmergencySituationId,
} from '@shared/emergency';
import type {
  EmergencyAssistResponse,
  EmergencyInfoResponse,
  EmergencyReportResponse,
  EmergencyStationDetails,
} from '@shared/types';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { useStations } from '@/hooks/useStations';
import { StationSearchSelect } from '@/components/StationSearchSelect';
import { StatusBadge } from '@/components/StatusBadge';
import {
  readEmergencyContactsCache,
  saveEmergencyContactsCache,
} from '@/utils/offlineStorage';

const CATEGORY_ICONS: Record<
  EmergencyCategoryId,
  React.ComponentType<{ className?: string }>
> = {
  medical_help: HeartPulse,
  personal_safety: ShieldAlert,
  lost_child: Users,
  lost_belongings: Briefcase,
  fire_smoke: Flame,
  suspicious_item: AlertOctagon,
  accessibility_assistance: Accessibility,
  other_emergency: AlertTriangle,
};

export function EmergencyAssistancePage() {
  const { preferences, journeyDraft, buildMobilityContext, t } = usePreferences();
  const { isOnline } = useCapabilities();
  const { stations, lines } = useStations();
  const speech = useSpeechSynthesis(preferences.language, {
    ratePreference: preferences.speechRate ?? 'normal',
  });
  const speechRec = useSpeechRecognition(preferences.language);
  const guidanceRef = useRef<HTMLElement | null>(null);
  const categoriesRef = useRef<HTMLElement | null>(null);

  const lang = preferences.language;
  const eText = t.emergencyPage;

  const [selectedCategory, setSelectedCategory] = useState<EmergencyCategoryId>('medical_help');
  const [selectedSituation, setSelectedSituation] =
    useState<EmergencySituationId>('medical_emergency');
  const [contacts, setContacts] = useState<EmergencyContactItem[]>(() => {
    const cached = readEmergencyContactsCache();
    return cached ? (cached.contacts as EmergencyContactItem[]) : VERIFIED_STATIC_EMERGENCY_CONTACTS;
  });
  const [confirmCallContact, setConfirmCallContact] = useState<EmergencyContactItem | null>(null);

  const [stationId, setStationId] = useState(
    journeyDraft?.currentStationId ?? journeyDraft?.originId ?? '',
  );
  const [unknownStation, setUnknownStation] = useState(false);
  const [stationInfo, setStationInfo] = useState<EmergencyStationDetails | null>(null);

  const [quickQuery, setQuickQuery] = useState('');
  const [assisting, setAssisting] = useState(false);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [clarificationQuestion, setClarificationQuestion] = useState<string | null>(null);
  const [usedOfflineRule, setUsedOfflineRule] = useState(false);
  const [voiceTarget, setVoiceTarget] = useState<'quick' | 'report' | null>(null);

  const [description, setDescription] = useState('');
  const [immediateNeed, setImmediateNeed] = useState(true);
  const [optionalContact, setOptionalContact] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportResult, setReportResult] = useState<EmergencyReportResponse | null>(null);

  // Sync configurable verified contacts + optional server-verified station details when online
  useEffect(() => {
    if (!isOnline) {
      return;
    }
    const params = new URLSearchParams({ lang });
    params.set('category', selectedCategory);
    params.set('situation', selectedSituation);
    if (!unknownStation && stationId) {
      params.set('stationId', stationId);
    } else if (unknownStation) {
      params.set('unknownStation', 'true');
    }

    let cancelled = false;
    fetch(`/api/emergency/info?${params.toString()}`)
      .then((res) => (res.ok ? (res.json() as Promise<EmergencyInfoResponse>) : null))
      .then((data) => {
        if (cancelled || !data) {
          return;
        }
        if (Array.isArray(data.contacts) && data.contacts.length > 0) {
          setContacts(data.contacts);
          saveEmergencyContactsCache(data.contacts);
        }
        setStationInfo(data.stationInfo);
      })
      .catch(() => {
        // Silently keep cached/static emergency guidance cleanly
      });

    return () => {
      cancelled = true;
    };
  }, [isOnline, lang, selectedCategory, selectedSituation, stationId, unknownStation]);

  // Local station fallback when offline or before server response returns
  const localStationInfo: EmergencyStationDetails | null = (() => {
    if (unknownStation || !stationId) {
      return null;
    }
    if (stationInfo && stationInfo.stationId === stationId) {
      return stationInfo;
    }
    const station = stations.find((s) => s.stationId === stationId);
    if (!station) {
      return null;
    }
    const lineById = new Map(lines.map((l) => [l.lineId, l]));
    const docs: string[] = [];
    if (station.documentedAccessibility.liftsDocumented) docs.push('Lifts documented');
    if (station.documentedAccessibility.rampsDocumented) docs.push('Ramps documented');
    if (station.documentedAccessibility.tactilePathwaysDocumented) {
      docs.push('Tactile pathways documented');
    }
    return {
      stationId: station.stationId,
      stationName: station.name,
      operationalStatus: station.operationalStatus,
      lines: station.lines.map((id) => {
        const line = lineById.get(id);
        return { lineId: id, name: line?.name ?? id, colorHex: line?.colorHex ?? '#7C3AED' };
      }),
      documentedAccessibility: docs,
      indoorMapAvailable: false,
      stationSpecificInfoAvailable: false,
      notice: EMERGENCY_STATION_UNAVAILABLE_MSG[lang],
    };
  })();

  const activeGuidance =
    EMERGENCY_GUIDANCE_LIBRARY[selectedSituation] ?? EMERGENCY_GUIDANCE_LIBRARY.other_emergency;
  const subSituations = CATEGORY_SITUATIONS[selectedCategory] ?? [];

  const handleSelectCategory = (categoryId: EmergencyCategoryId) => {
    setSelectedCategory(categoryId);
    setSelectedSituation(CATEGORY_DEFAULT_SITUATION[categoryId]);
    setAiNote(null);
    setClarificationQuestion(null);
    setUsedOfflineRule(false);
    guidanceRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
  };

  const handleVoiceInput = (target: 'quick' | 'report') => {
    if (speechRec.listening) {
      speechRec.stopListening();
      setVoiceTarget(null);
      return;
    }
    setVoiceTarget(target);
    speechRec.startListening(
      (transcript) => {
        setVoiceTarget(null);
        if (target === 'quick') {
          setQuickQuery(transcript);
        } else {
          setDescription((prev) => (prev ? `${prev} ${transcript}`.slice(0, 600) : transcript));
        }
      },
      () => {
        setVoiceTarget(null);
      },
    );
  };

  const handleQuickAssist = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = quickQuery.trim();
    if (!cleaned) {
      return;
    }

    setAssisting(true);
    setAiNote(null);
    setClarificationQuestion(null);
    setUsedOfflineRule(false);

    if (!isOnline) {
      const localMatch = classifyEmergencyMessage(cleaned);
      setSelectedCategory(localMatch.categoryId);
      setSelectedSituation(localMatch.situationId);
      setUsedOfflineRule(true);
      setAssisting(false);
      guidanceRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
      return;
    }

    try {
      const res = await fetch('/api/emergency/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: cleaned,
          categoryHint: selectedCategory,
          ...(stationId && !unknownStation ? { stationId } : {}),
          unknownStation,
          language: lang,
          context: buildMobilityContext({
            journeyStage: 'disruption',
            ...(stationId && !unknownStation ? { currentStationId: stationId } : {}),
          }),
        }),
      });
      const body = (await res.json()) as EmergencyAssistResponse;
      if (!res.ok) {
        throw new Error('Request failed');
      }
      setSelectedCategory(body.category);
      setSelectedSituation(body.situation);
      setAiNote(body.aiNote);
      setClarificationQuestion(body.clarificationQuestion);
      if (!body.aiUsed) {
        setUsedOfflineRule(true);
      }
    } catch {
      const localMatch = classifyEmergencyMessage(cleaned);
      setSelectedCategory(localMatch.categoryId);
      setSelectedSituation(localMatch.situationId);
      setUsedOfflineRule(true);
    } finally {
      setAssisting(false);
      guidanceRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
    }
  };

  const handleReportSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setReportError(null);
    setReportResult(null);

    if (!isOnline) {
      setReportError(EMERGENCY_OFFLINE_REPORT_NOTICE[lang]);
      return;
    }

    setSubmittingReport(true);
    try {
      const res = await fetch('/api/emergency/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: selectedCategory,
          situation: selectedSituation,
          ...(!unknownStation && stationId ? { stationId } : {}),
          unknownStation,
          description: description.trim() || undefined,
          immediateAssistanceRequired: immediateNeed,
          optionalContact: optionalContact.trim() || undefined,
          language: lang,
        }),
      });
      const body = (await res.json()) as EmergencyReportResponse & {
        error?: { message?: string };
      };
      if (!res.ok) {
        throw new Error(body.error?.message || `Submission failed (${res.status}).`);
      }
      setReportResult(body);
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : EMERGENCY_OFFLINE_REPORT_NOTICE[lang],
      );
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleSpeakGuidance = () => {
    if (speech.speaking) {
      speech.stop();
      return;
    }
    const textToSpeak = [
      activeGuidance.title[lang],
      activeGuidance.immediateAction[lang],
      ...activeGuidance.steps[lang],
      ...activeGuidance.doNotList[lang],
    ].join('. ');
    speech.play(textToSpeak);
  };

  return (
    <div className="space-y-5">
      {/* 1. Prominent Calm Emergency Header & Urgent Warning */}
      <section className="rounded-2xl border-2 border-[#EA4335]/45 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="warning">{eText.badge}</StatusBadge>
            {!isOnline && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FBBC05]/25 px-2.5 py-0.5 text-xs font-bold text-[#713F12]">
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.status.offline}</span>
              </span>
            )}
          </div>
        </div>

        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {eText.title}
        </h1>
        <p className="mt-1 text-sm text-slate-700">{eText.subtitle}</p>

        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#EA4335]/40 bg-[#EA4335]/8 px-3.5 py-3 text-sm font-semibold text-[#991B1B]"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{eText.topBannerUrgent}</span>
        </div>

        <p className="mt-2.5 flex items-start gap-2 text-xs text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <span>{EMERGENCY_SERVICE_DISCLAIMER[lang]}</span>
        </p>
      </section>

      {/* 2. Verified Emergency Contacts & Explicit Confirmation Dialog */}
      <section
        aria-label={eText.contactsTitle}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <h2 className="text-base font-bold text-slate-900">{eText.contactsTitle}</h2>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {contacts.map((contact) => {
            const hasVerifiedPhone = Boolean(contact.verified && contact.phoneNumber);
            return (
              <div
                key={contact.id}
                className={`rounded-xl border p-3.5 ${
                  hasVerifiedPhone
                    ? 'border-[#EA4335]/40 bg-[#EA4335]/6'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{contact.label[lang]}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                      {contact.fallbackGuidance[lang]}
                    </p>
                  </div>
                  {hasVerifiedPhone && contact.phoneNumber && (
                    <button
                      type="button"
                      onClick={() => setConfirmCallContact(contact)}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#EA4335] px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {eText.callBtnPrefix} {contact.phoneNumber}
                      </span>
                    </button>
                  )}
                </div>
                {!hasVerifiedPhone && (
                  <p className="mt-2 text-[11px] font-semibold text-[#854D0E]">
                    {eText.unverifiedPhoneLabel}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Explicit Call Confirmation Step (Never auto-dials) */}
        {confirmCallContact && confirmCallContact.phoneNumber && (
          <div
            role="dialog"
            aria-modal="false"
            aria-labelledby="confirm-call-heading"
            className="mt-4 rounded-xl border-2 border-[#EA4335] bg-white p-4 shadow-sm"
          >
            <h3 id="confirm-call-heading" className="text-base font-bold text-slate-900">
              {eText.confirmCallTitle}
            </h3>
            <p className="mt-1 text-sm text-slate-700">{eText.confirmCallBody}</p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <a
                href={`tel:${confirmCallContact.phoneNumber}`}
                onClick={() => setConfirmCallContact(null)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#EA4335] px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>{eText.confirmCallProceedBtn}</span>
              </a>
              <button
                type="button"
                onClick={() => setConfirmCallContact(null)}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                {eText.cancelBtn}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 3. Immediate Actionable Guidance Panel (Always Visible & Works Offline) */}
      <section
        ref={guidanceRef}
        aria-live="polite"
        aria-label={activeGuidance.title[lang]}
        className="rounded-2xl border-2 border-[#0F766E]/40 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              {eText.guidanceTitlePrefix}
            </p>
            <h2 className="mt-0.5 text-xl font-bold text-slate-900">
              {activeGuidance.title[lang]}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {speech.supported && speech.voiceAvailable && (
              <button
                type="button"
                onClick={handleSpeakGuidance}
                className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  speech.speaking
                    ? 'bg-[#EA4335] text-white'
                    : 'border border-[#7C3AED] bg-[#7C3AED]/10 text-[#7C3AED]'
                }`}
              >
                {speech.speaking ? (
                  <Square className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{speech.speaking ? eText.stopVoiceBtn : eText.readAloudBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                categoriesRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' })
              }
              className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{eText.backToCategoriesBtn}</span>
            </button>
          </div>
        </div>

        {/* Sub-situation selector for Medical Help (Emergency, Feeling Unwell, Injury/Fall) */}
        {subSituations.length > 1 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">{eText.medicalSubLabel}</span>
            {subSituations.map((sitId) => (
              <button
                key={sitId}
                type="button"
                aria-pressed={selectedSituation === sitId}
                onClick={() => setSelectedSituation(sitId)}
                className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-bold ${
                  selectedSituation === sitId
                    ? 'border-[#0F766E] bg-[#0F766E] text-white'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {eText.situations[sitId].label}
              </button>
            ))}
          </div>
        )}

        {/* Primary Urgent Summary */}
        <div className="mt-4 rounded-xl border border-[#EA4335]/35 bg-[#EA4335]/8 px-4 py-3 text-sm font-bold text-[#991B1B]">
          {activeGuidance.immediateAction[lang]}
        </div>

        {aiNote && (
          <div className="mt-3 rounded-xl border border-[#7C3AED]/30 bg-[#7C3AED]/8 px-4 py-2.5 text-sm text-slate-900">
            <p>{aiNote}</p>
            {clarificationQuestion && (
              <p className="mt-1 text-xs font-semibold text-[#6D28D9]">{clarificationQuestion}</p>
            )}
          </div>
        )}

        {usedOfflineRule && (
          <p className="mt-2 text-xs font-medium text-slate-600">{eText.quickAskOfflineNote}</p>
        )}

        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm font-medium text-slate-900">
          {activeGuidance.steps[lang].map((step, idx) => (
            <li key={idx} className="leading-relaxed">
              {step}
            </li>
          ))}
        </ol>

        {activeGuidance.doNotList[lang].length > 0 && (
          <div className="mt-4 rounded-xl border border-[#FBBC05]/55 bg-[#FBBC05]/14 p-3.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#713F12]">
              {eText.doNotTitle}
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs font-semibold text-[#713F12]">
              {activeGuidance.doNotList[lang].map((warning, idx) => (
                <li key={idx}>{warning}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 4. Quick Text / Voice Emergency Classifier (Gemini + Offline Deterministic Fallback) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <form onSubmit={handleQuickAssist} className="space-y-3">
          <label htmlFor="emergency-quick-ask" className="block text-sm font-bold text-slate-900">
            {eText.quickAskTitle}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="emergency-quick-ask"
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder={eText.quickAskPlaceholder}
              maxLength={400}
              className="min-h-[46px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
            <button
              type="button"
              onClick={() => handleVoiceInput('quick')}
              aria-label={t.voiceSearch.speakStationBtn}
              className={`inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold ${
                speechRec.listening && voiceTarget === 'quick'
                  ? 'border-[#EA4335] bg-[#EA4335] text-white'
                  : 'border-[#0F766E]/40 bg-[#0F766E]/8 text-[#0F766E]'
              }`}
            >
              {speechRec.listening && voiceTarget === 'quick' ? (
                <Square className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{t.voiceSearch.speakStationBtn}</span>
            </button>
            <button
              type="submit"
              disabled={!quickQuery.trim() || assisting}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-bold text-white hover:bg-[#0D655E] disabled:opacity-50"
            >
              {assisting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{assisting ? eText.quickAskAnalyzing : eText.quickAskBtn}</span>
            </button>
          </div>
        </form>
      </section>

      {/* 5. 8 Emergency Categories */}
      <section ref={categoriesRef} className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">{eText.categoriesTitle}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EMERGENCY_CATEGORY_IDS.map((catId) => {
            const Icon = CATEGORY_ICONS[catId];
            const selected = selectedCategory === catId;
            return (
              <div
                key={catId}
                className={`flex flex-col justify-between rounded-2xl border-2 bg-white p-4 shadow-xs ${
                  selected ? 'border-[#EA4335]' : 'border-slate-200'
                }`}
              >
                <div>
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                      selected
                        ? 'bg-[#EA4335]/15 text-[#991B1B]'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-2.5 text-sm font-bold text-slate-900">
                    {eText.categories[catId].label}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {eText.categories[catId].description}
                  </p>
                </div>

                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleSelectCategory(catId)}
                  className={`mt-3 min-h-[40px] w-full rounded-xl px-3 py-1.5 text-xs font-bold ${
                    selected
                      ? 'bg-[#EA4335] text-white'
                      : 'border border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {eText.selectCategoryBtn}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Station-Based Emergency Context (Only Verified Facts) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">{eText.stationSectionTitle}</h2>
          </div>
          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={unknownStation}
              onChange={(e) => setUnknownStation(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#0F766E]"
            />
            <span>{eText.unknownStationLabel}</span>
          </label>
        </div>

        {!unknownStation && (
          <StationSearchSelect
            id="emergency-station-select"
            label={t.journeyRecoveryPage.currentStationLabel}
            stations={stations}
            value={stationId}
            onChange={setStationId}
          />
        )}

        {localStationInfo ? (
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">{localStationInfo.stationName}</p>
              <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-slate-700">
                {eText.stationOperationalLabel}: {localStationInfo.operationalStatus}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-slate-700">{eText.stationLinesLabel}:</span>
              {localStationInfo.lines.map((line) => (
                <span
                  key={line.lineId}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2 py-0.5 font-semibold text-slate-800"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: line.colorHex }}
                    aria-hidden="true"
                  />
                  {line.name}
                </span>
              ))}
            </div>

            {localStationInfo.documentedAccessibility.length > 0 && (
              <div>
                <p className="font-semibold text-slate-700">{eText.stationAccessibilityLabel}:</p>
                <p className="mt-0.5 text-slate-600">
                  {localStationInfo.documentedAccessibility.join(' • ')}
                </p>
              </div>
            )}

            <p className="rounded-lg border border-[#FBBC05]/45 bg-[#FBBC05]/12 px-3 py-2 font-medium text-[#713F12]">
              {localStationInfo.notice}
            </p>

            {localStationInfo.indoorMapAvailable && localStationInfo.stationId && (
              <Link
                to={`/indoor-navigation?station=${encodeURIComponent(localStationInfo.stationId)}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#7C3AED]/30 bg-white px-3 py-1.5 font-semibold text-[#7C3AED] hover:bg-purple-50"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>{eText.openIndoorGuideBtn}</span>
              </Link>
            )}
          </div>
        ) : (
          <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
            {EMERGENCY_STATION_UNAVAILABLE_MSG[lang]}
          </p>
        )}
      </section>

      {/* 7. Optional Emergency Incident Report (Partial Submission & Honest Offline Behavior) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900">{eText.reportTitle}</h2>
        </div>

        <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
          {eText.privacyNotice}
        </p>

        {!isOnline && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-[#FBBC05]/50 bg-[#FBBC05]/14 px-3.5 py-2.5 text-xs font-semibold text-[#713F12]"
          >
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{eText.reportOfflineDisabled}</span>
          </div>
        )}

        <form onSubmit={handleReportSubmit} className="space-y-3.5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="emergency-report-desc"
                className="block text-xs font-semibold text-slate-800"
              >
                {eText.descriptionLabel}
              </label>
              <button
                type="button"
                onClick={() => handleVoiceInput('report')}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Mic className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                <span>{t.voiceSearch.speakStationBtn}</span>
              </button>
            </div>
            <textarea
              id="emergency-report-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={eText.descriptionPlaceholder}
              maxLength={600}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
          </div>

          <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={immediateNeed}
              onChange={(e) => setImmediateNeed(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#EA4335]"
            />
            <span>{eText.immediateNeedLabel}</span>
          </label>

          <div>
            <label
              htmlFor="emergency-optional-contact"
              className="block text-xs font-semibold text-slate-800"
            >
              {eText.optionalContactLabel}
            </label>
            <input
              id="emergency-optional-contact"
              type="text"
              value={optionalContact}
              onChange={(e) => setOptionalContact(e.target.value)}
              placeholder={eText.optionalContactPlaceholder}
              maxLength={80}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
          </div>

          <p className="text-xs font-medium text-[#854D0E]">{EMERGENCY_REPORT_DISCLAIMER[lang]}</p>

          <button
            type="submit"
            disabled={!isOnline || submittingReport}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {submittingReport ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{submittingReport ? eText.submittingBtn : eText.submitReportBtn}</span>
          </button>
        </form>

        {reportError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#EA4335]/40 bg-[#EA4335]/10 px-3.5 py-2.5 text-sm text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{reportError}</span>
          </div>
        )}

        {reportResult && (
          <div
            role="status"
            className="space-y-1.5 rounded-xl border border-[#34A853]/40 bg-[#34A853]/10 px-4 py-3 text-sm text-[#166534]"
          >
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {eText.reportSuccessTitle} ({eText.reportReferencePrefix}: {reportResult.reportId})
              </span>
            </div>
            <p className="text-xs font-semibold text-[#713F12]">{eText.reportNotDispatchedNote}</p>
          </div>
        )}
      </section>
    </div>
  );
}
