import { AlertTriangle, Compass, RefreshCw, Route, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';

interface OfflineAiNoticeProps {
  reason?: string;
}

export function OfflineAiNotice({ reason }: OfflineAiNoticeProps) {
  const { isOnline, loading, refresh } = useCapabilities();
  const { t } = usePreferences();

  if (isOnline) {
    return null;
  }

  return (
    <section
      role="status"
      aria-live="polite"
      className="rounded-2xl border-2 border-[#FBBC05]/55 bg-[#FBBC05]/12 p-4 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FBBC05]/25 text-[#854D0E]">
            <WifiOff className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#713F12]">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {t.status.offline} — {t.status.apiDisconnected}
              </span>
            </div>
            <p className="text-sm text-[#713F12]">{reason ?? t.offlineCard.aiOfflineDisabledNote}</p>
            <div className="flex flex-wrap gap-2 pt-1.5">
              <Link
                to="/journey-planner"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#854D0E]/25 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Route className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                <span>{t.offlineCard.viewSavedJourneyCta}</span>
              </Link>
              <Link
                to="/indoor-navigation"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#854D0E]/25 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Compass className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
                <span>{t.nav.indoorNavigation}</span>
              </Link>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#854D0E]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#713F12] hover:bg-amber-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{t.offlineCard.retryConnectionBtn}</span>
        </button>
      </div>
    </section>
  );
}
