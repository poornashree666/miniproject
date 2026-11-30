import type { LanguageCode, SpeechSpeedPreference } from '../types.ts';

const LOCALE_MAP: Record<LanguageCode, string> = {
  en: 'en-IN',
  kn: 'kn-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  ml: 'ml-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
};

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [subIndex: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex?: number;
  results: {
    [index: number]: BrowserSpeechRecognitionResult;
    length: number;
  };
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onaudiostart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

// Pre-warm speech synthesis voice list on load
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
}

let activeTtsSpeaking = false;
let lastTtsEndedAt = 0;

export function isTtsBusy(): boolean {
  return activeTtsSpeaking || Date.now() - lastTtsEndedAt < 600;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
  activeTtsSpeaking = false;
  lastTtsEndedAt = 0;
}

export function speakGuidance(
  text: string,
  language: LanguageCode,
  speed: SpeechSpeedPreference = 'slow',
  onEnd?: () => void
): void {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    activeTtsSpeaking = false;
    onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  activeTtsSpeaking = true;

  const utterance = new SpeechSynthesisUtterance(text);
  const targetLocale = LOCALE_MAP[language];
  utterance.lang = targetLocale;
  utterance.rate = speed === 'slow' ? 0.88 : 1.02;
  utterance.pitch = 1.0;

  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    const exact = voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase());
    const langPrefix = voices.find((v) =>
      v.lang.toLowerCase().startsWith(language.toLowerCase())
    );
    const chosen = exact || langPrefix;
    if (chosen) {
      utterance.voice = chosen;
    }
  }

  utterance.onend = () => {
    activeTtsSpeaking = false;
    lastTtsEndedAt = Date.now();
    onEnd?.();
  };
  utterance.onerror = () => {
    activeTtsSpeaking = false;
    lastTtsEndedAt = Date.now();
    onEnd?.();
  };

  window.speechSynthesis.speak(utterance);
}

export function startPersistentVoiceListener(params: {
  language: LanguageCode;
  continuousMode: () => boolean;
  onAudioReady: () => void;
  onSpeechDetected: () => void;
  onSpeechEnded?: () => void;
  onLocaleFallback: (notice: string) => void;
  onInterim: (text: string) => void;
  evaluateCommand: (alternatives: string[]) => { delayMs: number; bestText: string };
  onCommandCommitted: (text: string) => void;
  onError: (message: string) => void;
  onStopped: () => void;
}): () => void {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    params.onError('Speech recognition is not supported in this browser.');
    params.onStopped();
    return () => {};
  }

  let disposed = false;
  let activeRecognition: BrowserSpeechRecognition | null = null;
  let committedResultIndex = -1;
  let commitTimer: ReturnType<typeof setTimeout> | null = null;
  let retriedWithFallback = false;
  let currentLocale = LOCALE_MAP[params.language];

  const clearCommitTimer = () => {
    if (commitTimer !== null) {
      clearTimeout(commitTimer);
      commitTimer = null;
    }
  };

  const commitAtIndex = (text: string, upToIndex: number) => {
    const clean = text.trim();
    if (disposed || !clean || upToIndex <= committedResultIndex) return;
    committedResultIndex = upToIndex;
    clearCommitTimer();
    params.onInterim('');
    params.onCommandCommitted(clean);

    // If single-tap mode, close mic after command; otherwise keep WebSocket hot & open!
    if (!params.continuousMode()) {
      disposed = true;
      try {
        activeRecognition?.abort();
      } catch {
        // Ignore abort
      }
      params.onStopped();
    }
  };

  const launch = (locale: string) => {
    if (disposed) return;
    currentLocale = locale;
    committedResultIndex = -1;
    clearCommitTimer();

    const recognition = new Ctor();
    activeRecognition = recognition;
    recognition.lang = locale;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;
    // Keep WebSocket open continuously so there is 0ms cold-start when user speaks
    recognition.continuous = true;

    recognition.onaudiostart = () => {
      if (!disposed) params.onAudioReady();
    };

    recognition.onspeechstart = () => {
      if (!disposed && !isTtsBusy()) {
        params.onSpeechDetected();
      }
    };

    recognition.onspeechend = () => {
      if (!disposed) params.onSpeechEnded?.();
    };

    recognition.onresult = (event) => {
      if (disposed) return;

      const lastIdx = event.results.length - 1;
      if (lastIdx <= committedResultIndex) return;

      const lastIsFinal = Boolean(event.results[lastIdx]?.isFinal);

      // Ignore speaker echo while TTS guidance is talking without blocking future user speech on an interim slot
      if (isTtsBusy()) {
        if (lastIsFinal) {
          committedResultIndex = lastIdx;
        }
        clearCommitTimer();
        params.onInterim('');
        return;
      }

      let combinedPrimary = '';
      const latestAlternatives: string[] = [];

      for (let i = committedResultIndex + 1; i < event.results.length; i += 1) {
        const result = event.results[i];
        const primary = result[0]?.transcript ?? '';
        combinedPrimary += (combinedPrimary ? ' ' : '') + primary.trim();
        if (i === lastIdx) {
          for (let alt = 0; alt < result.length; alt += 1) {
            const altText = result[alt]?.transcript?.trim();
            if (altText) latestAlternatives.push(altText);
          }
        }
      }

      const display = combinedPrimary.trim();
      if (!display) return;

      params.onSpeechDetected();
      params.onInterim(display);

      // Build candidate transcripts combining earlier uncommitted segments + each alternative
      const prefixSegments: string[] = [];
      for (let i = committedResultIndex + 1; i < lastIdx; i += 1) {
        const seg = event.results[i][0]?.transcript?.trim();
        if (seg) prefixSegments.push(seg);
      }
      const prefix = prefixSegments.join(' ');
      const candidates = Array.from(
        new Set(
          [
            display,
            ...latestAlternatives.map((alt) => (prefix ? `${prefix} ${alt}` : alt)),
          ].filter(Boolean)
        )
      );

      const decision = params.evaluateCommand(candidates);

      // Wait until the browser finalizes the current speech segment so names (e.g. Mahesh)
      // and multi-word Kannada sentences are never cut off mid-word
      if (lastIsFinal) {
        commitAtIndex(decision.bestText, lastIdx);
        return;
      }

      clearCommitTimer();
      const targetText = decision.bestText;
      const targetIdx = lastIdx;
      const fallbackWaitMs = Math.max(decision.delayMs, 1800);
      commitTimer = setTimeout(() => {
        commitAtIndex(targetText, targetIdx);
      }, fallbackWaitMs);
    };

    recognition.onerror = (event) => {
      clearCommitTimer();
      if (disposed) return;

      if (
        (event.error === 'language-not-supported' || event.error === 'service-not-allowed') &&
        locale !== 'en-IN' &&
        !retriedWithFallback
      ) {
        retriedWithFallback = true;
        params.onLocaleFallback(
          `Your browser does not have the ${locale} voice pack — listening with Indian English (en-IN) fallback.`
        );
        launch('en-IN');
        return;
      }

      if (event.error === 'not-allowed') {
        disposed = true;
        params.onError(
          'Microphone permission was denied. Please allow microphone access in your browser bar.'
        );
        params.onStopped();
        return;
      }

      // On transient 'no-speech' or 'network' or 'aborted', let onend restart silently if continuous
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        if (!params.continuousMode()) {
          disposed = true;
          params.onError(`Voice capture paused (${event.error}). Please tap Start Speaking again.`);
          params.onStopped();
        }
      }
    };

    recognition.onend = () => {
      clearCommitTimer();
      if (disposed) return;
      if (retriedWithFallback && activeRecognition !== recognition) return;

      if (params.continuousMode()) {
        // Keep microphone hot continuously with minimal 20ms gap
        setTimeout(() => {
          if (!disposed) {
            launch(currentLocale);
          }
        }, 20);
      } else {
        disposed = true;
        params.onStopped();
      }
    };

    try {
      recognition.start();
    } catch {
      clearCommitTimer();
      disposed = true;
      params.onError('Microphone could not start. Please try again.');
      params.onStopped();
    }
  };

  launch(currentLocale);

  return () => {
    disposed = true;
    clearCommitTimer();
    try {
      activeRecognition?.abort();
    } catch {
      // Ignore abort
    }
    params.onStopped();
  };
}
