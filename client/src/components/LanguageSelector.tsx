import { Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '@shared/preferences';
import type { SupportedLanguage } from '@shared/types';
import { usePreferences } from '@/context/PreferencesContext';

interface LanguageSelectorProps {
  compact?: boolean;
}

const SHORT_LANG_LABELS: Record<SupportedLanguage, string> = {
  en: 'EN',
  mr: 'मरा',
  hi: 'हिं',
};

export function LanguageSelector({ compact = false }: LanguageSelectorProps) {
  const { preferences, setLanguage, t } = usePreferences();

  return (
    <div
      role="group"
      aria-label={t.home.languageLabel}
      className={`inline-flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white shadow-xs sm:gap-1 ${
        compact ? 'p-0.5 sm:p-1' : 'p-1'
      }`}
    >
      {!compact && (
        <span className="inline-flex items-center pl-2 pr-1 text-slate-500" aria-hidden="true">
          <Globe className="h-4 w-4" />
        </span>
      )}
      {SUPPORTED_LANGUAGES.map((lang: SupportedLanguage) => {
        const active = preferences.language === lang;
        return (
          <button
            key={lang}
            type="button"
            onClick={() => setLanguage(lang)}
            aria-pressed={active}
            aria-label={t.languages[lang]}
            className={`rounded-lg font-semibold transition-colors ${
              compact
                ? 'min-h-[32px] px-1.5 py-1 text-[11px] sm:min-h-[36px] sm:min-w-[44px] sm:px-2.5 sm:text-xs'
                : 'min-h-[36px] px-2 py-1.5 text-xs sm:min-w-[44px] sm:px-2.5'
            } ${
              active
                ? 'bg-[#0F766E] text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {compact ? (
              <>
                <span className="sm:hidden">{SHORT_LANG_LABELS[lang]}</span>
                <span className="hidden sm:inline">{t.languages[lang]}</span>
              </>
            ) : (
              t.languages[lang]
            )}
          </button>
        );
      })}
    </div>
  );
}
