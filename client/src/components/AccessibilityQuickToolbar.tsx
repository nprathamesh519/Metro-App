import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  Contrast,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Type,
  Volume2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePreferences } from '@/context/PreferencesContext';
import { formatRouteSummary } from '@/context/PreferencesContext';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';

export function AccessibilityQuickToolbar() {
  const { preferences, journeyDraft, toggleFlag, t } = usePreferences();
  const [expanded, setExpanded] = useState(false);
  const speech = useSpeechSynthesis(preferences.language, {
    ratePreference: preferences.speechRate ?? 'normal',
  });

  const getCurrentPageReadableText = () => {
    const routeSummary = formatRouteSummary(journeyDraft?.selectedRoute);
    if (routeSummary) {
      return `${routeSummary}. ${t.transit.liveConfirmationWarning}`;
    }
    return t.home.welcomeSpokenText;
  };

  return (
    <section
      aria-label={t.quickToolbar.toolbarLabel}
      className="border-b border-slate-200 bg-slate-50/90 px-3 py-2 sm:px-6 print:hidden"
    >
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls="a11y-quick-actions-row"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
          <span>{t.quickToolbar.toggleBtn}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {/* Compact Status Indicators */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-600">
          {preferences.largeText && (
            <span className="rounded-md border border-[#7C3AED]/30 bg-[#7C3AED]/10 px-2 py-0.5 text-[#7C3AED]">
              {t.quickToolbar.largeTextShort}
            </span>
          )}
          {preferences.highContrast && (
            <span className="rounded-md border border-slate-900 bg-slate-900 px-2 py-0.5 text-white">
              {t.quickToolbar.highContrastShort}
            </span>
          )}
          {preferences.simplifiedInstructions && (
            <span className="rounded-md border border-[#7C3AED]/30 bg-[#7C3AED]/10 px-2 py-0.5 text-[#7C3AED]">
              {t.quickToolbar.simpleModeShort}
            </span>
          )}
        </div>
      </div>

      {expanded && (
        <div
          id="a11y-quick-actions-row"
          className="mx-auto mt-2 flex max-w-4xl flex-wrap items-center gap-2 pt-1"
        >
          {/* Read Aloud / Pause / Stop */}
          {speech.supported && speech.voiceAvailable ? (
            <>
              {!speech.speaking ? (
                <button
                  type="button"
                  onClick={() => speech.play(getCurrentPageReadableText())}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#7C3AED] bg-[#7C3AED] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.quickToolbar.readAloudBtn}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={speech.paused ? speech.resume : speech.pause}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100"
                  >
                    {speech.paused ? (
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {speech.paused ? t.quickToolbar.resumeBtn : t.quickToolbar.pauseBtn}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={speech.stop}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#EA4335] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.aiGuidance.stopVoice}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => speech.repeat(getCurrentPageReadableText())}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.quickToolbar.repeatBtn}</span>
              </button>
            </>
          ) : (
            <span className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
              {t.aiGuidance.voiceUnavailable}
            </span>
          )}

          {/* Larger Text Toggle */}
          <button
            type="button"
            aria-pressed={preferences.largeText}
            onClick={() => toggleFlag('largeText')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              preferences.largeText
                ? 'border-[#7C3AED] bg-[#7C3AED]/12 text-[#7C3AED]'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
            }`}
          >
            <Type className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.quickToolbar.largeTextBtn}</span>
          </button>

          {/* High Contrast Toggle */}
          <button
            type="button"
            aria-pressed={Boolean(preferences.highContrast)}
            onClick={() => toggleFlag('highContrast')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              preferences.highContrast
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
            }`}
          >
            <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.quickToolbar.highContrastBtn}</span>
          </button>

          {/* Simple Instructions Toggle */}
          <button
            type="button"
            aria-pressed={preferences.simplifiedInstructions}
            onClick={() => toggleFlag('simplifiedInstructions')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              preferences.simplifiedInstructions
                ? 'border-[#7C3AED] bg-[#7C3AED]/12 text-[#7C3AED]'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.quickToolbar.simpleModeBtn}</span>
          </button>

          {/* Visual Guidance Shortcut */}
          <Link
            to="/visual-navigator"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            <Camera className="h-3.5 w-3.5 text-[#7C3AED]" aria-hidden="true" />
            <span>{t.quickToolbar.visualGuidanceBtn}</span>
          </Link>
        </div>
      )}
    </section>
  );
}
