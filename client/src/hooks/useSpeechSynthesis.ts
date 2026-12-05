import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SupportedLanguage } from '@shared/types';

const LANG_PREFIXES: Record<SupportedLanguage, string[]> = {
  en: ['en-in', 'en-gb', 'en-us', 'en'],
  mr: ['mr-in', 'mr'],
  hi: ['hi-in', 'hi'],
};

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

export function useSpeechSynthesis(language: SupportedLanguage) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() =>
    supported ? window.speechSynthesis.getVoices() : [],
  );
  const [speaking, setSpeaking] = useState(false);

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

  // If voices array is loaded and non-empty, we know with certainty whether the language voice exists.
  // If voices hasn't loaded yet (empty array), allow attempting synthesis with utterance.lang.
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
    setSpeaking(false);
  }, [supported]);

  const play = useCallback(
    (text: string) => {
      if (!supported || !text.trim()) {
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang =
        matchedVoice?.lang ?? (language === 'mr' ? 'mr-IN' : language === 'hi' ? 'hi-IN' : 'en-IN');
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
      utterance.rate = 0.96;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    [language, matchedVoice, supported],
  );

  return {
    supported,
    voiceAvailable,
    matchedVoiceName: matchedVoice?.name ?? null,
    speaking,
    play,
    stop,
  };
}
