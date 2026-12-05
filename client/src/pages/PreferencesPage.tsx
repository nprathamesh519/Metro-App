import { useState } from 'react';
import { Check, RotateCcw, ShieldCheck } from 'lucide-react';
import { PASSENGER_PROFILES, SUPPORTED_LANGUAGES } from '@shared/preferences';
import type { PassengerProfileId, SupportedLanguage } from '@shared/types';
import { type AccessibilityFlagKey, usePreferences } from '@/context/PreferencesContext';

const ACCESSIBILITY_FLAGS: AccessibilityFlagKey[] = [
  'avoidStairs',
  'preferStepFree',
  'minimizeWalking',
  'simplifiedInstructions',
  'largeText',
  'voiceAssistance',
];

export function PreferencesPage() {
  const { preferences, t, selectProfile, toggleFlag, setLanguage, resetPreferences } =
    usePreferences();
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

  const handleReset = () => {
    resetPreferences();
    setBanner(t.preferencesPage.resetBanner);
  };

  const isInitialEpoch = preferences.updatedAt === new Date(0).toISOString();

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
        className="rounded-2xl border border-[#0F766E]/25 bg-[#0F766E]/6 p-5"
      >
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0F766E]" aria-hidden="true" />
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
            className="h-4 w-4 accent-[#0F766E]"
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
                    ? 'border-[#0F766E] bg-[#0F766E]/8 ring-1 ring-[#0F766E]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">{copy.label}</span>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      selected
                        ? 'border-[#0F766E] bg-[#0F766E] text-white'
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

      {/* 2. Independent Accessibility & Display Toggles */}
      <section
        aria-labelledby="accessibility-section-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <h2 id="accessibility-section-heading" className="text-lg font-semibold text-slate-900">
          {t.preferencesPage.accessibilitySectionTitle}
        </h2>
        <p className="mt-1 text-sm text-slate-600">{t.preferencesPage.accessibilitySectionDesc}</p>

        <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200">
          {ACCESSIBILITY_FLAGS.map((flagKey) => {
            const enabled = preferences[flagKey];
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
                    enabled ? 'bg-[#0F766E]' : 'bg-slate-300'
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

      {/* 3. Preferred Language */}
      <section
        aria-labelledby="language-section-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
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
                    ? 'border-[#0F766E] bg-[#0F766E]/8 text-[#0F766E] ring-1 ring-[#0F766E]'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <span>{t.languages[lang]}</span>
                {selected && <Check className="h-4 w-4" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
