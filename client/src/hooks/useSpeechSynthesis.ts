import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SpeechRatePreference, SupportedLanguage } from '@shared/types';

const LANG_PREFIXES: Record<SupportedLanguage, string[]> = {
  en: ['en-in', 'en-gb', 'en-us', 'en'],
  mr: ['mr-in', 'mr'],
  hi: ['hi-in', 'hi'],
};

const RATE_MAP: Record<SpeechRatePreference, number> = {
  slow: 0.76,
  normal: 0.96,
  fast: 1.15,
};

const LAST_SPOKEN_STORAGE_KEY = 'metromitra.lastSpoken.v1';

function readStoredSpeechRate(): SpeechRatePreference {
  if (typeof window === 'undefined') {
    return 'normal';
  }
  try {
    const raw = window.localStorage.getItem('metromitra.preferences.v1');
    if (!raw) return 'normal';
    const parsed = JSON.parse(raw) as { speechRate?: unknown };
    if (parsed.speechRate === 'slow' || parsed.speechRate === 'normal' || parsed.speechRate === 'fast') {
      return parsed.speechRate;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'normal';
}

export function getLastSpokenInstruction(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(LAST_SPOKEN_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function recordSpokenInstruction(text: string): void {
  if (typeof window === 'undefined' || !text.trim()) return;
  try {
    window.sessionStorage.setItem(LAST_SPOKEN_STORAGE_KEY, text.trim());
    window.dispatchEvent(new CustomEvent('metromitra:spoken', { detail: text.trim() }));
  } catch {
    // Ignore sessionStorage errors
  }
}

function findBestVoice(
  voices: SpeechSynthesisVoice[],
  language: SupportedLanguage,
): SpeechSynthesisVoice | null {
  if (voices.length === 0) {
    return null;
  }
  const prefixes = LANG_PREFIXES[language];
  for (const prefix of prefixes) {
    const exact = voices.find((v) => v.lang.toLowerCase() === prefix);
    if (exact) {
      return exact;
    }
    const partial = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (partial) {
      return partial;
    }
  }
  return null;
}

export function useSpeechSynthesis(
  language: SupportedLanguage,
  options?: { ratePreference?: SpeechRatePreference },
) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() =>
    supported ? window.speechSynthesis.getVoices() : [],
  );
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [lastSpokenText, setLastSpokenText] = useState<string>(() => getLastSpokenInstruction());
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    const syncSpoken = () => setLastSpokenText(getLastSpokenInstruction());
    window.addEventListener?.('metromitra:spoken', syncSpoken);
    return () => window.removeEventListener?.('metromitra:spoken', syncSpoken);
  }, []);

  useEffect(() => {
    if (!supported) {
      return;
    }

    const updateVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };

    updateVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', updateVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', updateVoices);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const matchedVoice = useMemo(() => findBestVoice(voices, language), [language, voices]);

  const voiceAvailable = useMemo(() => {
    if (!supported) {
      return false;
    }
    if (voices.length === 0) {
      return true;
    }
    return matchedVoice !== null;
  }, [matchedVoice, supported, voices.length]);

  const stop = useCallback(() => {
    if (!supported) {
      return;
    }
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setSpeaking(false);
    setPaused(false);
  }, [supported]);

  const pause = useCallback(() => {
    if (!supported || !speaking) {
      return;
    }
    window.speechSynthesis.pause?.();
    setPaused(true);
  }, [speaking, supported]);

  const resume = useCallback(() => {
    if (!supported || !paused) {
      return;
    }
    window.speechSynthesis.resume?.();
    setPaused(false);
  }, [paused, supported]);

  const play = useCallback(
    (text: string, rateOverride?: SpeechRatePreference) => {
      if (!supported || !text.trim()) {
        return;
      }
      const clean = text.trim();
      window.speechSynthesis.cancel();
      recordSpokenInstruction(clean);
      setLastSpokenText(clean);

      const ratePref = rateOverride ?? options?.ratePreference ?? readStoredSpeechRate();
      const utterance = new SpeechSynthesisUtterance(clean);
      utteranceRef.current = utterance;
      utterance.lang =
        matchedVoice?.lang ?? (language === 'mr' ? 'mr-IN' : language === 'hi' ? 'hi-IN' : 'en-IN');
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
      utterance.rate = RATE_MAP[ratePref] ?? 0.96;
      utterance.onstart = () => {
        setSpeaking(true);
        setPaused(false);
      };
      utterance.onpause = () => setPaused(true);
      utterance.onresume = () => setPaused(false);
      utterance.onend = () => {
        setSpeaking(false);
        setPaused(false);
      };
      utterance.onerror = () => {
        setSpeaking(false);
        setPaused(false);
      };
      setSpeaking(true);
      setPaused(false);
      window.speechSynthesis.speak(utterance);
    },
    [language, matchedVoice, options?.ratePreference, supported],
  );

  const repeat = useCallback(
    (fallbackText?: string) => {
      const target = lastSpokenText || getLastSpokenInstruction() || fallbackText || '';
      if (target.trim()) {
        play(target);
      }
    },
    [lastSpokenText, play],
  );

  return {
    supported,
    voiceAvailable,
    matchedVoiceName: matchedVoice?.name ?? null,
    speaking,
    paused,
    lastSpokenText,
    play,
    pause,
    resume,
    stop,
    repeat,
  };
}
