import {
  ArrowLeft,
  ArrowRight,
  Lock,
  Mic,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { updatePreferences } from '../api/client.ts';
import { LANGUAGE_OPTIONS } from '../i18n/translations.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type {
  PublicUserProfile,
  SpeechSpeedPreference,
  TextSizePreference,
} from '../types.ts';

interface SettingsPrivacyViewProps {
  user: PublicUserProfile;
  t: TranslationBundle;
  onUserUpdated: (user: PublicUserProfile) => void;
  onSpeak: (text: string) => void;
  onBack: () => void;
}

export function SettingsPrivacyView({
  user,
  t,
  onUserUpdated,
  onSpeak,
  onBack,
}: SettingsPrivacyViewProps) {
  const prefs = user.preferences;

  async function patchPrefs(patch: Partial<PublicUserProfile['preferences']>) {
    try {
      const updated = await updatePreferences(patch);
      onUserUpdated(updated);
    } catch {
      // Keep UI responsive
    }
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#DDE5E1] hover:bg-[#F2F6F4] text-[#0B2B26] font-semibold text-base cursor-pointer"
      >
        <ArrowLeft className="w-5 h-5" />
        <span>{t.sendFlow.goHome}</span>
      </button>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Accessibility Preferences */}
        <section className="xl:col-span-6 bg-white border border-[#E2E8E5] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <h1 className="text-2xl font-bold text-[#0B2B26]">
            Language &amp; Elder Accessibility
          </h1>

          {/* Language Selector */}
          <div className="space-y-2.5">
            <p className="text-base font-bold text-[#0B2B26]">Voice &amp; Display Language</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {LANGUAGE_OPTIONS.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => patchPrefs({ language: lang.code })}
                  className={`min-h-[54px] px-3 py-2 rounded-xl border font-bold text-base cursor-pointer transition-colors flex flex-col items-center justify-center ${
                    prefs.language === lang.code
                      ? 'bg-[#0B2B26] border-[#0B2B26] text-white'
                      : 'bg-[#F6F8F7] border-[#DDE5E1] text-[#0B2B26] hover:bg-[#EBF1EE]'
                  }`}
                >
                  <span>{lang.nativeLabel}</span>
                  <span
                    className={`text-xs font-medium ${
                      prefs.language === lang.code ? 'text-emerald-200' : 'text-[#4A5D58]'
                    }`}
                  >
                    {lang.englishName}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Text Size Selector */}
          <div className="space-y-2.5">
            <p className="text-base font-bold text-[#0B2B26]">Screen Text Size</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'standard', label: 'Standard' },
                  { id: 'large', label: 'Large' },
                  { id: 'xlarge', label: 'Extra Large' },
                ] as Array<{ id: TextSizePreference; label: string }>
              ).map((sz) => (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => patchPrefs({ textSize: sz.id })}
                  className={`min-h-[48px] px-3 py-2 rounded-xl border font-bold text-base cursor-pointer transition-colors ${
                    prefs.textSize === sz.id
                      ? 'bg-[#0D7A5F] border-[#0D7A5F] text-white'
                      : 'bg-[#F6F8F7] border-[#DDE5E1] text-[#0B2B26] hover:bg-[#EBF1EE]'
                  }`}
                >
                  {sz.label}
                </button>
              ))}
            </div>
          </div>

          {/* Speech Speed */}
          <div className="space-y-2.5">
            <p className="text-base font-bold text-[#0B2B26]">Spoken Guidance Pace</p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'slow', label: 'Slow & Clear (Recommended)' },
                  { id: 'normal', label: 'Normal Pace' },
                ] as Array<{ id: SpeechSpeedPreference; label: string }>
              ).map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => patchPrefs({ speechSpeed: sp.id })}
                  className={`min-h-[48px] px-4 py-2 rounded-xl border font-bold text-sm sm:text-base cursor-pointer transition-colors ${
                    prefs.speechSpeed === sp.id
                      ? 'bg-[#0D7A5F] border-[#0D7A5F] text-white'
                      : 'bg-[#F6F8F7] border-[#DDE5E1] text-[#0B2B26] hover:bg-[#EBF1EE]'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>

          {/* Auto-speak Toggle */}
          <div className="pt-3 flex items-center justify-between gap-4 border-t border-[#EDF1EE]">
            <div>
              <p className="text-base font-bold text-[#0B2B26]">
                Automatically Speak Step Instructions
              </p>
              <p className="text-sm text-[#4A5D58]">
                Reads confirmations and errors aloud without extra taps.
              </p>
            </div>
            <button
              type="button"
              onClick={() => patchPrefs({ autoSpeak: !prefs.autoSpeak })}
              className={`min-h-[44px] px-5 py-2 rounded-xl font-bold text-base cursor-pointer shrink-0 ${
                prefs.autoSpeak
                  ? 'bg-[#0D7A5F] text-white'
                  : 'bg-[#E6ECE9] text-[#0B2B26]'
              }`}
            >
              {prefs.autoSpeak ? 'Enabled' : 'Paused'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSpeak(t.guidance.defaultWelcome)}
            className="inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0B2B26] font-bold text-base cursor-pointer"
          >
            <Volume2 className="w-5 h-5 text-[#0D7A5F]" />
            <span>Test Voice Speed Now</span>
          </button>
        </section>

        {/* Privacy, Encryption & Safety Policy */}
        <section className="xl:col-span-6 bg-white border border-[#E2E8E5] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-7 h-7 text-[#0D7A5F] shrink-0" />
            <h2 className="text-2xl font-bold text-[#0B2B26]">
              Data Encryption &amp; Privacy Guardrails
            </h2>
          </div>

          <div className="divide-y divide-[#EDF1EE] text-base text-[#0B2B26]">
            <div className="py-4 flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#0D7A5F] shrink-0 mt-1" />
              <div>
                <p className="font-bold text-[#0B2B26]">AES-256-GCM Encrypted Storage</p>
                <p className="text-[#4A5D58] mt-0.5 text-sm sm:text-base">
                  Your profile, accessibility preferences, and prototype history are encrypted at rest on the server. Passwords use salted scrypt hashing.
                </p>
              </div>
            </div>

            <div className="py-4 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#0D7A5F] shrink-0 mt-1" />
              <div>
                <p className="font-bold text-[#0B2B26]">
                  Zero Storage of PINs, OTPs, or Personal Conversations
                </p>
                <p className="text-[#4A5D58] mt-0.5 text-sm sm:text-base">
                  SwaraUPI strictly avoids storing UPI PINs, OTPs, bank passwords, or raw voice audio/transcripts. Voice commands are parsed transiently in memory only.
                </p>
              </div>
            </div>

            <div className="py-4 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Mic className="w-5 h-5 text-[#0D7A5F] shrink-0 mt-1" />
                <div>
                  <p className="font-bold text-[#0B2B26]">Microphone Permission Consent</p>
                  <p className="text-sm text-[#4A5D58]">
                    {prefs.micConsentGranted
                      ? 'Permission granted by you before recording.'
                      : 'Not yet granted — SwaraUPI will ask before listening.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => patchPrefs({ micConsentGranted: !prefs.micConsentGranted })}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DDE5E1] bg-white hover:bg-[#F6F8F7] text-[#0B2B26] font-semibold text-sm cursor-pointer shrink-0"
              >
                {prefs.micConsentGranted ? 'Revoke' : 'Grant'}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Modular System Architecture Overview */}
      <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0B2B26]">
            Voice-First UPI Safety Pipeline
          </h2>
          <p className="text-sm sm:text-base text-[#4A5D58] mt-1">
            How SwaraUPI guides senior users safely without replacing official NPCI/banking PIN infrastructure
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-stretch">
          {[
            {
              title: '1. Voice Input Module',
              desc: 'Permission-gated microphone + Web Speech Recognition across 8 Indian languages',
            },
            {
              title: '2. Command & Validation Engine',
              desc: 'Intent detection, rupee amount extraction, trusted recipient match, balance check',
            },
            {
              title: '3. Guidance Engine',
              desc: 'Step-by-step plain-language instructions, repeat prompts & high-value warnings',
            },
            {
              title: '4. Text-to-Speech Module',
              desc: 'Slow/clear spoken confirmation of recipient & amount before execution',
            },
            {
              title: '5. Encrypted Prototype Vault',
              desc: 'AES-256-GCM storage for profile, preferences & practice history (no PINs/audio)',
            },
          ].map((mod, idx) => (
            <div
              key={mod.title}
              className="p-4 rounded-xl bg-[#F6F8F7] flex flex-col justify-between gap-2"
            >
              <div>
                <p className="text-sm sm:text-base font-bold text-[#0B2B26]">{mod.title}</p>
                <p className="text-xs sm:text-sm text-[#4A5D58] mt-1 leading-relaxed">{mod.desc}</p>
              </div>
              {idx < 4 && (
                <div className="hidden md:flex justify-end text-[#7A8C87] pt-1">
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
