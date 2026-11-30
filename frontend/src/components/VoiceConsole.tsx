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
type SpeechInputChoice = 'auto' | LanguageCode;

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
  const [speechInputLang, setSpeechInputLang] = useState<SpeechInputChoice>('auto');
  const [autoEnglishFallback, setAutoEnglishFallback] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [lastHeardText, setLastHeardText] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [localeNotice, setLocaleNotice] = useState<string | null>(null);

  const stopRecRef = useRef<(() => void) | null>(null);
  const handsFreeRef = useRef(true);
  const contactsRef = useRef(contacts);
  const autoStartedRef = useRef(false);
  const speechInputLangRef = useRef<SpeechInputChoice>('auto');
  const consecutiveUnclearRef = useRef(0);

  const effectiveSpeechLang: LanguageCode =
    speechInputLang !== 'auto'
      ? speechInputLang
      : autoEnglishFallback
      ? 'en'
      : language;

  const effectiveLangRef = useRef<LanguageCode>(effectiveSpeechLang);

  handsFreeRef.current = handsFreeMode;
  contactsRef.current = contacts;
  speechInputLangRef.current = speechInputLang;
  effectiveLangRef.current = effectiveSpeechLang;

  const activeAppLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ?? LANGUAGE_OPTIONS[0];
  const activeSpeechLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === effectiveSpeechLang) ?? LANGUAGE_OPTIONS[0];

  const micSupported = isSpeechRecognitionSupported();
  const isListening = micPhase !== 'idle';

  function evaluateAlternatives(alternatives: string[]): {
    delayMs: number;
    bestText: string;
  } {
    let bestScore = -1;
    let bestText = alternatives[0] || '';

    for (const candidate of alternatives) {
      const parsed = parseVoiceCommand(candidate, contactsRef.current);
      let score = 0;

      if (
        parsed.intent === 'CONFIRM' ||
        parsed.intent === 'CANCEL' ||
        parsed.intent === 'REPEAT' ||
        parsed.intent === 'HELP' ||
        parsed.intent === 'CHECK_BALANCE' ||
        parsed.intent === 'VIEW_HISTORY' ||
        parsed.intent === 'OPEN_CONTACTS' ||
        parsed.intent === 'OPEN_SETTINGS'
      ) {
        score = 80;
      } else if (parsed.intent === 'PAY_BILL') {
        score = parsed.matchedContact || parsed.billCategory ? 85 : 50;
      } else if (parsed.intent === 'SEND_MONEY') {
        if (parsed.matchedContact && parsed.amount) score = 95;
        else if (parsed.matchedContact) score = 75;
        else if (parsed.spokenRecipientHint && parsed.amount) score = 70;
        else if (parsed.amount || parsed.spokenRecipientHint) score = 45;
        else score = 20;
      } else {
        score = 0;
      }

      if (score > bestScore) {
        bestScore = score;
        bestText = candidate;
      }
    }

    return { delayMs: 1800, bestText };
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
        setLastHeardText(finalText);
        const parsed = parseVoiceCommand(finalText, contactsRef.current);
        if (parsed.intent === 'UNCLEAR' || parsed.needsClarification) {
          if (speechInputLangRef.current === 'auto' && language !== 'en') {
            consecutiveUnclearRef.current = 0;
            if (effectiveLangRef.current !== 'en') {
              setAutoEnglishFallback(true);
              setLocaleNotice(
                `Switched microphone to All-India Mixed / English (en-IN). Screen and voice guidance stay in ${activeAppLangOption.nativeLabel}.`
              );
            } else {
              setAutoEnglishFallback(false);
              setLocaleNotice(
                `Switched microphone back to ${activeAppLangOption.nativeLabel}.`
              );
            }
          }
        } else {
          consecutiveUnclearRef.current = 0;
        }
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
      startHotListener(effectiveSpeechLang);
    }
  }, [micConsentGranted, micSupported]);

  useEffect(() => {
    setAutoEnglishFallback(false);
    consecutiveUnclearRef.current = 0;
    setLocaleNotice(null);
  }, [language]);

  useEffect(() => {
    if (isListening) {
      startHotListener(effectiveSpeechLang);
    }
  }, [effectiveSpeechLang]);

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
      onRequestConsent(() => startHotListener(effectiveSpeechLang));
      return;
    }

    startHotListener(effectiveSpeechLang);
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
      ? `Mic live (${activeSpeechLangOption.nativeLabel}) — speak anytime`
      : micPhase === 'hearing'
      ? effectiveSpeechLang === language
        ? t.voiceConsole.listeningNow
        : `Listening in ${activeSpeechLangOption.englishName}...`
      : t.voiceConsole.subtitle;

  return (
    <section
      aria-label="Voice Guidance Console"
      className="bg-white border border-[#E2E8E5] rounded-2xl overflow-hidden shadow-sm"
    >
      {/* Top Acoustic Microphone Studio Header */}
      <div className="bg-[#0B2B26] text-white p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 text-emerald-300 flex items-center justify-center shrink-0">
              <Mic className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white truncate">
              {t.voiceConsole.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setHandsFreeMode((prev) => !prev)}
            aria-pressed={handsFreeMode}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 border ${
              handsFreeMode
                ? 'bg-[#0D7A5F] border-emerald-400/40 text-white'
                : 'bg-white/10 border-white/20 text-emerald-100 hover:bg-white/15'
            }`}
          >
            {handsFreeMode ? 'Hands-Free: On' : 'Single Tap'}
          </button>
        </div>

        {/* Big High-Contrast Voice Action Trigger */}
        <button
          type="button"
          disabled={!micSupported}
          onClick={handleMicToggle}
          className={`w-full min-h-[100px] px-5 py-4 rounded-xl font-bold text-base sm:text-lg transition-colors flex flex-col items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            isListening
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-[#0D7A5F] hover:bg-[#0F8C6D] text-white'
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
                    ? 'bg-emerald-300'
                    : micPhase === 'ready' && idx % 2 === 0
                    ? 'bg-emerald-400/70'
                    : 'bg-white/20'
                }`}
              />
            ))}
          </div>
        )}

        <p
          className={`text-xs sm:text-sm font-medium text-center ${
            micPhase === 'ready' || micPhase === 'hearing'
              ? 'text-emerald-200'
              : 'text-emerald-100/80'
          }`}
        >
          {micStatusLabel}
        </p>
      </div>

      {/* Console Body */}
      <div className="p-5 sm:p-6 space-y-5">
        {/* Spoken Guidance Readout */}
        <div
          role="status"
          aria-live="polite"
          className={`p-4 rounded-xl space-y-2 border ${
            isUnclearState
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : 'bg-[#F6F8F7] border-[#E2E8E5] text-[#0B2B26]'
          }`}
        >
          <p className="text-base font-medium leading-relaxed">
            {guidanceText}
          </p>

          {isUnclearState && effectiveSpeechLang !== 'en' && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  setSpeechInputLang('en');
                  setAutoEnglishFallback(false);
                  consecutiveUnclearRef.current = 0;
                  setLocaleNotice(
                    `Microphone switched to English (en-IN). Screen and voice guidance remain in ${activeAppLangOption.nativeLabel}.`
                  );
                }}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 font-semibold text-sm cursor-pointer transition-colors"
              >
                Speaking English? Listen in English (en-IN)
              </button>
            </div>
          )}

          {interimText ? (
            <p className="text-sm font-bold text-[#0D7A5F]">
              Listening: “{interimText}”
            </p>
          ) : (
            lastHeardText && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-sm text-[#4A5D58]">
                <span className="truncate">
                  Heard: <strong className="text-[#0B2B26]">“{lastHeardText}”</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setManualInput(lastHeardText)}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#EBF1EE] border border-[#DDE5E1] text-[#0B2B26] font-semibold text-xs cursor-pointer transition-colors shrink-0"
                >
                  Edit text
                </button>
              </div>
            )
          )}
        </div>

        {/* Voice Audio Playback & Quick Mic Language Toggle */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onSpeakGuidance(guidanceText)}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded-xl bg-[#F6F8F7] hover:bg-[#EBF1EE] border border-[#DDE5E1] text-[#0B2B26] font-semibold text-sm cursor-pointer transition-colors whitespace-nowrap"
          >
            <Volume2 className="w-4 h-4 text-[#0D7A5F] shrink-0" />
            <span className="truncate">{t.voiceConsole.replayVoice}</span>
          </button>

          <button
            type="button"
            onClick={() => stopSpeaking()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded-xl bg-white hover:bg-[#F6F8F7] border border-[#DDE5E1] text-[#4A5D58] font-semibold text-sm cursor-pointer transition-colors whitespace-nowrap"
          >
            <VolumeX className="w-4 h-4 text-[#4A5D58] shrink-0" />
            <span className="truncate">{t.voiceConsole.stopVoice}</span>
          </button>
        </div>

        {language !== 'en' && (
          <button
            type="button"
            onClick={() => {
              const next = effectiveSpeechLang === 'en' ? 'auto' : 'en';
              setSpeechInputLang(next);
              setAutoEnglishFallback(false);
              consecutiveUnclearRef.current = 0;
              setLocaleNotice(null);
            }}
            className={`w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border font-semibold text-sm cursor-pointer transition-colors ${
              effectiveSpeechLang === 'en'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-white border-[#DDE5E1] text-[#0B2B26] hover:bg-[#F6F8F7]'
            }`}
          >
            <span className="truncate">
              {effectiveSpeechLang === 'en'
                ? `Mic: English (Tap for ${activeAppLangOption.nativeLabel})`
                : `Mic: ${activeAppLangOption.nativeLabel} (Tap for English)`}
            </span>
          </button>
        )}

        {/* Language & Input Recognition Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 pt-1 border-t border-[#EDF1EE]">
          <div>
            <label
              htmlFor="voice-lang-select"
              className="block text-xs font-semibold text-[#4A5D58] mb-1"
            >
              App &amp; Guidance Language
            </label>
            <select
              id="voice-lang-select"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DDE5E1] bg-[#F6F8F7] text-sm font-semibold text-[#0B2B26] cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.englishName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="voice-input-lang"
              className="block text-xs font-semibold text-[#4A5D58] mb-1"
            >
              Speaking In
            </label>
            <select
              id="voice-input-lang"
              value={speechInputLang}
              onChange={(e) => {
                const nextChoice = e.target.value as SpeechInputChoice;
                setSpeechInputLang(nextChoice);
                setAutoEnglishFallback(false);
                consecutiveUnclearRef.current = 0;
                setLocaleNotice(null);
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DDE5E1] bg-[#F6F8F7] text-sm font-semibold text-[#0B2B26] cursor-pointer"
            >
              <option value="auto">
                Auto ({activeAppLangOption.nativeLabel} + English)
              </option>
              <option value="en">All-India Mixed / English (en-IN)</option>
              {LANGUAGE_OPTIONS.filter((opt) => opt.code !== 'en').map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.englishName})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Notices */}
        {!micSupported && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-sm font-medium">
            {t.voiceConsole.micUnsupported}
          </div>
        )}
        {localeNotice && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-sm font-medium">
            {localeNotice}
          </div>
        )}
        {micError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm font-medium flex items-center justify-between gap-2">
            <span>{micError}</span>
            <button
              type="button"
              onClick={() => {
                setMicError(null);
                handleMicToggle();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-900 font-semibold text-xs cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Quick Prompts + Manual Input */}
        <div className="pt-3 border-t border-[#EDF1EE] space-y-3">
          <p className="text-xs font-semibold text-[#4A5D58]">
            {t.voiceConsole.trySayingLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            {t.voiceConsole.sampleCommands.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => onSubmitCommand(sample.command)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#F6F8F7] hover:bg-emerald-50 border border-[#DDE5E1] hover:border-[#0D7A5F] text-[#0B2B26] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                “{sample.label}”
              </button>
            ))}
          </div>

          <form onSubmit={handleManualSubmit} className="flex gap-2 pt-1">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder={t.voiceConsole.typeCommandPlaceholder}
              aria-label={t.voiceConsole.typeCommandPlaceholder}
              className="flex-1 min-w-0 min-h-[46px] px-3.5 rounded-xl border border-[#DDE5E1] bg-[#F6F8F7] focus:bg-white text-sm text-[#0B2B26] placeholder:text-[#7A8C87] focus:border-[#0D7A5F]"
            />
            <button
              type="submit"
              className="min-h-[46px] px-4 py-2 rounded-xl bg-[#0B2B26] hover:bg-[#123D36] text-white font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {t.voiceConsole.runCommand}
            </button>
          </form>

          <p className="flex items-start gap-2 text-xs text-[#4A5D58] leading-snug">
            <ShieldCheck className="w-4 h-4 text-[#0D7A5F] shrink-0 mt-0.5" />
            <span>{t.voiceConsole.privacyNote}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
