import { useState } from 'react';
import {
  Accessibility,
  Check,
  Ear,
  Eye,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { PASSENGER_PROFILES, SUPPORTED_LANGUAGES } from '@shared/preferences';
import type { PassengerProfileId, SpeechRatePreference, SupportedLanguage } from '@shared/types';
import { type AccessibilityFlagKey, usePreferences } from '@/context/PreferencesContext';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';

const MOBILITY_FLAGS: AccessibilityFlagKey[] = [
  'wheelchairUser',
  'preferStepFree',
  'avoidStairs',
  'minimizeWalking',
  'extraTransferTime',
  'staffAssistanceNeeded',
];

const VISUAL_FLAGS: AccessibilityFlagKey[] = [
  'largeText',
  'highContrast',
  'screenReaderFriendly',
  'voiceAssistance',
];

const HEARING_AND_COMPREHENSION_FLAGS: AccessibilityFlagKey[] = [
  'hearingImpaired',
  'visualAlerts',
  'simplifiedInstructions',
];

const SPEECH_RATES: SpeechRatePreference[] = ['slow', 'normal', 'fast'];

export function PreferencesPage() {
  const {
    preferences,
    t,
    selectProfile,
    toggleFlag,
    setLanguage,
    setSpeechRate,
    resetPreferences,
  } = usePreferences();
  const speech = useSpeechSynthesis(preferences.language, {
    ratePreference: preferences.speechRate ?? 'normal',
  });
  const [applyDefaultsOnSelect, setApplyDefaultsOnSelect] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);

  const handleSelectProfile = (profile: PassengerProfileId) => {
    selectProfile(profile, applyDefaultsOnSelect);
    setBanner(t.preferencesPage.savedBanner);
  };

  const handleToggleFlag = (flag: AccessibilityFlagKey) => {
    toggleFlag(flag);
    setBanner(t.preferencesPage.savedBanner);
  };

  const handleLanguageChange = (lang: SupportedLanguage) => {
    setLanguage(lang);
    setBanner(t.preferencesPage.savedBanner);
  };

  const handleSpeechRateChange = (rate: SpeechRatePreference) => {
    setSpeechRate(rate);
    setBanner(t.preferencesPage.savedBanner);
  };

  const handleReset = () => {
    resetPreferences();
    setBanner(t.preferencesPage.resetBanner);
  };

  const isInitialEpoch = preferences.updatedAt === new Date(0).toISOString();

  const renderFlagGroup = (
    headingId: string,
    title: string,
    desc: string,
    flags: AccessibilityFlagKey[],
    icon: React.ReactNode,
  ) => (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex items-center gap-2">
        {icon}
        <h2 id={headingId} className="text-lg font-semibold text-slate-900">
          {title}
        </h2>
      </div>
      <p className="mt-1 text-sm text-slate-600">{desc}</p>

      <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200">
        {flags.map((flagKey) => {
          const enabled = Boolean(preferences[flagKey]);
          const copy = t.preferenceFlags[flagKey];
          const switchId = `pref-flag-${flagKey}`;
          return (
            <div
              key={flagKey}
              className="flex min-h-[64px] items-center justify-between gap-4 px-4 py-3"
            >
              <label htmlFor={switchId} className="min-w-0 flex-1 cursor-pointer">
                <span className="block text-sm font-semibold text-slate-900">{copy.label}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">
                  {copy.description}
                </span>
              </label>
              <button
                id={switchId}
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => handleToggleFlag(flagKey)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  enabled ? 'bg-[#7C3AED]' : 'bg-slate-300'
                }`}
              >
                <span className="sr-only">
                  {copy.label}: {enabled ? t.common.on : t.common.off}
                </span>
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {t.preferencesPage.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{t.preferencesPage.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t.preferencesPage.resetButton}</span>
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          {t.preferencesPage.lastUpdatedLabel}:{' '}
          {isInitialEpoch
            ? t.preferencesPage.neverUpdated
            : new Date(preferences.updatedAt).toLocaleString()}
        </p>

        {banner && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-[#34A853]/35 bg-[#34A853]/10 px-3.5 py-2.5 text-sm font-medium text-[#166534]"
          >
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{banner}</span>
          </div>
        )}
      </section>

      {/* Voluntary & Privacy Notice */}
      <section
        aria-labelledby="voluntary-notice-heading"
        className="rounded-2xl border border-[#7C3AED]/25 bg-[#7C3AED]/6 p-5"
      >
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#7C3AED]" aria-hidden="true" />
          <div>
            <h2 id="voluntary-notice-heading" className="text-sm font-semibold text-slate-900">
              {t.preferencesPage.voluntaryNoticeTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              {t.preferencesPage.voluntaryNoticeBody}
            </p>
          </div>
        </div>
      </section>

      {/* 1. Voluntary Passenger Profiles */}
      <section
        aria-labelledby="profile-section-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <h2 id="profile-section-heading" className="text-lg font-semibold text-slate-900">
          {t.preferencesPage.profileSectionTitle}
        </h2>
        <p className="mt-1 text-sm text-slate-600">{t.preferencesPage.profileSectionDesc}</p>

        <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800">
          <input
            type="checkbox"
            checked={applyDefaultsOnSelect}
            onChange={(e) => setApplyDefaultsOnSelect(e.target.checked)}
            className="h-4 w-4 accent-[#7C3AED]"
          />
          <span>{t.preferencesPage.applyProfileDefaultsLabel}</span>
        </label>

        <div
          role="radiogroup"
          aria-labelledby="profile-section-heading"
          className="mt-4 grid gap-3 sm:grid-cols-2"
        >
          {PASSENGER_PROFILES.map((profileId) => {
            const selected = preferences.profile === profileId;
            const copy = t.profiles[profileId];
            return (
              <button
                key={profileId}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => handleSelectProfile(profileId)}
                className={`flex min-h-[72px] flex-col items-start justify-between rounded-xl border p-4 text-left transition-colors ${
                  selected
                    ? 'border-[#7C3AED] bg-[#7C3AED]/8 ring-1 ring-[#7C3AED]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">{copy.label}</span>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      selected
                        ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                    aria-hidden="true"
                  >
                    {selected && <Check className="h-3 w-3" />}
                  </span>
                </div>
                <span className="mt-1 text-xs leading-relaxed text-slate-600">
                  {copy.description}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Mobility Preferences */}
      {renderFlagGroup(
        'mobility-section-heading',
        t.preferencesPage.mobilitySectionTitle,
        t.preferencesPage.mobilitySectionDesc,
        MOBILITY_FLAGS,
        <Accessibility className="h-5 w-5 text-[#7C3AED]" aria-hidden="true" />,
      )}

      {/* 3. Visual Preferences */}
      {renderFlagGroup(
        'visual-section-heading',
        t.preferencesPage.visualSectionTitle,
        t.preferencesPage.visualSectionDesc,
        VISUAL_FLAGS,
        <Eye className="h-5 w-5 text-[#7C3AED]" aria-hidden="true" />,
      )}

      {/* 4. Hearing & Comprehension Preferences */}
      {renderFlagGroup(
        'hearing-section-heading',
        t.preferencesPage.hearingSectionTitle,
        t.preferencesPage.hearingSectionDesc,
        HEARING_AND_COMPREHENSION_FLAGS,
        <Ear className="h-5 w-5 text-[#7C3AED]" aria-hidden="true" />,
      )}

      {/* 5. Preferred Language & Voice Speed */}
      <section
        aria-labelledby="language-section-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 space-y-5"
      >
        <div>
          <h2 id="language-section-heading" className="text-lg font-semibold text-slate-900">
            {t.preferencesPage.languageSectionTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{t.preferencesPage.languageSectionDesc}</p>

          <div
            role="radiogroup"
            aria-labelledby="language-section-heading"
            className="mt-4 grid gap-3 sm:grid-cols-3"
          >
            {SUPPORTED_LANGUAGES.map((lang) => {
              const selected = preferences.language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleLanguageChange(lang)}
                  className={`flex min-h-[48px] items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                    selected
                      ? 'border-[#7C3AED] bg-[#7C3AED]/8 text-[#7C3AED] ring-1 ring-[#7C3AED]'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <span>{t.languages[lang]}</span>
                  {selected && <Check className="h-4 w-4" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
                <span>{t.preferencesPage.speechRateTitle}</span>
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">{t.preferencesPage.speechRateDesc}</p>
            </div>

            {speech.supported && speech.voiceAvailable ? (
              speech.speaking ? (
                <button
                  type="button"
                  onClick={speech.stop}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#EA4335] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.aiGuidance.stopVoice}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => speech.play(t.home.welcomeSpokenText)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#7C3AED] bg-[#7C3AED]/8 px-3.5 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-[#7C3AED]/15"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.preferencesPage.testVoiceBtn}</span>
                </button>
              )
            ) : (
              <span className="text-xs font-medium text-amber-800">
                {t.aiGuidance.voiceUnavailable}
              </span>
            )}
          </div>

          <div role="radiogroup" aria-label={t.preferencesPage.speechRateTitle} className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {SPEECH_RATES.map((rate) => {
              const selected = (preferences.speechRate ?? 'normal') === rate;
              return (
                <button
                  key={rate}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSpeechRateChange(rate)}
                  className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-[#7C3AED] bg-[#7C3AED]/8 text-[#7C3AED] ring-1 ring-[#7C3AED]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{t.preferencesPage.speechRates[rate]}</span>
                  {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
