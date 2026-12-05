import { RefreshCw, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';

export function OfflineAiNotice() {
  const { isOnline, loading, refresh } = useCapabilities();
  const { t } = usePreferences();

  if (isOnline) {
    return null;
  }

  return (
    <section
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EA4335]/40 bg-[#EA4335]/10 p-4 text-sm text-[#991B1B]"
    >
      <div className="flex items-start gap-2.5">
        <WifiOff className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-bold">{t.status.offline}</p>
          <p className="mt-0.5 text-xs">{t.offlineCard.aiOfflineDisabledNote}</p>
          <Link
            to="/journey-planner"
            className="mt-1 inline-block text-xs font-bold underline hover:opacity-80"
          >
            {t.offlineCard.viewSavedJourneyCta}
          </Link>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void refresh()}
        disabled={loading}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#EA4335]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-red-50 disabled:opacity-60"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
        <span>{t.offlineCard.retryConnectionBtn}</span>
      </button>
    </section>
  );
}
