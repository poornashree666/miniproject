import React, { useRef, useState } from 'react';
import { LANGUAGE_OPTIONS, money, type VoiceSettings } from '../utils/speech.ts';
import type { UiTransaction } from './Screens.tsx';

export interface ReminderItem {
  id: string;
  name: string;
  date: string;
}

const BILL_TYPES: Array<[string, string]> = [
  ['📱', 'Mobile recharge'],
  ['📡', 'DTH recharge'],
  ['💡', 'Electricity bill'],
  ['💧', 'Water bill'],
  ['🔥', 'Gas bill'],
  ['🌐', 'Broadband'],
];

export function HistoryScreen({
  transactions,
  filter,
  onFilterChange,
  onOpenReceipt,
  onReadAloud,
}: {
  transactions: UiTransaction[];
  filter: string;
  onFilterChange: (filter: string) => void;
  onOpenReceipt: (tx: UiTransaction) => void;
  onReadAloud?: (list: UiTransaction[]) => void;
}) {
  const list = transactions.filter(
    (t) =>
      filter === 'All' ||
      (filter === 'Sent' && t.kind === 'sent') ||
      (filter === 'Received' && t.kind === 'received') ||
      (filter === 'Bills' && t.kind === 'bill')
  );

  return (
    <>
      <div
        className="page-head"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}
      >
        <div>
          <h1>Transaction history</h1>
          <p>Review your simulated payments and bill activity.</p>
        </div>
        {onReadAloud && (
          <button
            type="button"
            className="btn secondary"
            style={{ minHeight: '34px', padding: '6px 10px', fontSize: '11px', flexShrink: 0 }}
            onClick={() => onReadAloud(list)}
          >
            🔊 Read aloud
          </button>
        )}
      </div>

      <div className="filters">
        {['All', 'Sent', 'Received', 'Bills'].map((f) => (
          <button
            key={f}
            type="button"
            className={`filter ${filter === f ? 'active' : ''}`}
            onClick={() => onFilterChange(f)}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="panel" style={{ padding: '8px 20px' }}>
        {list.length ? (
          list.map((t) => (
            <div key={t.id} className="row" onClick={() => onOpenReceipt(t)}>
              <div className="row-left">
                <span className="avatar">
                  {t.kind === 'sent' ? '↗' : t.kind === 'bill' ? '▣' : '↙'}
                </span>
                <div>
                  <strong>{t.title}</strong>
                  <small>
                    {t.date} · {t.kind}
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
          <div className="empty">No matching transactions.</div>
        )}
      </div>
    </>
  );
}

export function BillsScreen({
  onReviewBill,
}: {
  onReviewBill: (payload: {
    type: string;
    account: string;
    amount: number;
    focusAccount: () => void;
    focusAmount: () => void;
  }) => void;
}) {
  const [billType, setBillType] = useState(BILL_TYPES[0][1]);
  const [billAccount, setBillAccount] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const typeRef = useRef<HTMLSelectElement | null>(null);
  const accountRef = useRef<HTMLInputElement | null>(null);
  const amountRef = useRef<HTMLInputElement | null>(null);

  const selectQuickBill = (name: string) => {
    setBillType(name);
    typeRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = () => {
    onReviewBill({
      type: billType,
      account: billAccount.trim(),
      amount: Number(billAmount),
      focusAccount: () => accountRef.current?.focus(),
      focusAmount: () => amountRef.current?.focus(),
    });
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Recharge &amp; bill payments</h1>
          <p>Enter details to simulate a payment.</p>
        </div>
      </div>

      <div className="quick-grid">
        {BILL_TYPES.map(([icon, name]) => (
          <button
            key={name}
            type="button"
            className="quick"
            onClick={() => selectQuickBill(name)}
          >
            <span className="emoji">{icon}</span>
            {name}
          </button>
        ))}
      </div>

      <div className="panel" style={{ marginTop: '20px' }}>
        <h2>Pay a bill</h2>
        <label htmlFor="billType">Bill type</label>
        <select
          ref={typeRef}
          id="billType"
          className="input"
          value={billType}
          onChange={(e) => setBillType(e.target.value)}
        >
          {BILL_TYPES.map(([, name]) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <div className="form-grid">
          <div>
            <label htmlFor="billAccount">Mobile / account number</label>
            <input
              ref={accountRef}
              id="billAccount"
              className="input"
              inputMode="numeric"
              placeholder="10 digit number"
              value={billAccount}
              onChange={(e) => setBillAccount(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="billAmount">Amount (₹)</label>
            <input
              ref={amountRef}
              id="billAmount"
              className="input"
              type="number"
              min="1"
              max="100000"
              placeholder="e.g. 720"
              value={billAmount}
              onChange={(e) => setBillAmount(e.target.value)}
            />
          </div>
        </div>

        <div className="hint" style={{ marginTop: '16px' }}>
          🧾 Demo only: no account is contacted and no payment is processed.
        </div>
        <div className="buttons">
          <button type="button" className="btn" onClick={handleSubmit}>
            Continue to review
          </button>
        </div>
      </div>
    </>
  );
}

export function FeaturesScreen({
  reminders,
  onCheckBalance,
  onFindAtm,
  onOpenReminderDialog,
  onHelp,
  onRemoveReminder,
}: {
  reminders: ReminderItem[];
  onCheckBalance: () => void;
  onFindAtm: () => void;
  onOpenReminderDialog: () => void;
  onHelp: () => void;
  onRemoveReminder: (id: string) => void;
}) {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>More features</h1>
          <p>Useful tools made for everyday confidence.</p>
        </div>
      </div>

      <div className="feature-grid">
        <button type="button" className="feature" onClick={onCheckBalance}>
          <span>◉</span>Ask balance (voice)
        </button>
        <button type="button" className="feature" onClick={onFindAtm}>
          <span>📍</span>Find nearest ATM
        </button>
        <button type="button" className="feature" onClick={onOpenReminderDialog}>
          <span>🔔</span>Set bill reminders
        </button>
        <button type="button" className="feature" onClick={onHelp}>
          <span>🎧</span>Help &amp; support
        </button>
      </div>

      <div className="panel" style={{ marginTop: '20px' }}>
        <h2>Bill reminders</h2>
        {reminders.length ? (
          reminders.map((r) => (
            <div key={r.id} className="row">
              <div className="row-left">
                <span className="avatar">🔔</span>
                <div>
                  <strong>{r.name}</strong>
                  <small>Due {r.date}</small>
                </div>
              </div>
              <button
                type="button"
                className="btn danger"
                onClick={() => onRemoveReminder(r.id)}
              >
                Remove
              </button>
            </div>
          ))
        ) : (
          <div className="empty">No reminders set yet.</div>
        )}
      </div>
    </>
  );
}

export function SettingsScreen({
  settings,
  onUpdateSettings,
  onAddFunds,
  onBackWelcome,
}: {
  settings: VoiceSettings;
  onUpdateSettings: (next: VoiceSettings, announceLang?: boolean) => void;
  onAddFunds: () => void;
  onBackWelcome: () => void;
}) {
  const toggles: Array<['voice' | 'large' | 'contrast', string, string, string]> = [
    ['voice', '🎙', 'Voice assistance', 'Speak screen responses aloud'],
    ['large', 'Ａ', 'Large text mode', 'Make labels and controls easier to read'],
    ['contrast', '◐', 'High contrast mode', 'Strengthen color contrast'],
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings &amp; accessibility</h1>
          <p>Adjust the app for your comfort and language.</p>
        </div>
      </div>

      <div className="panel">
        {toggles.map(([key, icon, title, desc]) => (
          <div key={key} className="setting">
            <div className="setting-left">
              <span className="setting-icon">{icon}</span>
              <div>
                <div className="setting-title">{title}</div>
                <div className="setting-desc">{desc}</div>
              </div>
            </div>
            <input
              className="switch"
              type="checkbox"
              checked={Boolean(settings[key])}
              aria-label={title}
              onChange={(e) => onUpdateSettings({ ...settings, [key]: e.target.checked })}
            />
          </div>
        ))}

        <div className="setting">
          <div className="setting-left">
            <span className="setting-icon">🌐</span>
            <div>
              <div className="setting-title">Language</div>
              <div className="setting-desc">Choose spoken response language</div>
            </div>
          </div>
          <select
            id="language"
            className="input"
            style={{ width: 'auto' }}
            value={settings.language}
            onChange={(e) => onUpdateSettings({ ...settings, language: e.target.value }, true)}
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.label}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="setting">
          <div className="setting-left">
            <span className="setting-icon">🛡</span>
            <div>
              <div className="setting-title">Security &amp; privacy</div>
              <div className="setting-desc">Demo data is stored in an AES-256-GCM encrypted vault</div>
            </div>
          </div>
          <span>›</span>
        </div>
      </div>

      <div className="panel">
        <h2>About Voice UPI</h2>
        <p className="muted">
          An accessibility-focused UPI journey prototype designed for senior citizens. All balance,
          payments and receipts are simulations.
        </p>
        <div className="buttons">
          <button type="button" className="btn secondary" onClick={onAddFunds}>
            + Add ₹5,000 demo funds
          </button>
          <button type="button" className="btn outline" onClick={onBackWelcome}>
            Welcome screen
          </button>
        </div>
      </div>
    </>
  );
}
