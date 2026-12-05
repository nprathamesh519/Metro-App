import { CheckCircle2, Layers, ShieldCheck, Users } from 'lucide-react';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { StatusBadge } from '@/components/StatusBadge';

export function AboutPage() {
  const { t } = usePreferences();
  const { capabilities, apiReachable } = useCapabilities();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="ready">{t.brand.phaseBadge}</StatusBadge>
          <StatusBadge tone={capabilities?.gemini.configured ? 'ai' : 'neutral'}>
            {capabilities?.gemini.configured
              ? t.status.geminiReady
              : t.status.geminiUnconfigured}
          </StatusBadge>
        </div>
        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
          {t.aboutPage.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.aboutPage.subtitle}</p>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">{t.aboutPage.missionTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">{t.aboutPage.missionBody}</p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">{t.aboutPage.audienceTitle}</h2>
          </div>
          <ul className="mt-3 space-y-2">
            {t.aboutPage.audienceItems.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-slate-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">{t.aboutPage.principlesTitle}</h2>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {t.aboutPage.principles.map((item) => (
            <div key={item.title} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#4285F4]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-900">
              {t.aboutPage.architectureTitle}
            </h2>
          </div>
          <StatusBadge tone={apiReachable ? 'ready' : 'warning'}>
            {apiReachable ? t.status.apiConnected : t.status.apiDisconnected}
          </StatusBadge>
        </div>
        <dl className="mt-4 divide-y divide-slate-100 text-sm">
          {t.aboutPage.architectureItems.map((row) => (
            <div key={row.label} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between">
              <dt className="font-semibold text-slate-800">{row.label}</dt>
              <dd className="text-slate-600">{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
