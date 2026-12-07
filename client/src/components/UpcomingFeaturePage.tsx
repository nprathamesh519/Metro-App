import type { LucideIcon } from 'lucide-react';
import { ArrowLeft, CheckCircle2, Info, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FeatureId } from '@shared/types';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { StatusBadge } from '@/components/StatusBadge';

type UpcomingFeatureId = Exclude<
  FeatureId,
  | 'home'
  | 'preferences'
  | 'aboutResponsibleAi'
  | 'visualNavigator'
  | 'aiAssistant'
  | 'journeyPlanner'
  | 'indoorNavigation'
  | 'journeyRecovery'
  | 'emergencyAssistance'
>;

interface UpcomingFeaturePageProps {
  featureId: UpcomingFeatureId;
  icon: LucideIcon;
}

export function UpcomingFeaturePage({ featureId, icon: Icon }: UpcomingFeaturePageProps) {
  const { t } = usePreferences();
  const { capabilities, loading } = useCapabilities();

  const featureCopy = t.upcomingPage.features[featureId];
  const capability = capabilities?.features[featureId];
  const geminiConfigured = capabilities?.gemini.configured ?? false;
  const transitLoaded = capabilities?.storage.transitDatasetLoaded ?? false;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#4285F4]/12 text-[#1E40AF]">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <StatusBadge tone="upcoming">{t.upcomingPage.badge}</StatusBadge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{featureCopy.title}</h1>
              <p className="mt-1 text-sm text-slate-600">{featureCopy.subtitle}</p>
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700">{featureCopy.summary}</p>
      </section>

      <section
        aria-labelledby="unavailable-notice-heading"
        className="rounded-2xl border border-[#FBBC05]/45 bg-[#FBBC05]/10 p-5"
      >
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#854D0E]" aria-hidden="true" />
          <div>
            <h2 id="unavailable-notice-heading" className="text-base font-semibold text-[#713F12]">
              {t.upcomingPage.unavailableNoticeTitle}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#713F12]">
              {t.upcomingPage.unavailableNoticeBody}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            {t.upcomingPage.plannedCapabilitiesTitle}
          </h2>
          <ul className="mt-3.5 space-y-2.5">
            {featureCopy.plannedItems.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            {t.upcomingPage.dependenciesTitle}
          </h2>
          <dl className="mt-3.5 divide-y divide-slate-100 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <dt className="font-medium text-slate-700">{t.upcomingPage.geminiDependencyLabel}</dt>
              <dd>
                {loading ? (
                  <StatusBadge tone="neutral">{t.status.checking}</StatusBadge>
                ) : capability && !capability.requiresGemini ? (
                  <StatusBadge tone="neutral">{t.common.notRequired}</StatusBadge>
                ) : geminiConfigured ? (
                  <StatusBadge tone="ai">{t.status.geminiReady}</StatusBadge>
                ) : (
                  <StatusBadge tone="warning">{t.status.geminiUnconfigured}</StatusBadge>
                )}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <dt className="font-medium text-slate-700">{t.upcomingPage.transitDependencyLabel}</dt>
              <dd>
                {loading ? (
                  <StatusBadge tone="neutral">{t.status.checking}</StatusBadge>
                ) : capability && !capability.requiresTransitData ? (
                  <StatusBadge tone="neutral">{t.common.notRequired}</StatusBadge>
                ) : transitLoaded ? (
                  <StatusBadge tone="ready">{t.status.transitLoaded}</StatusBadge>
                ) : (
                  <StatusBadge tone="warning">{t.status.transitUnpopulated}</StatusBadge>
                )}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <dt className="font-medium text-slate-700">{t.upcomingPage.personalizedContextLabel}</dt>
              <dd>
                <StatusBadge tone="ready">{t.upcomingPage.personalizedContextReady}</StatusBadge>
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.upcomingPage.backHomeCta}</span>
        </Link>
        <Link
          to="/preferences"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>{t.upcomingPage.customizePrefsCta}</span>
        </Link>
      </div>
    </div>
  );
}
