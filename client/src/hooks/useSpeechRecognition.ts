import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupportedLanguage } from '@shared/types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

const SPEECH_LANG_MAP: Record<SupportedLanguage, string> = {
  en: 'en-IN',
  mr: 'mr-IN',
  hi: 'hi-IN',
};

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function useSpeechRecognition(language: SupportedLanguage) {
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [listening, setListening] = useState(false);

  const supported = getSpeechRecognitionCtor() !== null;

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already-stopped recognition errors
    }
    setListening(false);
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const startListening = useCallback(
    (onTranscript: (text: string) => void, onError?: (errorCode: string) => void) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        onError?.('unsupported');
        return;
      }

      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore
      }

      const recognition = new Ctor();
      recognition.lang = SPEECH_LANG_MAP[language];
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      recognition.continuous = false;

      let receivedResult = false;

      recognition.onresult = (event) => {
        receivedResult = true;
        const firstResult = event.results?.[0];
        const transcript = firstResult?.[0]?.transcript?.trim() ?? '';
        setListening(false);
        if (transcript) {
          onTranscript(transcript);
        } else {
          onError?.('no-speech');
        }
      };

      recognition.onerror = (event) => {
        setListening(false);
        onError?.(event.error || 'unknown');
      };

      recognition.onend = () => {
        setListening(false);
        if (!receivedResult) {
          // Wait cleanly; no-speech or user stop already fires onerror when empty
        }
      };

      recognitionRef.current = recognition;
      setListening(true);

      try {
        recognition.start();
      } catch {
        setListening(false);
        onError?.('start-failed');
      }
    },
    [language],
  );

  return {
    supported,
    listening,
    startListening,
    stopListening,
  };
}
