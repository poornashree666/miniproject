import React, { useEffect, useRef, useState } from 'react';
import type { TrustedContact } from '../types.ts';
import {
  getLocaleForLanguage,
  getSpeechRecognition,
  LANGUAGE_OPTIONS,
  money,
  pickBestVoiceTranscript,
  type BrowserSpeechRecognitionLike,
} from '../utils/speech.ts';

export interface UiTransaction {
  id: string;
  title: string;
  amount: number;
  date: string;
  kind: 'sent' | 'received' | 'bill';
  ref: string;
  note?: string;
}

export interface PaymentDraft {
  name?: string;
  upi?: string;
  amount?: number;
  note?: string;
  account?: string;
  kind?: 'sent' | 'bill';
}

export function WelcomeScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="panel welcome" style={{ minHeight: '570px' }}>
      <div>
        <span className="eyebrow">Voice UPI</span>
        <h1>Voice UPI</h1>
        <p>Speak. Pay. Live Easy.</p>
        <div className="wave-art">👴🏻&nbsp;👵🏽</div>
        <button type="button" className="btn" onClick={onStart}>
          Get Started &nbsp;→
        </button>
      </div>
    </div>
  );
}

export function HomeScreen({
  userName,
  balance,
  transactions,
  onGo,
  onCheckBalance,
  onScan,
  onOpenReceipt,
}: {
  userName?: string;
  balance: number;
  transactions: UiTransaction[];
  onGo: (screen: string) => void;
  onCheckBalance: () => void;
  onScan: () => void;
  onOpenReceipt: (tx: UiTransaction) => void;
}) {
  const firstName = (userName || '').split(' ')[0] || 'Mahantesh';
  const recent = transactions.slice(0, 3);

  const quicks: Array<[string, string, string]> = [
    ['↗', 'Send money', 'voice'],
    ['▧', 'Scan & pay', 'scan'],
    ['📱', 'Recharge & bills', 'bills'],
    ['◉', 'Check balance', 'balance'],
    ['◷', 'History', 'history'],
    ['✦', 'More features', 'features'],
  ];

  const handleQuick = (screen: string) => {
    if (screen === 'scan') {
      onScan();
      return;
    }
    if (screen === 'balance') {
      onCheckBalance();
      return;
    }
    onGo(screen);
  };

  return (
    <>
      <div className="panel welcome">
        <div>
          <span className="eyebrow">A simpler way to pay</span>
          <h1>Hello, {firstName}!</h1>
          <p>Speak, pay and manage your everyday bills with confidence.</p>
          <button type="button" className="btn" onClick={() => onGo('voice')}>
            🎙 &nbsp; Start with voice
          </button>
        </div>
        <div className="wave-art">⌁</div>
      </div>

      <div className="panel balance">
        <div>
          <p>Available demo balance</p>
          <strong>{money(balance)}</strong>
          <small style={{ display: 'block', marginTop: '5px', opacity: 0.72 }}>
            Simulated balance for this prototype
          </small>
        </div>
        <button type="button" className="btn" onClick={onCheckBalance}>
          ◉ &nbsp; Check balance
        </button>
      </div>

      <div className="section-title">
        <h2>Quick actions</h2>
      </div>
      <div className="quick-grid">
        {quicks.map(([icon, label, screen]) => (
          <button
            key={label}
            type="button"
            className="quick"
            onClick={() => handleQuick(screen)}
          >
            <span className="emoji">{icon}</span>
            {label}
          </button>
        ))}
      </div>

      <div className="section-title">
        <h2>Recent activity</h2>
        <a onClick={() => onGo('history')}>See all</a>
      </div>
      <div className="panel" style={{ padding: '8px 20px' }}>
        {recent.length ? (
          recent.map((t) => (
            <div key={t.id} className="row" onClick={() => onOpenReceipt(t)}>
              <div className="row-left">
                <span className="avatar">
                  {t.kind === 'sent' ? '↗' : t.kind === 'bill' ? '▣' : '↙'}
                </span>
                <div>
                  <strong>{t.title}</strong>
                  <small>
                    {t.date} •{' '}
                    {t.kind === 'sent' ? 'Sent' : t.kind === 'bill' ? 'Bill paid' : 'Received'}
                  </small>
                </div>
              </div>
              <div className="amount">
                {t.kind === 'received' ? '+' : '−'}
                {money(t.amount)}
              </div>
            </div>
          ))
        ) : (
          <div className="empty">No transactions yet. Your demo activity will show here.</div>
        )}
      </div>
    </>
  );
}

export function VoiceScreen({
  language,
  contacts = [],
  onLanguageChange,
  onParse,
  onCheckBalance,
  onCancel,
  onToast,
}: {
  language: string;
  contacts?: TrustedContact[];
  onLanguageChange?: (language: string) => void;
  onParse: (rawText: string) => void;
  onCheckBalance: () => void;
  onCancel: () => void;
  onToast: (msg: string) => void;
}) {
  const [command, setCommand] = useState('');
  const [listening, setListening] = useState(false);
  const [statusText, setStatusText] = useState('Tap the microphone to speak');
  const recRef = useRef<BrowserSpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      if (recRef.current) {
        recRef.current.abort();
        recRef.current = null;
      }
    };
  }, []);

  const startVoice = () => {
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      onToast('Speech recognition unavailable. Type your command instead.');
      return;
    }

    const launchRecognition = (locale: string, isFallback = false) => {
      if (recRef.current) {
        recRef.current.abort();
      }
      const rec = new Recognition();
      recRef.current = rec;
      rec.lang = locale;
      rec.interimResults = false;
      rec.maxAlternatives = 5;
      let retryingFallback = false;
      setListening(true);
      setStatusText(isFallback ? 'Listening (English/Hindi fallback)…' : 'Listening…');

      rec.onresult = (ev) => {
        const firstResult = ev.results[0];
        const alternatives: string[] = [];
        for (let i = 0; i < firstResult.length; i += 1) {
          const text = firstResult[i]?.transcript?.trim();
          if (text) alternatives.push(text);
        }
        const transcript = pickBestVoiceTranscript(alternatives, contacts);
        setCommand(transcript);
        setStatusText(`Heard: “${transcript}”`);
        onParse(transcript);
      };
      rec.onerror = (ev) => {
        const code = ev?.error || '';
        if (
          !isFallback &&
          locale !== 'en-IN' &&
          (code === 'language-not-supported' || code === 'service-not-allowed')
        ) {
          retryingFallback = true;
          if (recRef.current === rec) {
            recRef.current = null;
          }
          launchRecognition('en-IN', true);
          return;
        }
        onToast('Could not hear that. You can type your command.');
        setStatusText('Tap the microphone or type below');
      };
      rec.onend = () => {
        if (retryingFallback) return;
        setListening(false);
        if (recRef.current === rec) {
          recRef.current = null;
        }
      };
      try {
        rec.start();
      } catch {
        setListening(false);
        if (recRef.current === rec) {
          recRef.current = null;
        }
        onToast('Could not start microphone. You can type your command.');
      }
    };

    launchRecognition(getLocaleForLanguage(language), false);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Voice payment</h1>
          <p>Say who you want to pay and how much. Review everything before confirming.</p>
        </div>
      </div>

      <div className="panel voice-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <div className="pill">🔒 Safe demo mode</div>
          {onLanguageChange && (
            <select
              aria-label="Speaking language"
              className="input"
              style={{ width: 'auto', minHeight: '28px', padding: '4px 8px', fontSize: '10px' }}
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.label}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
        </div>
        <br />
        <button
          id="mic"
          type="button"
          className={`mic ${listening ? 'listening' : ''}`}
          aria-label="Start voice recognition"
          onClick={startVoice}
        >
          🎙
        </button>
        <h2 id="voiceStatus">{statusText}</h2>
        <p>
          Try: <b>“Send 500 rupees to Ramesh”</b> — speak in English, हिंदी, or ಕನ್ನಡ anytime
          <br />
          Speech recognition needs a supported browser and microphone permission.
        </p>

        <div className="input-row" style={{ maxWidth: '520px', margin: '24px auto 0' }}>
          <input
            id="commandInput"
            className="input"
            placeholder="Or type: Send 500 to Ramesh"
            aria-label="Type a payment command"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onParse(command);
            }}
          />
          <button type="button" className="btn" onClick={() => onParse(command)}>
            Review
          </button>
        </div>

        <div className="buttons" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn secondary" onClick={onCheckBalance}>
            Ask balance
          </button>
          <button type="button" className="btn outline" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </>
  );
}

export function PayReviewScreen({
  draft,
  onChangeNote,
  onConfirm,
  onBack,
}: {
  draft: PaymentDraft;
  onChangeNote: (note: string) => void;
  onConfirm: () => void;
  onBack: () => void;
}) {
  const initial = (draft.name || 'R').trim().slice(0, 1).toUpperCase() || 'R';
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Review payment</h1>
          <p>Check the name and amount carefully before continuing.</p>
        </div>
      </div>

      <div className="panel">
        <div className="hint">⚠️ This is a simulated payment. No money will be transferred.</div>
        <div className="row">
          <div className="row-left">
            <span className="avatar">{initial}</span>
            <div>
              <strong>{draft.name || 'Recipient'}</strong>
              <small>UPI ID: {draft.upi || 'demo@upi'}</small>
            </div>
          </div>
          <div className="amount" />
        </div>

        <div style={{ textAlign: 'center', padding: '20px' }}>
          <small className="muted">PAYMENT AMOUNT</small>
          <div style={{ fontSize: '38px', fontWeight: 800, color: 'var(--purple)', margin: '8px' }}>
            {money(draft.amount)}
          </div>
          <div className="muted">To {draft.name}</div>
        </div>

        <label htmlFor="noteInput">Note (optional)</label>
        <input
          id="noteInput"
          className="input"
          placeholder="Add a note"
          value={draft.note || ''}
          onChange={(e) => onChangeNote(e.target.value)}
        />

        <div className="buttons">
          <button type="button" className="btn full" onClick={onConfirm}>
            Confirm demo payment
          </button>
          <button type="button" className="btn outline full" onClick={onBack}>
            Go back
          </button>
        </div>
      </div>
    </>
  );
}

export function SuccessScreen({
  transaction,
  onReceipt,
  onHome,
}: {
  transaction?: UiTransaction;
  onReceipt: (tx: UiTransaction) => void;
  onHome: () => void;
}) {
  const t: UiTransaction = transaction || {
    id: 'tx-demo',
    title: 'Recipient',
    amount: 0,
    date: '',
    kind: 'sent',
    ref: '',
  };
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Payment confirmation</h1>
        </div>
      </div>

      <div className="panel success">
        <div className="success-mark">✓</div>
        <h1>Demo payment successful</h1>
        <p className="muted">No real UPI transfer was made.</p>
        <div className="paid">{money(t.amount)}</div>
        <p>
          To <b>{t.title || 'Recipient'}</b>
        </p>
        <p className="muted">
          {t.date || ''} · Demo reference {t.ref || ''}
        </p>
        <div className="buttons" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn" onClick={() => onReceipt(t)}>
            View receipt
          </button>
          <button type="button" className="btn secondary" onClick={onHome}>
            Back to home
          </button>
        </div>
      </div>
    </>
  );
}
