import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  addDemoFunds,
  fetchSession,
  loginDemoElder,
  simulateTransaction,
  updatePreferences,
} from './api/client.ts';
import {
  HomeScreen,
  PayReviewScreen,
  SuccessScreen,
  VoiceScreen,
  WelcomeScreen,
  type PaymentDraft,
  type UiTransaction,
} from './components/Screens.tsx';
import {
  BillsScreen,
  FeaturesScreen,
  HistoryScreen,
  SettingsScreen,
  type ReminderItem,
} from './components/SecondaryScreens.tsx';
import type { PrototypeTransaction, PublicUserProfile, TrustedContact } from './types.ts';
import {
  getLocaleForLanguage,
  getSpeechRecognition,
  interpretConfirmationAlternatives,
  LANGUAGE_OPTIONS,
  money,
  parsePaymentCommand,
  resolveLanguageOption,
  speakText,
  speakTextWithCallback,
  stopSpeaking,
  type BrowserSpeechRecognitionLike,
  type VoiceSettings,
} from './utils/speech.ts';

const DEFAULT_SETTINGS: VoiceSettings = {
  voice: true,
  large: false,
  contrast: false,
  language: 'English',
};

const REMINDERS_KEY = 'voiceupi.reminders';

type ModalState =
  | { type: 'confirmPayment'; draft: PaymentDraft }
  | { type: 'confirmBill'; draft: PaymentDraft }
  | { type: 'receipt'; tx: UiTransaction }
  | { type: 'reminder' }
  | { type: 'help' }
  | { type: 'atm'; title: string; body: string; btnLabel: string; url: string }
  | null;

function mapServerTx(tx: PrototypeTransaction): UiTransaction {
  const kind: UiTransaction['kind'] =
    tx.type === 'added' ? 'received' : tx.type === 'bill' ? 'bill' : 'sent';
  const dateLabel = tx.createdAt
    ? new Date(tx.createdAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';
  return {
    id: tx.id,
    title: tx.recipientName,
    amount: tx.amount,
    date: dateLabel,
    kind,
    ref: tx.referenceId,
    note: tx.note,
  };
}

export default function App() {
  const [screen, setScreen] = useState('welcome');
  const [user, setUser] = useState<PublicUserProfile | null>(null);
  const [balance, setBalance] = useState(24500);
  const [tx, setTx] = useState<UiTransaction[]>([]);
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>(() => {
    try {
      const saved = localStorage.getItem(REMINDERS_KEY);
      return saved ? (JSON.parse(saved) as ReminderItem[]) : [];
    } catch {
      return [];
    }
  });
  const [filter, setFilter] = useState('All');
  const [draft, setDraft] = useState<PaymentDraft>({});
  const [settings, setSettings] = useState<VoiceSettings>(() => {
    try {
      const saved = localStorage.getItem('voiceupi.settings');
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [confirmVoiceStatus, setConfirmVoiceStatus] = useState<'idle' | 'speaking' | 'listening'>('idle');
  const [confirmHeardText, setConfirmHeardText] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [modalState, setModalState] = useState<ModalState>(null);

  const [remName, setRemName] = useState('');
  const [remDate, setRemDate] = useState('');

  const modalRef = useRef<HTMLDialogElement | null>(null);
  const appScrollRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confirmRecRef = useRef<BrowserSpeechRecognitionLike | null>(null);
  const cancelConfirmTtsRef = useRef<(() => void) | null>(null);
  const paymentSubmittingRef = useRef(false);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2600);
  }, []);

  const stopConfirmationListening = useCallback(() => {
    if (cancelConfirmTtsRef.current) {
      cancelConfirmTtsRef.current();
      cancelConfirmTtsRef.current = null;
    }
    if (confirmRecRef.current) {
      confirmRecRef.current.abort();
      confirmRecRef.current = null;
    }
    setConfirmVoiceStatus('idle');
  }, []);

  const closeModal = useCallback(() => {
    stopConfirmationListening();
    setConfirmHeardText('');
    setModalState(null);
    if (modalRef.current?.open) {
      modalRef.current.close();
    }
  }, [stopConfirmationListening]);

  const openModal = useCallback((nextModal: Exclude<ModalState, null>) => {
    setModalState(nextModal);
    setTimeout(() => {
      if (modalRef.current && !modalRef.current.open) {
        modalRef.current.showModal();
      }
    }, 0);
  }, []);

  const applyServerProfile = useCallback((profile: PublicUserProfile) => {
    setUser(profile);
    setBalance(profile.balance);
    setContacts(profile.contacts || []);
    setTx((profile.transactions || []).map(mapServerTx));
    if (profile.preferences) {
      let hasLocalSavedLanguage = false;
      try {
        const raw = localStorage.getItem('voiceupi.settings');
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<VoiceSettings>;
          if (parsed.language) hasLocalSavedLanguage = true;
        }
      } catch {
        hasLocalSavedLanguage = false;
      }

      const matchedOpt =
        LANGUAGE_OPTIONS.find((opt) => opt.code === profile.preferences.language) ||
        LANGUAGE_OPTIONS[0];
      setSettings((prev) => {
        const next: VoiceSettings = {
          ...prev,
          voice: profile.preferences.autoSpeak,
          large: profile.preferences.textSize !== 'standard',
          language: hasLocalSavedLanguage ? prev.language : matchedOpt.label,
        };
        localStorage.setItem('voiceupi.settings', JSON.stringify(next));
        return next;
      });
    }
  }, []);

  useEffect(() => {
    document.body.classList.toggle('large-text', Boolean(settings.large));
    document.body.classList.toggle('high-contrast', Boolean(settings.contrast));
  }, [settings.large, settings.contrast]);

  // Auto-initialize demo session cleanly with no login gate
  useEffect(() => {
    let active = true;
    async function initSession() {
      try {
        const existing = await fetchSession();
        const profile = existing ?? (await loginDemoElder());
        if (active && profile) {
          applyServerProfile(profile);
          try {
            const raw = localStorage.getItem('voiceupi.settings');
            if (raw) {
              const saved = JSON.parse(raw) as Partial<VoiceSettings>;
              if (saved.language) {
                const localCode = resolveLanguageOption(saved.language).code;
                if (profile.preferences && profile.preferences.language !== localCode) {
                  void updatePreferences({ language: localCode }).catch(() => {});
                }
              }
            }
          } catch {
            // ignore localStorage parse errors
          }
        }
      } catch {
        // Keep local fallback state usable even if backend is temporarily offline
      }
    }
    void initSession();
    return () => {
      active = false;
    };
  }, [applyServerProfile]);

  const readTransactionsAloud = useCallback(
    (list: UiTransaction[], activeFilter: string, force = false) => {
      if (list.length === 0) {
        const emptyMsg =
          activeFilter === 'All'
            ? 'You have no transactions yet.'
            : `You have no ${activeFilter.toLowerCase()} transactions.`;
        speakText(emptyMsg, settings, force);
        return;
      }

      const recentItems = list.slice(0, 5);
      const summary = recentItems
        .map((item) => {
          const action =
            item.kind === 'sent'
              ? `Sent ${item.amount} rupees to ${item.title}`
              : item.kind === 'bill'
              ? `Paid ${item.amount} rupees for ${item.title}`
              : `Received ${item.amount} rupees from ${item.title}`;
          return item.date ? `${action} on ${item.date}` : action;
        })
        .join('. ');

      const prefix =
        list.length === 1
          ? 'You have 1 transaction. '
          : `Showing ${recentItems.length} of ${list.length} transactions. `;
      speakText(`${prefix}${summary}.`, settings, force);
    },
    [settings]
  );

  const readSingleTransactionAloud = useCallback(
    (item: UiTransaction, force = false) => {
      const action =
        item.kind === 'sent'
          ? `Sent ${item.amount} rupees to ${item.title}`
          : item.kind === 'bill'
          ? `Paid ${item.amount} rupees for ${item.title}`
          : `Received ${item.amount} rupees from ${item.title}`;
      const datePart = item.date ? ` on ${item.date}` : '';
      const refPart = item.ref ? `. Reference ID ${item.ref}` : '';
      speakText(`${action}${datePart}${refPart}.`, settings, force);
    },
    [settings]
  );

  const go = useCallback(
    (nextScreen: string) => {
      setScreen(nextScreen);
      appScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (nextScreen === 'history') {
        const filtered = tx.filter(
          (item) =>
            filter === 'All' ||
            (filter === 'Sent' && item.kind === 'sent') ||
            (filter === 'Received' && item.kind === 'received') ||
            (filter === 'Bills' && item.kind === 'bill')
        );
        readTransactionsAloud(filtered, filter);
      } else {
        stopSpeaking();
      }
    },
    [filter, readTransactionsAloud, tx]
  );

  const handleCheckBalance = useCallback(() => {
    toast(`Your simulated balance is ${money(balance)}.`);
    speakText(`Your demo balance is ${balance} rupees.`, settings);
  }, [balance, settings, toast]);

  const handleParseCommand = (rawText: string) => {
    const parsed = parsePaymentCommand(rawText, contacts);
    if (parsed.error) {
      toast(parsed.error);
      return;
    }
    if (parsed.intent === 'CHECK_BALANCE') {
      handleCheckBalance();
      return;
    }
    if (parsed.intent === 'VIEW_HISTORY') {
      go('history');
      return;
    }
    stopConfirmationListening();
    paymentSubmittingRef.current = false;
    setPaymentSubmitting(false);
    setDraft({
      name: parsed.name,
      upi: parsed.upi || 'demo@upi',
      amount: parsed.amount,
      note: '',
    });
    go('payReview');
    speakText(`Review payment of ${parsed.amount} rupees to ${parsed.name}.`, settings);
  };

  const executePayment = useCallback(
    async (paymentDraft: PaymentDraft) => {
      if (!paymentDraft?.name || !paymentDraft?.amount || paymentSubmittingRef.current) {
        return;
      }

      paymentSubmittingRef.current = true;
      setPaymentSubmitting(true);
      stopConfirmationListening();

      try {
        if (!user) {
          const demo = await loginDemoElder();
          applyServerProfile(demo);
        }
        const upiTarget =
          paymentDraft.upi ||
          paymentDraft.account ||
          `${paymentDraft.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'payee'}@okaxis`;

        const result = await simulateTransaction({
          recipientName: paymentDraft.name,
          recipientUpiId: upiTarget,
          amount: paymentDraft.amount,
          note:
            paymentDraft.note ||
            (paymentDraft.kind === 'bill' && paymentDraft.account
              ? `Account ${paymentDraft.account}`
              : 'Voice-guided prototype transfer'),
          type: paymentDraft.kind === 'bill' ? 'bill' : 'sent',
        });

        applyServerProfile(result.user);
        closeModal();
        go('success');
        if (paymentDraft.kind === 'bill') {
          speakText(`Demo bill payment complete for ${paymentDraft.name}.`, settings);
        } else {
          speakText(
            `Demo payment successful. ${paymentDraft.amount} rupees to ${paymentDraft.name}. No real money was transferred.`,
            settings
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Payment failed';
        toast(msg);
        speakText('Payment could not be completed.', settings);
      } finally {
        paymentSubmittingRef.current = false;
        setPaymentSubmitting(false);
      }
    },
    [applyServerProfile, closeModal, go, settings, stopConfirmationListening, toast, user]
  );

  const cancelPaymentConfirmation = useCallback(() => {
    closeModal();
    toast('Payment cancelled.');
    speakText('Payment cancelled.', settings);
  }, [closeModal, settings, toast]);

  const startConfirmationMic = useCallback(
    (targetDraft: PaymentDraft) => {
      const Recognition = getSpeechRecognition();
      if (!Recognition || paymentSubmittingRef.current) {
        setConfirmVoiceStatus('idle');
        return;
      }

      const launchConfirm = (locale: string, isFallback = false) => {
        if (confirmRecRef.current) {
          confirmRecRef.current.abort();
          confirmRecRef.current = null;
        }

        const rec = new Recognition();
        confirmRecRef.current = rec;
        rec.lang = locale;
        rec.interimResults = false;
        rec.maxAlternatives = 5;
        let retryingFallback = false;
        setConfirmVoiceStatus('listening');

        rec.onresult = (ev) => {
          const firstResult = ev.results[0];
          const alternatives: string[] = [];
          for (let i = 0; i < firstResult.length; i += 1) {
            const text = firstResult[i]?.transcript?.trim();
            if (text) alternatives.push(text);
          }
          const primaryHeard = alternatives[0] || '';
          setConfirmHeardText(primaryHeard);
          const decision = interpretConfirmationAlternatives(alternatives, contacts);
          if (decision === 'CONFIRM') {
            void executePayment({ ...targetDraft, kind: targetDraft.kind || 'sent' });
          } else if (decision === 'CANCEL') {
            cancelPaymentConfirmation();
          } else {
            toast('Please say "confirm" or "yes" to pay, or "no" to cancel.');
            setConfirmVoiceStatus('idle');
          }
        };
        rec.onerror = (ev) => {
          const code = ev?.error || '';
          if (
            !isFallback &&
            locale !== 'en-IN' &&
            (code === 'language-not-supported' || code === 'service-not-allowed')
          ) {
            retryingFallback = true;
            if (confirmRecRef.current === rec) {
              confirmRecRef.current = null;
            }
            launchConfirm('en-IN', true);
            return;
          }
          if (confirmRecRef.current === rec) {
            confirmRecRef.current = null;
          }
          setConfirmVoiceStatus('idle');
        };
        rec.onend = () => {
          if (retryingFallback) return;
          if (confirmRecRef.current === rec) {
            confirmRecRef.current = null;
            setConfirmVoiceStatus('idle');
          }
        };

        try {
          rec.start();
        } catch {
          confirmRecRef.current = null;
          setConfirmVoiceStatus('idle');
        }
      };

      launchConfirm(getLocaleForLanguage(settings.language), false);
    },
    [cancelPaymentConfirmation, contacts, executePayment, settings.language, toast]
  );

  const askForPaymentConfirmation = (overrideDraft?: PaymentDraft) => {
    const targetDraft = overrideDraft ?? draft;
    if (!targetDraft.name || !targetDraft.amount || paymentSubmittingRef.current) return;

    stopConfirmationListening();
    setConfirmHeardText('');
    openModal({ type: 'confirmPayment', draft: targetDraft });
    setConfirmVoiceStatus(settings.voice ? 'speaking' : 'listening');

    const promptText = `Do you want to confirm payment of ${targetDraft.amount} rupees to ${targetDraft.name}? Say confirm or yes to continue, or no to go back.`;
    cancelConfirmTtsRef.current = speakTextWithCallback(promptText, settings, () => {
      cancelConfirmTtsRef.current = null;
      startConfirmationMic(targetDraft);
    });
  };

  const handleReviewBill = ({
    type,
    account,
    amount,
    focusAccount,
    focusAmount,
  }: {
    type: string;
    account: string;
    amount: number;
    focusAccount: () => void;
    focusAmount: () => void;
  }) => {
    if (account.length < 5) {
      toast('Please enter a valid account or mobile number.');
      focusAccount?.();
      return;
    }
    if (!amount || amount < 1 || amount > 100000) {
      toast('Enter an amount from ₹1 to ₹1,00,000.');
      focusAmount?.();
      return;
    }
    const billDraft: PaymentDraft = {
      name: type,
      upi: `${type.toLowerCase().replace(/[^a-z0-9]/g, '')}@biller`,
      amount,
      account,
      kind: 'bill',
    };
    setDraft(billDraft);
    openModal({ type: 'confirmBill', draft: billDraft });
  };

  const handleSaveReminder = () => {
    const cleanName = remName.trim();
    if (!cleanName || !remDate) {
      toast('Enter a name and due date.');
      return;
    }
    const nextReminders: ReminderItem[] = [
      { id: `rem-${Date.now()}`, name: cleanName, date: remDate },
      ...reminders,
    ];
    setReminders(nextReminders);
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(nextReminders));
    setRemName('');
    setRemDate('');
    closeModal();
    toast('Reminder saved');
  };

  const handleRemoveReminder = (id: string) => {
    const nextReminders = reminders.filter((r) => r.id !== id);
    setReminders(nextReminders);
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(nextReminders));
    toast('Reminder removed');
  };

  const handleUpdateSettings = async (nextSettings: VoiceSettings, announceLang = false) => {
    setSettings(nextSettings);
    localStorage.setItem('voiceupi.settings', JSON.stringify(nextSettings));
    if (announceLang) {
      toast(`Language set to ${nextSettings.language}`);
    }
    try {
      const langOpt = resolveLanguageOption(nextSettings.language);
      const updated = await updatePreferences({
        autoSpeak: nextSettings.voice,
        textSize: nextSettings.large ? 'large' : 'standard',
        language: langOpt.code,
      });
      setUser(updated);
    } catch {
      // Keep local preference if backend is temporarily unreachable
    }
  };

  const handleAddFunds = async () => {
    try {
      if (!user) {
        await loginDemoElder();
      }
      const updated = await addDemoFunds();
      applyServerProfile(updated);
      toast('Added ₹5,000 demo funds');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to add demo funds');
    }
  };

  const handleFindAtm = () => {
    if (!navigator.geolocation) {
      openModal({
        type: 'atm',
        title: 'Nearest ATM',
        body: 'Your browser does not offer location access. Please search for an ATM using your maps app.',
        btnLabel: 'Open map search',
        url: 'https://www.google.com/maps/search/ATM+near+me',
      });
      return;
    }
    toast('Requesting your location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const url = `https://www.google.com/maps/search/ATM/@${pos.coords.latitude},${pos.coords.longitude},14z`;
        openModal({
          type: 'atm',
          title: 'Nearest ATM',
          body: 'Location received. The map search will show nearby ATMs.',
          btnLabel: 'Open nearby ATM map',
          url,
        });
      },
      () => {
        openModal({
          type: 'atm',
          title: 'Location unavailable',
          body: 'Location permission was declined or unavailable. Search for an ATM near you in maps.',
          btnLabel: 'Search nearby ATMs',
          url: 'https://www.google.com/maps/search/ATM+near+me',
        });
      },
      { timeout: 8000 }
    );
  };

  const renderScreen = () => {
    switch (screen) {
      case 'welcome':
        return <WelcomeScreen onStart={() => go('home')} />;
      case 'home':
        return (
          <HomeScreen
            userName={user?.fullName}
            balance={balance}
            transactions={tx}
            onGo={go}
            onCheckBalance={handleCheckBalance}
            onScan={() => toast('Camera scanning is not enabled in this demo.')}
            onOpenReceipt={(t) => openModal({ type: 'receipt', tx: t })}
          />
        );
      case 'voice':
        return (
          <VoiceScreen
            language={settings.language}
            contacts={contacts}
            onLanguageChange={(langLabel) =>
              void handleUpdateSettings({ ...settings, language: langLabel }, true)
            }
            onParse={handleParseCommand}
            onCheckBalance={handleCheckBalance}
            onCancel={() => go('home')}
            onToast={toast}
          />
        );
      case 'payReview':
        return (
          <PayReviewScreen
            draft={draft}
            onChangeNote={(note) => setDraft((prev) => ({ ...prev, note }))}
            onConfirm={() => askForPaymentConfirmation()}
            onBack={() => go('voice')}
          />
        );
      case 'success':
        return (
          <SuccessScreen
            transaction={tx[0]}
            onReceipt={(t) => openModal({ type: 'receipt', tx: t })}
            onHome={() => go('home')}
          />
        );
      case 'history':
        return (
          <HistoryScreen
            transactions={tx}
            filter={filter}
            onFilterChange={(nextFilter) => {
              setFilter(nextFilter);
              const filtered = tx.filter(
                (item) =>
                  nextFilter === 'All' ||
                  (nextFilter === 'Sent' && item.kind === 'sent') ||
                  (nextFilter === 'Received' && item.kind === 'received') ||
                  (nextFilter === 'Bills' && item.kind === 'bill')
              );
              readTransactionsAloud(filtered, nextFilter);
            }}
            onOpenReceipt={(t) => {
              openModal({ type: 'receipt', tx: t });
              readSingleTransactionAloud(t);
            }}
            onReadAloud={(list) => readTransactionsAloud(list, filter, true)}
          />
        );
      case 'bills':
        return <BillsScreen onReviewBill={handleReviewBill} />;
      case 'features':
        return (
          <>
            <FeaturesScreen
              reminders={reminders}
              onCheckBalance={handleCheckBalance}
              onFindAtm={handleFindAtm}
              onOpenReminderDialog={() => {
                setRemName('');
                setRemDate('');
                openModal({ type: 'reminder' });
              }}
              onHelp={() => openModal({ type: 'help' })}
              onRemoveReminder={handleRemoveReminder}
            />
            <div className="panel" style={{ marginTop: '12px' }}>
              <div className="setting" style={{ padding: '4px 0' }} onClick={() => go('settings')}>
                <div className="setting-left">
                  <span className="setting-icon">⚙</span>
                  <div>
                    <div className="setting-title">Settings &amp; accessibility</div>
                    <div className="setting-desc">Language, voice speed, large text &amp; contrast</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => go('settings')}
                >
                  Open
                </button>
              </div>
            </div>
          </>
        );
      case 'settings':
        return (
          <SettingsScreen
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onAddFunds={() => void handleAddFunds()}
            onBackWelcome={() => go('welcome')}
          />
        );
      default:
        return (
          <HomeScreen
            userName={user?.fullName}
            balance={balance}
            transactions={tx}
            onGo={go}
            onCheckBalance={handleCheckBalance}
            onScan={() => toast('Camera scanning is not enabled in this demo.')}
            onOpenReceipt={(t) => openModal({ type: 'receipt', tx: t })}
          />
        );
    }
  };

  const renderModalContent = () => {
    if (!modalState) return null;

    if (modalState.type === 'confirmPayment') {
      const d = modalState.draft;
      return (
        <>
          <h2 id="modalTitle">Confirm payment?</h2>
          <p className="muted">Say “confirm” or “yes” to pay, or “no” to go back.</p>
          <div className="receipt">
            <div className="row">
              <span>{d.kind === 'bill' ? 'Biller' : 'Send to'}</span>
              <b>{d.name}</b>
            </div>
            {d.account ? (
              <div className="row">
                <span>Account</span>
                <b>{d.account}</b>
              </div>
            ) : null}
            <div className="row">
              <span>Amount</span>
              <b>{money(d.amount)}</b>
            </div>
          </div>
          <div
            className="hint"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <span>
              {confirmVoiceStatus === 'speaking'
                ? '🔊 Asking for confirmation…'
                : confirmVoiceStatus === 'listening'
                ? '🎙 Listening… Say "Confirm" or "Yes"'
                : confirmHeardText
                ? `Heard: “${confirmHeardText}”`
                : '🎙 Tap Listen to confirm by voice'}
            </span>
            {confirmVoiceStatus === 'idle' && (
              <button
                type="button"
                className="filter active"
                onClick={() => startConfirmationMic(d)}
              >
                Listen
              </button>
            )}
          </div>
          <div className="buttons">
            <button
              type="button"
              className="btn"
              disabled={paymentSubmitting}
              onClick={() => void executePayment({ ...d, kind: d.kind || 'sent' })}
            >
              Yes, confirm payment
            </button>
            <button
              type="button"
              className="btn outline"
              onClick={cancelPaymentConfirmation}
            >
              No, go back
            </button>
          </div>
        </>
      );
    }

    if (modalState.type === 'confirmBill') {
      const d = modalState.draft;
      return (
        <>
          <h2 id="modalTitle">Review {d.name}</h2>
          <div className="hint">Simulated bill payment. No service provider is contacted.</div>
          <div className="receipt">
            <div className="row">
              <span>Account</span>
              <b>{d.account}</b>
            </div>
            <div className="row">
              <span>Amount</span>
              <b>{money(d.amount)}</b>
            </div>
          </div>
          <button
            type="button"
            className="btn full"
            disabled={paymentSubmitting}
            onClick={() => askForPaymentConfirmation(d)}
          >
            Confirm demo payment
          </button>
        </>
      );
    }

    if (modalState.type === 'receipt' && modalState.tx) {
      const t = modalState.tx;
      return (
        <>
          <h2 id="modalTitle">Demo receipt</h2>
          <div className="hint">This receipt records a simulated activity. No real money moved.</div>
          <div className="receipt">
            <div className="row">
              <span>Status</span>
              <b style={{ color: 'var(--green)' }}>Successful · Demo</b>
            </div>
            <div className="row">
              <span>{t.kind === 'bill' ? 'Biller' : 'Recipient'}</span>
              <b>{t.title}</b>
            </div>
            <div className="row">
              <span>Amount</span>
              <b>{money(t.amount)}</b>
            </div>
            <div className="row">
              <span>Date</span>
              <b>{t.date}</b>
            </div>
            <div className="row">
              <span>Reference</span>
              <b>{t.ref}</b>
            </div>
            {t.note ? (
              <div className="row">
                <span>Note</span>
                <b>{t.note}</b>
              </div>
            ) : null}
          </div>
          <div className="buttons">
            <button
              type="button"
              className="btn secondary"
              onClick={() => readSingleTransactionAloud(t, true)}
            >
              🔊 Read aloud
            </button>
            <button type="button" className="btn" onClick={() => window.print()}>
              Print / save receipt
            </button>
          </div>
        </>
      );
    }

    if (modalState.type === 'reminder') {
      return (
        <>
          <h2 id="modalTitle">Set a bill reminder</h2>
          <label htmlFor="remName">Reminder name</label>
          <input
            id="remName"
            className="input"
            placeholder="Electricity bill"
            value={remName}
            onChange={(e) => setRemName(e.target.value)}
          />
          <label htmlFor="remDate">Due date</label>
          <input
            id="remDate"
            className="input"
            type="date"
            value={remDate}
            onChange={(e) => setRemDate(e.target.value)}
          />
          <p className="muted">
            Reminder is saved locally in your browser. It will not send notifications when closed.
          </p>
          <button type="button" className="btn full" onClick={handleSaveReminder}>
            Save reminder
          </button>
        </>
      );
    }

    if (modalState.type === 'help') {
      return (
        <>
          <h2 id="modalTitle">Help &amp; support</h2>
          <p>Need a hand? This prototype never moves real money.</p>
          <div className="hint">
            For this demo, try saying <b>“Send 500 to Ramesh”</b>. You can review the recipient and
            amount before completing the simulated payment.
          </div>
          <div className="receipt">
            <b>Safety tips</b>
            <ul>
              <li>Never share your UPI PIN or OTP with anyone.</li>
              <li>Only enter demo information here.</li>
              <li>Verify the recipient and amount before paying.</li>
            </ul>
          </div>
          <button
            type="button"
            className="btn full"
            onClick={() =>
              speakText(
                'For this demo, say send 500 to Ramesh. You can review the recipient and amount before completing. Never share your UPI pin or OTP.',
                settings
              )
            }
          >
            Read this aloud
          </button>
        </>
      );
    }

    if (modalState.type === 'atm') {
      return (
        <>
          <h2 id="modalTitle">{modalState.title}</h2>
          <p>{modalState.body}</p>
          <a
            href={modalState.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn full"
          >
            {modalState.btnLabel}
          </a>
        </>
      );
    }

    return null;
  };

  return (
    <>
      <header className="reference-banner">
        <span className="banner-mic">🎙</span>
        <div>
          <strong>Voice UPI – Smart Payment Assistant for Senior Citizens</strong>
          <small>Speak • Pay • Live Easy</small>
        </div>
      </header>

      <main className="journey">
        <section className="phone-wrap" aria-label="Voice UPI app preview">
          <div className="screen-caption">Voice UPI</div>

          <div className="phone">
            <div className="phone-status">
              <b>9:41</b>
              <span>▮▮▮ &nbsp;◔ &nbsp;▰</span>
            </div>

            <section id="app" ref={appScrollRef} aria-live="polite">
              {renderScreen()}
            </section>

            <nav className="bottom-nav" aria-label="App navigation">
              <button
                type="button"
                className={`nav ${screen === 'home' ? 'active' : ''}`}
                onClick={() => go('home')}
              >
                <span>⌂</span>
                Home
              </button>

              <button
                type="button"
                className={`nav ${screen === 'history' ? 'active' : ''}`}
                onClick={() => go('history')}
              >
                <span>◷</span>
                History
              </button>

              <button
                type="button"
                className={`nav ${screen === 'bills' ? 'active' : ''}`}
                onClick={() => go('bills')}
              >
                <span>▣</span>
                Pay Bills
              </button>

              <button
                type="button"
                className={`nav ${screen === 'features' || screen === 'settings' ? 'active' : ''}`}
                onClick={() => go('features')}
              >
                <span>••</span>
                More
              </button>
            </nav>
          </div>
        </section>
      </main>

      <footer className="trust-footer">
        <span>🛡 Secure &amp; Trusted</span>
        <span>🎙 Voice Controlled</span>
        <span>Ａ Large Font</span>
        <span>⚡ Fast &amp; Simple</span>
        <span>💜 Designed with Care</span>
      </footer>

      <dialog id="modal" ref={modalRef} onClose={closeModal}>
        <div className="modal-card">
          <button type="button" className="close" aria-label="Close" onClick={closeModal}>
            ×
          </button>
          <div id="modalBody">{renderModalContent()}</div>
        </div>
      </dialog>

      <div id="toast" role="status" className={toastMsg ? 'show' : ''}>
        {toastMsg}
      </div>
    </>
  );
}
