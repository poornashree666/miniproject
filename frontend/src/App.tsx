import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchSession,
  logoutUser,
  updatePreferences,
} from './api/client.ts';
import { AuthView } from './components/AuthView.tsx';
import { BalanceView } from './components/BalanceView.tsx';
import { BillsView } from './components/BillsView.tsx';
import { ConsentModal } from './components/ConsentModal.tsx';
import { ContactsView } from './components/ContactsView.tsx';
import { DashboardHub } from './components/DashboardHub.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import { SendMoneyFlow } from './components/SendMoneyFlow.tsx';
import { SettingsPrivacyView } from './components/SettingsPrivacyView.tsx';
import { TopBar } from './components/TopBar.tsx';
import { VoiceConsole } from './components/VoiceConsole.tsx';
import { findBillerByCategory } from './data/billers.ts';
import { buildDirectPayee, parseVoiceCommand } from './engines/commandEngine.ts';
import { speakGuidance, stopSpeaking } from './engines/speechEngine.ts';
import { TRANSLATIONS } from './i18n/translations.ts';
import type { AppView, PublicUserProfile, TrustedContact } from './types.ts';

export default function App() {
  const [user, setUser] = useState<PublicUserProfile | null>(null);
  const [bootLoading, setBootLoading] = useState(true);
  const [activeView, setActiveView] = useState<AppView>('guide');
  const [guidanceText, setGuidanceText] = useState<string>('');
  const [isUnclearState, setIsUnclearState] = useState(false);

  // Pre-filled transfer state from voice commands or billers
  const [prefillContact, setPrefillContact] = useState<TrustedContact | null>(null);
  const [prefillAmount, setPrefillAmount] = useState<number | null>(null);
  const [prefillNote, setPrefillNote] = useState<string | undefined>(undefined);
  const [prefillType, setPrefillType] = useState<'sent' | 'bill'>('sent');
  const [voiceSignal, setVoiceSignal] = useState<{
    action: 'CONFIRM' | 'CANCEL' | 'REPEAT';
    seq: number;
  } | null>(null);

  // Microphone Permission Consent Modal
  const [consentOpen, setConsentOpen] = useState(false);
  const pendingVoiceActionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const profile = await fetchSession();
        if (active) setUser(profile);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setBootLoading(false);
      }
    }
    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const language = user?.preferences.language ?? 'en';
  const t = TRANSLATIONS[language];

  useEffect(() => {
    if (user && !guidanceText) {
      setGuidanceText(t.guidance.defaultWelcome);
    }
  }, [user?.id, language]);

  const speakIfAllowed = useCallback(
    (text: string, force = false) => {
      if (!user) return;
      if (force || user.preferences.autoSpeak) {
        speakGuidance(text, user.preferences.language, user.preferences.speechSpeed);
      }
    },
    [user]
  );

  function handleNavigate(view: AppView) {
    setIsUnclearState(false);
    if (view !== 'send') {
      setPrefillContact(null);
      setPrefillAmount(null);
      setPrefillNote(undefined);
      setPrefillType('sent');
    }
    setActiveView(view);

    if (view === 'guide') {
      setGuidanceText(t.guidance.defaultWelcome);
    } else if (view === 'balance' && user) {
      const msg = t.guidance.balanceAnnounce(user.balance);
      setGuidanceText(msg);
      speakIfAllowed(msg);
    } else if (view === 'send') {
      setGuidanceText(t.guidance.askRecipient);
      speakIfAllowed(t.guidance.askRecipient);
    }
  }

  function handleRequestMicConsent(pendingAction: () => void) {
    pendingVoiceActionRef.current = pendingAction;
    setConsentOpen(true);
  }

  async function handleAcceptConsent() {
    setConsentOpen(false);
    if (user) {
      try {
        const updated = await updatePreferences({ micConsentGranted: true });
        setUser(updated);
      } catch {
        // Proceed anyway in current session
      }
    }
    const action = pendingVoiceActionRef.current;
    pendingVoiceActionRef.current = null;
    action?.();
  }

  function handleDeclineConsent() {
    setConsentOpen(false);
    pendingVoiceActionRef.current = null;
  }

  function handleVoiceCommand(rawCommand: string) {
    if (!user) return;
    const parsed = parseVoiceCommand(rawCommand, user.contacts);

    if (parsed.intent === 'UNCLEAR' || parsed.needsClarification) {
      setIsUnclearState(true);
      setGuidanceText(t.guidance.unclearCommand);
      speakIfAllowed(t.guidance.unclearCommand, true);
      return;
    }

    setIsUnclearState(false);

    switch (parsed.intent) {
      case 'CHECK_BALANCE': {
        const msg = t.guidance.balanceAnnounce(user.balance);
        setGuidanceText(msg);
        setActiveView('balance');
        speakIfAllowed(msg, true);
        break;
      }
      case 'VIEW_HISTORY': {
        const msg = `Showing your ${user.transactions.length} recent prototype transactions.`;
        setGuidanceText(msg);
        setActiveView('history');
        speakIfAllowed(msg, true);
        break;
      }
      case 'OPEN_CONTACTS': {
        const msg = `Opening your ${user.contacts.length} trusted contacts.`;
        setGuidanceText(msg);
        setActiveView('contacts');
        speakIfAllowed(msg, true);
        break;
      }
      case 'OPEN_SETTINGS': {
        const msg = 'Opening accessibility, language, and privacy settings.';
        setGuidanceText(msg);
        setActiveView('settings');
        speakIfAllowed(msg, true);
        break;
      }
      case 'PAY_BILL': {
        const categoryPreset = findBillerByCategory(parsed.billCategory);
        const resolvedContact = parsed.matchedContact ?? categoryPreset?.contact ?? null;
        if (resolvedContact) {
          const resolvedAmount = parsed.amount ?? categoryPreset?.suggestedAmount ?? null;
          setPrefillContact(resolvedContact);
          setPrefillAmount(resolvedAmount);
          setPrefillType('bill');
          setPrefillNote(categoryPreset?.title ?? `${resolvedContact.name} payment`);
          setActiveView('send');
          const msg = resolvedAmount
            ? t.guidance.confirmPayment(resolvedAmount, resolvedContact.name)
            : t.guidance.askAmount(resolvedContact.name);
          setGuidanceText(msg);
          speakIfAllowed(msg, true);
        } else {
          setActiveView('bills');
          const msg = 'Please select which bill you would like to pay.';
          setGuidanceText(msg);
          speakIfAllowed(msg, true);
        }
        break;
      }
      case 'SEND_MONEY': {
        // Resolve trusted contact, or build a direct one-time payee from any spoken UPI ID, phone, or name
        const directPayee =
          !parsed.matchedContact && parsed.spokenRecipientHint
            ? buildDirectPayee(parsed.spokenRecipientHint)
            : null;
        const resolvedContact =
          parsed.matchedContact ?? directPayee ?? (activeView === 'send' ? prefillContact : null);
        const resolvedAmount =
          parsed.amount ??
          (activeView === 'send' && !parsed.matchedContact && !directPayee ? prefillAmount : null);

        setPrefillContact(resolvedContact);
        setPrefillAmount(resolvedAmount);
        setPrefillType('sent');
        setPrefillNote(undefined);
        setActiveView('send');

        if (resolvedContact && resolvedAmount) {
          if (resolvedAmount > user.balance) {
            const msg = t.guidance.insufficientFunds(user.balance);
            setGuidanceText(msg);
            speakIfAllowed(msg, true);
          } else {
            const msg = t.guidance.confirmPayment(resolvedAmount, resolvedContact.name);
            setGuidanceText(msg);
            speakIfAllowed(msg, true);
          }
        } else if (resolvedContact) {
          const msg = t.guidance.askAmount(resolvedContact.name);
          setGuidanceText(msg);
          speakIfAllowed(msg, true);
        } else {
          setGuidanceText(t.guidance.askRecipient);
          speakIfAllowed(t.guidance.askRecipient, true);
        }
        break;
      }
      case 'CONFIRM':
      case 'CANCEL':
      case 'REPEAT': {
        if (activeView === 'send') {
          setVoiceSignal({
            action: parsed.intent,
            seq: Date.now(),
          });
        } else if (parsed.intent === 'REPEAT') {
          speakIfAllowed(guidanceText || t.guidance.defaultWelcome, true);
        } else if (parsed.intent === 'CANCEL') {
          setGuidanceText(t.guidance.cancelled);
          speakIfAllowed(t.guidance.cancelled, true);
          setActiveView('guide');
        }
        break;
      }
      case 'HELP': {
        setGuidanceText(t.guidance.defaultWelcome);
        speakIfAllowed(t.guidance.defaultWelcome, true);
        break;
      }
    }
  }

  async function handleSignOut() {
    stopSpeaking();
    await logoutUser();
    setUser(null);
    setActiveView('guide');
    setGuidanceText('');
  }

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-[#F4F7FA] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2 max-w-md w-full shadow-sm">
          <p className="text-2xl font-bold text-[#0F1E3D] font-display">SwaraUPI</p>
          <p className="text-lg text-slate-600">Loading your safe voice workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthView
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser);
          setActiveView('guide');
          const welcome = TRANSLATIONS[loggedInUser.preferences.language].guidance.defaultWelcome;
          setGuidanceText(welcome);
        }}
      />
    );
  }

  const textScaleClass =
    user.preferences.textSize === 'xlarge'
      ? 'text-[19px]'
      : user.preferences.textSize === 'large'
      ? 'text-[17px]'
      : 'text-[15px]';

  return (
    <div className={`min-h-screen bg-[#F4F7FA] text-slate-900 pb-24 md:pb-12 ${textScaleClass}`}>
      <TopBar
        activeView={activeView}
        onNavigate={handleNavigate}
        onSignOut={handleSignOut}
        t={t}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Persistent Voice-First Console */}
        <VoiceConsole
          language={language}
          contacts={user.contacts}
          t={t}
          guidanceText={guidanceText || t.guidance.defaultWelcome}
          micConsentGranted={user.preferences.micConsentGranted}
          onLanguageChange={async (newLang) => {
            stopSpeaking();
            setGuidanceText(TRANSLATIONS[newLang].guidance.defaultWelcome);
            try {
              const updated = await updatePreferences({ language: newLang });
              setUser(updated);
              if (updated.preferences.autoSpeak) {
                speakGuidance(
                  TRANSLATIONS[newLang].guidance.defaultWelcome,
                  newLang,
                  updated.preferences.speechSpeed
                );
              }
            } catch {
              // Ignore transient failure
            }
          }}
          onRequestConsent={handleRequestMicConsent}
          onSpeakGuidance={(txt) => speakGuidance(txt, language, user.preferences.speechSpeed)}
          onSubmitCommand={handleVoiceCommand}
          isUnclearState={isUnclearState}
        />

        {/* Active Page View */}
        {activeView === 'guide' && (
          <DashboardHub
            user={user}
            t={t}
            onNavigate={handleNavigate}
            onSendToContact={(contact) => {
              setPrefillContact(contact);
              setPrefillAmount(null);
              setPrefillNote(undefined);
              setPrefillType('sent');
              setActiveView('send');
            }}
            onAnnounceBalance={() => {
              const msg = t.guidance.balanceAnnounce(user.balance);
              setGuidanceText(msg);
              speakGuidance(msg, language, user.preferences.speechSpeed);
            }}
          />
        )}

        {activeView === 'balance' && (
          <BalanceView
            user={user}
            t={t}
            onUserUpdated={setUser}
            onSpeak={(txt) => speakGuidance(txt, language, user.preferences.speechSpeed)}
            onBack={() => handleNavigate('guide')}
          />
        )}

        {activeView === 'send' && (
          <SendMoneyFlow
            user={user}
            t={t}
            initialContact={prefillContact}
            initialAmount={prefillAmount}
            initialNote={prefillNote}
            initialType={prefillType}
            voiceTriggerSignal={voiceSignal}
            onUserUpdated={setUser}
            onContactSelected={(contact) => setPrefillContact(contact)}
            onSpeak={(txt) => speakGuidance(txt, language, user.preferences.speechSpeed)}
            onGuidanceChange={(txt) => setGuidanceText(txt)}
            onOpenContacts={() => handleNavigate('contacts')}
            onDone={() => handleNavigate('guide')}
          />
        )}

        {activeView === 'bills' && (
          <BillsView
            t={t}
            onSelectBiller={(contact, suggestedAmount, note) => {
              setPrefillContact(contact);
              setPrefillAmount(suggestedAmount);
              setPrefillNote(note);
              setPrefillType('bill');
              setActiveView('send');
            }}
            onBack={() => handleNavigate('guide')}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            transactions={user.transactions}
            t={t}
            onSpeak={(txt) => speakGuidance(txt, language, user.preferences.speechSpeed)}
            onBack={() => handleNavigate('guide')}
          />
        )}

        {activeView === 'contacts' && (
          <ContactsView
            user={user}
            t={t}
            onUserUpdated={setUser}
            onSendToContact={(contact) => {
              setPrefillContact(contact);
              setPrefillAmount(null);
              setPrefillType('sent');
              setActiveView('send');
            }}
            onBack={() => handleNavigate('guide')}
          />
        )}

        {activeView === 'settings' && (
          <SettingsPrivacyView
            user={user}
            t={t}
            onUserUpdated={setUser}
            onSpeak={(txt) => speakGuidance(txt, language, user.preferences.speechSpeed)}
            onBack={() => handleNavigate('guide')}
          />
        )}
      </main>

      <ConsentModal
        isOpen={consentOpen}
        language={language}
        onAccept={handleAcceptConsent}
        onDecline={handleDeclineConsent}
      />
    </div>
  );
}
