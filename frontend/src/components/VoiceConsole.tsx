import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { parseVoiceCommand } from '../engines/commandEngine.ts';
import {
  isSpeechRecognitionSupported,
  startPersistentVoiceListener,
  stopSpeaking,
} from '../engines/speechEngine.ts';
import { LANGUAGE_OPTIONS } from '../i18n/translations.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { LanguageCode, TrustedContact } from '../types.ts';

interface VoiceConsoleProps {
  language: LanguageCode;
  contacts: TrustedContact[];
  t: TranslationBundle;
  guidanceText: string;
  micConsentGranted: boolean;
  onLanguageChange: (language: LanguageCode) => void;
  onRequestConsent: (pendingAction: () => void) => void;
  onSpeakGuidance: (text: string) => void;
  onSubmitCommand: (commandText: string) => void;
  isUnclearState: boolean;
}

type MicPhase = 'idle' | 'starting' | 'ready' | 'hearing';

export function VoiceConsole({
  language,
  contacts,
  t,
  guidanceText,
  micConsentGranted,
  onLanguageChange,
  onRequestConsent,
  onSpeakGuidance,
  onSubmitCommand,
  isUnclearState,
}: VoiceConsoleProps) {
  const [micPhase, setMicPhase] = useState<MicPhase>('idle');
  const [handsFreeMode, setHandsFreeMode] = useState(true);
  const [interimText, setInterimText] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [localeNotice, setLocaleNotice] = useState<string | null>(null);

  const stopRecRef = useRef<(() => void) | null>(null);
  const handsFreeRef = useRef(true);
  const contactsRef = useRef(contacts);
  const autoStartedRef = useRef(false);

  handsFreeRef.current = handsFreeMode;
  contactsRef.current = contacts;

  const micSupported = isSpeechRecognitionSupported();
  const isListening = micPhase !== 'idle';

  function evaluateAlternatives(alternatives: string[]): {
    delayMs: number;
    bestText: string;
  } {
    for (const candidate of alternatives) {
      const parsed = parseVoiceCommand(candidate, contactsRef.current);
      if (
        parsed.intent === 'CHECK_BALANCE' ||
        parsed.intent === 'VIEW_HISTORY' ||
        parsed.intent === 'OPEN_CONTACTS' ||
        parsed.intent === 'OPEN_SETTINGS' ||
        parsed.intent === 'CONFIRM' ||
        parsed.intent === 'CANCEL' ||
        parsed.intent === 'REPEAT' ||
        parsed.intent === 'HELP'
      ) {
        return { delayMs: 0, bestText: candidate };
      }
      if (parsed.intent === 'SEND_MONEY' && parsed.matchedContact && parsed.amount) {
        return { delayMs: 300, bestText: candidate };
      }
      if (parsed.intent === 'PAY_BILL' && (parsed.matchedContact || parsed.billCategory)) {
        return { delayMs: 300, bestText: candidate };
      }
    }

    return { delayMs: 500, bestText: alternatives[0] || '' };
  }

  function startHotListener(targetLang: LanguageCode) {
    stopRecRef.current?.();
    setMicError(null);
    setInterimText('');
    setMicPhase('starting');

    stopRecRef.current = startPersistentVoiceListener({
      language: targetLang,
      continuousMode: () => handsFreeRef.current,
      onAudioReady: () => {
        setMicPhase((prev) => (prev === 'starting' ? 'ready' : prev));
      },
      onSpeechDetected: () => {
        setMicPhase('hearing');
      },
      onSpeechEnded: () => {
        setMicPhase((prev) => (prev === 'hearing' ? 'ready' : prev));
      },
      onLocaleFallback: (notice) => {
        setLocaleNotice(notice);
      },
      onInterim: (text) => {
        setInterimText(text);
        if (text) setMicPhase('hearing');
      },
      evaluateCommand: evaluateAlternatives,
      onCommandCommitted: (finalText) => {
        setInterimText('');
        onSubmitCommand(finalText);
        if (handsFreeRef.current) {
          setMicPhase('ready');
        }
      },
      onError: (msg) => {
        setMicError(msg);
        setMicPhase('idle');
      },
      onStopped: () => {
        setInterimText('');
        setMicPhase('idle');
      },
    });
  }

  useEffect(() => {
    if (micConsentGranted && micSupported && !autoStartedRef.current) {
      autoStartedRef.current = true;
      startHotListener(language);
    }
  }, [micConsentGranted, micSupported]);

  useEffect(() => {
    setLocaleNotice(null);
    if (isListening) {
      startHotListener(language);
    }
  }, [language]);

  useEffect(() => {
    return () => {
      stopRecRef.current?.();
    };
  }, []);

  function handleMicToggle() {
    if (isListening) {
      stopRecRef.current?.();
      stopRecRef.current = null;
      setMicPhase('idle');
      return;
    }

    stopSpeaking();

    if (!micConsentGranted) {
      onRequestConsent(() => startHotListener(language));
      return;
    }

    startHotListener(language);
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualInput.trim()) return;
    const cmd = manualInput.trim();
    setManualInput('');
    onSubmitCommand(cmd);
  }

  const micStatusLabel =
    micPhase === 'starting'
      ? 'Connecting microphone...'
      : micPhase === 'ready'
      ? 'Microphone live — speak anytime'
      : micPhase === 'hearing'
      ? t.voiceConsole.listeningNow
      : t.voiceConsole.subtitle;

  return (
    <section
      aria-label="Voice Guidance Console"
      className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5"
    >
      {/* Top Row: Guidance Readout + Prominent UPI Voice Trigger */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <Mic className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F1E3D]">
                {t.voiceConsole.title}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="voice-lang-select" className="text-sm font-medium text-slate-600">
                Language:
              </label>
              <select
                id="voice-lang-select"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                className="min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-sm sm:text-base font-semibold text-slate-900 cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel} ({opt.englishName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Spoken Guidance Message */}
          <div
            role="status"
            aria-live="polite"
            className={`py-3 px-4 rounded-xl ${
              isUnclearState
                ? 'bg-amber-50 text-amber-950'
                : 'bg-[#F4F7FA] text-slate-900'
            }`}
          >
            <p className="text-base sm:text-lg font-medium leading-relaxed">
              {guidanceText}
            </p>
            {interimText && (
              <p className="mt-1.5 text-base font-bold text-blue-700">
                Heard: “{interimText}”
              </p>
            )}
          </div>

          {/* Voice Playback & Mode Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSpeakGuidance(guidanceText)}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold text-sm sm:text-base cursor-pointer transition-colors whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4 text-blue-700 shrink-0" />
              <span>{t.voiceConsole.replayVoice}</span>
            </button>

            <button
              type="button"
              onClick={() => stopSpeaking()}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-sm sm:text-base cursor-pointer transition-colors whitespace-nowrap"
            >
              <VolumeX className="w-4 h-4 text-slate-600 shrink-0" />
              <span>{t.voiceConsole.stopVoice}</span>
            </button>

            <button
              type="button"
              onClick={() => setHandsFreeMode((prev) => !prev)}
              aria-pressed={handsFreeMode}
              className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border font-semibold text-sm cursor-pointer transition-colors whitespace-nowrap ${
                handsFreeMode
                  ? 'bg-blue-50 border-blue-200 text-blue-800'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <span>
                {handsFreeMode ? 'Hands-Free Listen: On' : 'Single Tap Mode'}
              </span>
            </button>
          </div>
        </div>

        {/* Big Fintech Voice Action Trigger */}
        <div className="flex flex-col items-center gap-2.5 lg:w-64 shrink-0">
          <button
            type="button"
            disabled={!micSupported}
            onClick={handleMicToggle}
            className={`w-full min-h-[108px] px-6 py-4 rounded-2xl font-bold text-base sm:text-lg transition-colors flex flex-col items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isListening
                ? 'bg-red-600 hover:bg-red-700 text-white shadow-sm'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
            }`}
          >
            {isListening ? (
              <>
                <Square className="w-7 h-7 fill-current" />
                <span>{t.voiceConsole.tapToStop}</span>
              </>
            ) : micSupported ? (
              <>
                <Mic className="w-8 h-8" />
                <span>{t.voiceConsole.startSpeaking}</span>
              </>
            ) : (
              <>
                <MicOff className="w-7 h-7" />
                <span>{t.voiceConsole.startSpeaking}</span>
              </>
            )}
          </button>

          {isListening && (
            <div
              className="w-full flex items-center justify-center gap-1.5 h-2"
              aria-hidden="true"
            >
              {[0, 1, 2, 3, 4].map((idx) => (
                <span
                  key={idx}
                  className={`flex-1 h-1.5 rounded-full transition-colors duration-100 ${
                    micPhase === 'hearing'
                      ? 'bg-blue-600'
                      : micPhase === 'ready' && idx % 2 === 0
                      ? 'bg-blue-400'
                      : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
          )}

          <p
            className={`text-xs sm:text-sm font-semibold text-center ${
              micPhase === 'ready' || micPhase === 'hearing'
                ? 'text-blue-700'
                : 'text-slate-600'
            }`}
          >
            {micStatusLabel}
          </p>
        </div>
      </div>

      {/* Notices */}
      {!micSupported && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-sm sm:text-base font-medium">
          {t.voiceConsole.micUnsupported}
        </div>
      )}
      {localeNotice && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-sm sm:text-base font-medium">
          {localeNotice}
        </div>
      )}
      {micError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm sm:text-base font-medium flex items-center justify-between gap-3">
          <span>{micError}</span>
          <button
            type="button"
            onClick={() => {
              setMicError(null);
              handleMicToggle();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-900 font-semibold text-sm cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Quick Spoken Prompts + Text Input */}
      <div className="pt-4 border-t border-slate-100 space-y-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-slate-600 mr-1">
            {t.voiceConsole.trySayingLabel}
          </span>
          {t.voiceConsole.sampleCommands.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => onSubmitCommand(sample.command)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F4F7FA] hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-slate-900 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              “{sample.label}”
            </button>
          ))}
        </div>

        <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder={t.voiceConsole.typeCommandPlaceholder}
            aria-label={t.voiceConsole.typeCommandPlaceholder}
            className="flex-1 min-h-[48px] px-4 rounded-xl border border-slate-200 bg-[#F4F7FA] focus:bg-white text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600"
          />
          <button
            type="submit"
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#0F1E3D] hover:bg-[#172B54] text-white font-bold text-base whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {t.voiceConsole.runCommand}
          </button>
        </form>

        <p className="flex items-center gap-2 text-xs sm:text-sm text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t.voiceConsole.privacyNote}</span>
        </p>
      </div>
    </section>
  );
}
