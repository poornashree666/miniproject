import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  AtSign,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Volume2,
  XCircle,
} from 'lucide-react';
import { addTrustedContact, simulateTransaction } from '../api/client.ts';
import { buildDirectPayee } from '../engines/commandEngine.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type {
  PrototypeTransaction,
  PublicUserProfile,
  TrustedContact,
} from '../types.ts';

interface SendMoneyFlowProps {
  user: PublicUserProfile;
  t: TranslationBundle;
  initialContact: TrustedContact | null;
  initialAmount: number | null;
  initialNote?: string;
  initialType?: 'sent' | 'bill';
  voiceTriggerSignal?: { action: 'CONFIRM' | 'CANCEL' | 'REPEAT'; seq: number } | null;
  onUserUpdated: (user: PublicUserProfile) => void;
  onContactSelected?: (contact: TrustedContact | null) => void;
  onSpeak: (text: string) => void;
  onGuidanceChange: (text: string) => void;
  onOpenContacts: () => void;
  onDone: () => void;
}

const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000, 5000];

export function SendMoneyFlow({
  user,
  t,
  initialContact,
  initialAmount,
  initialNote,
  initialType = 'sent',
  voiceTriggerSignal,
  onUserUpdated,
  onContactSelected,
  onSpeak,
  onGuidanceChange,
  onOpenContacts,
  onDone,
}: SendMoneyFlowProps) {
  const [selectedContact, setSelectedContact] = useState<TrustedContact | null>(
    initialContact
  );
  const [contactSearch, setContactSearch] = useState('');
  const [amountInput, setAmountInput] = useState<string>(
    initialAmount ? String(initialAmount) : ''
  );
  const [noteInput, setNoteInput] = useState<string>(
    initialNote || (initialType === 'bill' ? 'Utility bill payment' : 'Family transfer')
  );
  const [step, setStep] = useState<1 | 2 | 3 | 4>(() => {
    if (initialContact && initialAmount) return 3;
    if (initialContact) return 2;
    return 1;
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PrototypeTransaction | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // Pay anyone directly (UPI ID, 10-digit phone, or any name without saving first)
  const [directInput, setDirectInput] = useState('');
  const [directLabel, setDirectLabel] = useState('');
  const [directError, setDirectError] = useState<string | null>(null);
  const [savedAfterPay, setSavedAfterPay] = useState(false);

  // Quick-add person inline in Step 1
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRelation, setNewRelation] = useState('');
  const [newUpiId, setNewUpiId] = useState('');
  const [newPhone4, setNewPhone4] = useState('');
  const [savingContact, setSavingContact] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    if (initialContact) {
      setSelectedContact(initialContact);
    }
    if (initialAmount && initialAmount > 0) {
      setAmountInput(String(initialAmount));
    }
    if (initialContact && initialAmount && initialAmount > 0) {
      setStep(3);
    } else if (initialContact) {
      setStep(2);
    }
  }, [initialContact, initialAmount]);

  useEffect(() => {
    if (step === 1) {
      onGuidanceChange(t.guidance.askRecipient);
    } else if (step === 2 && selectedContact) {
      onGuidanceChange(t.guidance.askAmount(selectedContact.name));
    } else if (step === 3 && selectedContact && Number(amountInput) > 0) {
      onGuidanceChange(t.guidance.confirmPayment(Number(amountInput), selectedContact.name));
    }
  }, [step, selectedContact?.id]);

  useEffect(() => {
    if (!voiceTriggerSignal) return;
    if (voiceTriggerSignal.action === 'CANCEL') {
      onGuidanceChange(t.guidance.cancelled);
      onSpeak(t.guidance.cancelled);
      onDone();
    } else if (voiceTriggerSignal.action === 'CONFIRM' && step === 3) {
      void handleConfirmPayment();
    } else if (voiceTriggerSignal.action === 'REPEAT') {
      if (step === 3 && selectedContact) {
        const msg = t.guidance.confirmPayment(Number(amountInput), selectedContact.name);
        onSpeak(msg);
      }
    }
  }, [voiceTriggerSignal?.seq]);

  const filteredContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    if (!q) return user.contacts;
    return user.contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.relation.toLowerCase().includes(q) ||
        c.upiId.toLowerCase().includes(q) ||
        c.phoneLast4.includes(q)
    );
  }, [user.contacts, contactSearch]);

  const parsedAmount = Number(amountInput);
  const isHighAmount = Number.isFinite(parsedAmount) && parsedAmount >= 5000;
  const isInsufficient = Number.isFinite(parsedAmount) && parsedAmount > user.balance;

  function handleSelectContact(contact: TrustedContact) {
    setError(null);
    setDirectError(null);
    setSavedAfterPay(false);
    setSelectedContact(contact);
    onContactSelected?.(contact);
    const msg = t.guidance.askAmount(contact.name);
    onGuidanceChange(msg);
    onSpeak(msg);
    setStep(2);
  }

  function handlePayAnyoneSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDirectError(null);
    const payee = buildDirectPayee(directInput, directLabel);
    if (!payee) {
      setDirectError(
        'Enter a valid UPI ID (example: name@okaxis), 10-digit mobile number, or recipient name.'
      );
      return;
    }
    setDirectInput('');
    setDirectLabel('');
    handleSelectContact(payee);
  }

  function handleProceedToConfirm() {
    setError(null);
    if (!selectedContact) {
      setStep(1);
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter or select a valid rupee amount.');
      return;
    }
    if (parsedAmount > user.balance) {
      const msg = t.guidance.insufficientFunds(user.balance);
      setError(msg);
      onSpeak(msg);
      return;
    }
    const confirmMsg = t.guidance.confirmPayment(parsedAmount, selectedContact.name);
    onGuidanceChange(confirmMsg);
    onSpeak(confirmMsg);
    setStep(3);
  }

  async function handleConfirmPayment() {
    if (!selectedContact || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await simulateTransaction({
        recipientName: selectedContact.name,
        recipientUpiId: selectedContact.upiId,
        amount: parsedAmount,
        note: noteInput,
        type: initialType === 'bill' || selectedContact.isBiller ? 'bill' : 'sent',
      });
      onUserUpdated(res.user);
      setReceipt(res.transaction);
      setStep(4);
      const doneMsg = t.guidance.paymentCompleted(
        res.transaction.amount,
        res.transaction.recipientName,
        res.transaction.referenceId
      );
      onGuidanceChange(doneMsg);
      onSpeak(doneMsg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete prototype transfer.';
      setError(msg);
      onSpeak(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Step Progress Bar */}
      <div className="bg-white border border-[#E2E8E5] rounded-2xl p-3 sm:p-4 shadow-sm">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { num: 1, label: t.sendFlow.step1Title },
            { num: 2, label: t.sendFlow.step2Title },
            { num: 3, label: t.sendFlow.step3Title },
            { num: 4, label: t.sendFlow.step4Title },
          ].map((s) => (
            <div
              key={s.num}
              className={`px-3.5 py-2.5 rounded-xl text-sm sm:text-base font-bold text-center transition-colors ${
                step === s.num
                  ? 'bg-[#0B2B26] text-white'
                  : step > s.num
                  ? 'bg-emerald-50 text-[#0D7A5F] border border-emerald-200/70'
                  : 'bg-[#F6F8F7] text-[#4A5D58]'
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>
      </div>

      {/* Step 1: Choose Recipient */}
      {step === 1 && (
        <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[#0B2B26]">{t.sendFlow.step1Title}</h2>
              <p className="text-base sm:text-lg text-[#4A5D58] mt-1">
                {t.sendFlow.selectRecipientPrompt}
              </p>
            </div>
            <button
              type="button"
              onClick={onDone}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#DDE5E1] bg-[#F6F8F7] hover:bg-[#EAF1EE] text-[#0B2B26] font-semibold text-base cursor-pointer self-start transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>{t.sendFlow.cancelButton}</span>
            </button>
          </div>

          {/* Pay Anyone Directly: Any UPI ID, 10-digit mobile number, or name */}
          <form
            onSubmit={handlePayAnyoneSubmit}
            className="p-5 rounded-2xl bg-[#F6F8F7] border border-[#E2E8E5] space-y-3"
          >
            <div className="flex items-center gap-2.5">
              <AtSign className="w-5 h-5 text-[#0D7A5F] shrink-0" />
              <div>
                <h3 className="text-lg font-bold text-[#0B2B26]">
                  Pay Anyone (UPI ID, Mobile Number, or Name)
                </h3>
                <p className="text-sm text-[#4A5D58]">
                  Send to anyone right away — no need to add them to Trusted Contacts first.
                </p>
              </div>
            </div>

            {directError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm font-semibold">
                {directError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5">
                <input
                  type="text"
                  value={directInput}
                  onChange={(e) => {
                    setDirectError(null);
                    setDirectInput(e.target.value);
                  }}
                  placeholder="UPI ID (priya@okaxis), 10-digit phone, or name"
                  aria-label="Enter any UPI ID, mobile number, or name"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4DFDA] bg-white text-base text-[#0B2B26]"
                />
              </div>
              <div className="md:col-span-4">
                <input
                  type="text"
                  value={directLabel}
                  onChange={(e) => setDirectLabel(e.target.value)}
                  placeholder="Recipient name (optional)"
                  aria-label="Optional recipient name"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4DFDA] bg-white text-base text-[#0B2B26]"
                />
              </div>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A624C] text-white font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>Pay Directly</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          </form>

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-[#0B2B26]">Or Pick a Trusted Contact</h3>
              <div className="relative w-full sm:max-w-md">
                <Search className="w-5 h-5 text-[#7A8C87] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder="Search contacts or type any UPI / name..."
                  aria-label="Search trusted contacts"
                  className="w-full min-h-[48px] pl-11 pr-4 rounded-xl border border-[#E2E8E5] bg-[#F6F8F7] focus:bg-white text-base text-[#0B2B26]"
                />
              </div>
            </div>

            {contactSearch.trim().length >= 2 && filteredContacts.length === 0 && (
              (() => {
                const quickDirect = buildDirectPayee(contactSearch);
                if (!quickDirect) return null;
                return (
                  <button
                    type="button"
                    onClick={() => handleSelectContact(quickDirect)}
                    className="w-full text-left p-4 rounded-2xl border-2 border-[#0D7A5F] bg-emerald-50/60 hover:bg-emerald-50 flex items-center justify-between gap-4 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-full bg-[#0D7A5F] text-white font-bold text-lg flex items-center justify-center shrink-0">
                        {quickDirect.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-base sm:text-lg font-bold text-[#0B2B26] truncate">
                          Pay {quickDirect.name} directly
                        </p>
                        <p className="text-sm text-[#0D7A5F] font-mono truncate">
                          {quickDirect.upiId} · {quickDirect.relation}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-[#0D7A5F] shrink-0" />
                  </button>
                );
              })()
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredContacts.map((contact) => (
              <button
                key={contact.id}
                type="button"
                onClick={() => handleSelectContact(contact)}
                className="text-left p-5 rounded-2xl border border-[#E2E8E5] bg-white hover:bg-[#F2F6F4] hover:border-[#0D7A5F] transition-colors flex items-center gap-4 min-h-[92px] cursor-pointer"
              >
                <div className="w-13 h-13 rounded-full bg-emerald-100 text-emerald-950 font-bold text-lg flex items-center justify-center shrink-0">
                  {contact.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-base sm:text-lg font-bold text-[#0B2B26] truncate">
                    {contact.name}
                  </p>
                  <p className="text-sm text-[#4A5D58] truncate">
                    {contact.relation} · <span className="font-mono tabular-nums">{contact.upiId}</span>
                  </p>
                </div>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setContactError(null);
                setShowQuickAdd((prev) => !prev);
              }}
              className="text-left p-5 rounded-2xl border border-dashed border-[#0D7A5F]/50 bg-emerald-50/40 hover:bg-emerald-50/80 transition-colors flex items-center gap-4 min-h-[92px] cursor-pointer"
            >
              <div className="w-13 h-13 rounded-full bg-[#0D7A5F] text-white flex items-center justify-center shrink-0">
                <UserPlus className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-base sm:text-lg font-bold text-[#0B2B26]">Save New Contact</p>
                <p className="text-sm text-[#0D7A5F]">Add family member for 1-tap reuse</p>
              </div>
            </button>
          </div>

          {showQuickAdd && (
            <form
              onSubmit={async (e: React.FormEvent) => {
                e.preventDefault();
                setContactError(null);
                setSavingContact(true);
                try {
                  const updated = await addTrustedContact({
                    name: newName,
                    relation: newRelation || 'Family',
                    upiId: newUpiId,
                    phoneLast4: newPhone4 || '0000',
                  });
                  onUserUpdated(updated);
                  const added = updated.contacts[0];
                  setShowQuickAdd(false);
                  setNewName('');
                  setNewRelation('');
                  setNewUpiId('');
                  setNewPhone4('');
                  if (added) {
                    handleSelectContact(added);
                  }
                } catch (err) {
                  setContactError(
                    err instanceof Error ? err.message : 'Unable to save trusted contact.'
                  );
                } finally {
                  setSavingContact(false);
                }
              }}
              className="p-6 rounded-2xl bg-[#F6F8F7] border border-[#E2E8E5] space-y-4"
            >
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-xl font-bold text-[#0B2B26]">
                  Add New Trusted Person
                </h3>
                <button
                  type="button"
                  onClick={() => setShowQuickAdd(false)}
                  className="text-sm font-bold text-[#4A5D58] hover:text-[#0B2B26] cursor-pointer"
                >
                  Close
                </button>
              </div>

              {contactError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-base font-medium">
                  {contactError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="quick-name" className="block text-sm font-semibold text-[#0B2B26] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="quick-name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Suresh Uncle"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4DFDA] bg-white text-base text-[#0B2B26]"
                  />
                </div>
                <div>
                  <label htmlFor="quick-relation" className="block text-sm font-semibold text-[#0B2B26] mb-1.5">
                    Relationship / Role
                  </label>
                  <input
                    id="quick-relation"
                    type="text"
                    value={newRelation}
                    onChange={(e) => setNewRelation(e.target.value)}
                    placeholder="e.g., Brother, Doctor"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4DFDA] bg-white text-base text-[#0B2B26]"
                  />
                </div>
                <div>
                  <label htmlFor="quick-upi" className="block text-sm font-semibold text-[#0B2B26] mb-1.5">
                    UPI ID
                  </label>
                  <input
                    id="quick-upi"
                    type="text"
                    required
                    value={newUpiId}
                    onChange={(e) => setNewUpiId(e.target.value)}
                    placeholder="suresh@oksbi"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4DFDA] bg-white font-mono text-base text-[#0B2B26]"
                  />
                </div>
                <div>
                  <label htmlFor="quick-phone" className="block text-sm font-semibold text-[#0B2B26] mb-1.5">
                    Last 4 Digits of Phone
                  </label>
                  <input
                    id="quick-phone"
                    type="text"
                    maxLength={4}
                    inputMode="numeric"
                    value={newPhone4}
                    onChange={(e) => setNewPhone4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="9845"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4DFDA] bg-white font-mono text-base text-[#0B2B26]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="submit"
                  disabled={savingContact}
                  className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A624C] text-white font-bold text-base cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {savingContact ? 'Saving...' : 'Save & Pay This Person'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowQuickAdd(false)}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl bg-white border border-[#D4DFDA] hover:bg-[#F2F6F4] text-[#0B2B26] font-semibold text-base cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="pt-4 border-t border-[#EDF1EE] flex flex-wrap items-center justify-between gap-3 text-sm sm:text-base text-[#4A5D58]">
            <div className="flex items-center gap-2.5">
              <UserPlus className="w-5 h-5 text-[#0D7A5F] shrink-0" />
              <span>
                Tip: Save family members or doctors anytime in Trusted Contacts.
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenContacts}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#0B2B26] font-bold text-sm sm:text-base cursor-pointer shrink-0 transition-colors"
            >
              Open Trusted Contacts
            </button>
          </div>
        </section>
      )}

      {/* Step 2: Amount Entry */}
      {step === 2 && selectedContact && (
        <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 sm:p-10 shadow-sm space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EDF1EE] pb-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#0B2B26] text-white font-bold text-xl flex items-center justify-center shrink-0">
                {selectedContact.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium text-[#4A5D58]">Paying to verified UPI</p>
                <h2 className="text-xl sm:text-2xl font-bold text-[#0B2B26]">
                  {selectedContact.name} · {selectedContact.relation}
                </h2>
                <p className="text-sm sm:text-base text-[#4A5D58] font-mono">
                  {selectedContact.upiId}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedContact(null);
                onContactSelected?.(null);
                setStep(1);
              }}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#DDE5E1] hover:bg-[#F2F6F4] text-[#0B2B26] font-semibold text-sm sm:text-base cursor-pointer self-start transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Change Person</span>
            </button>
          </div>

          {/* Centered Big Amount Field */}
          <div className="max-w-lg mx-auto text-center space-y-5">
            <label htmlFor="amount-input" className="block text-lg font-bold text-[#0B2B26]">
              {t.sendFlow.enterAmountPrompt}
            </label>

            <div className="relative flex items-center justify-center">
              <span className="text-4xl sm:text-5xl font-bold text-[#7A8C87] mr-2">₹</span>
              <input
                id="amount-input"
                type="number"
                min={1}
                max={100000}
                inputMode="numeric"
                value={amountInput}
                onChange={(e) => {
                  setError(null);
                  setAmountInput(e.target.value);
                }}
                placeholder="0"
                className="w-56 sm:w-72 min-h-[76px] px-4 text-center rounded-2xl border-2 border-[#DDE5E1] focus:border-[#0D7A5F] bg-[#F6F8F7] focus:bg-white text-4xl sm:text-5xl font-bold font-mono tabular-nums text-[#0B2B26]"
              />
            </div>

            {/* Quick Tap Rupee Buttons */}
            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setError(null);
                    setAmountInput(String(amt));
                  }}
                  className={`min-h-[46px] px-4 py-2 rounded-xl border font-bold font-mono tabular-nums text-base cursor-pointer transition-colors ${
                    Number(amountInput) === amt
                      ? 'bg-[#0D7A5F] border-[#0D7A5F] text-white'
                      : 'bg-[#F6F8F7] hover:bg-[#EAF1EE] border-[#E2E8E5] text-[#0B2B26]'
                  }`}
                >
                  ₹{amt.toLocaleString('en-IN')}
                </button>
              ))}
            </div>

            <div className="pt-2 text-left">
              <label htmlFor="note-input" className="block text-sm font-semibold text-[#4A5D58] mb-1.5">
                Add a note (optional)
              </label>
              <input
                id="note-input"
                type="text"
                maxLength={80}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E2E8E5] bg-[#F6F8F7] focus:bg-white text-base text-[#0B2B26]"
              />
            </div>

            {isInsufficient && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-base font-semibold text-left">
                {t.guidance.insufficientFunds(user.balance)}
              </div>
            )}

            {error && !isInsufficient && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-base font-semibold text-left">
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={handleProceedToConfirm}
                disabled={!parsedAmount || parsedAmount <= 0 || isInsufficient}
                className="flex-1 min-h-[54px] px-8 py-3.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A624C] text-white font-bold text-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {t.sendFlow.nextButton}
              </button>
              <button
                type="button"
                onClick={onDone}
                className="min-h-[54px] px-6 py-3.5 rounded-xl bg-white hover:bg-[#F2F6F4] border border-[#D4DFDA] text-[#0B2B26] font-semibold text-lg cursor-pointer transition-colors"
              >
                {t.sendFlow.cancelButton}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Step 3: Review & Double Confirmation Sheet */}
      {step === 3 && selectedContact && (
        <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2B26]">
                {t.sendFlow.step3Title}
              </h2>
              <p className="text-base sm:text-lg text-[#4A5D58] mt-1">
                {t.sendFlow.confirmPrompt}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onSpeak(t.guidance.confirmPayment(parsedAmount, selectedContact.name))
              }
              className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#0B2B26] font-bold text-base cursor-pointer self-start transition-colors"
            >
              <Volume2 className="w-5 h-5 text-[#0D7A5F]" />
              <span>{t.sendFlow.readAloud}</span>
            </button>
          </div>

          {/* Payment Summary Table */}
          <div className="rounded-2xl bg-[#F6F8F7] border border-[#E2E8E5] p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm font-medium text-[#4A5D58]">Paying To</p>
              <p className="text-xl sm:text-2xl font-bold text-[#0B2B26] mt-1">
                {selectedContact.name}
              </p>
              <p className="text-sm sm:text-base text-[#4A5D58] mt-0.5 font-mono">
                {selectedContact.upiId}
              </p>
              {selectedContact.id.startsWith('direct-') ? (
                <p className="text-xs sm:text-sm font-semibold text-amber-700 mt-1 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>One-Time Recipient · Verify UPI ID carefully</span>
                </p>
              ) : (
                <p className="text-xs sm:text-sm font-semibold text-[#0D7A5F] mt-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {selectedContact.isBiller ? 'Verified Utility Biller' : 'Saved Trusted Contact'}
                  </span>
                </p>
              )}
            </div>

            <div>
              <p className="text-sm font-medium text-[#4A5D58]">Transfer Amount</p>
              <p className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-[#0D7A5F] mt-1">
                ₹{parsedAmount.toLocaleString('en-IN')}
              </p>
              <p className="text-sm sm:text-base text-[#4A5D58] mt-0.5">{noteInput}</p>
            </div>

            <div>
              <p className="text-sm font-medium text-[#4A5D58]">Debiting From</p>
              <p className="text-lg font-bold text-[#0B2B26] mt-1 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#4A5D58] shrink-0" />
                <span>{user.bankName}</span>
              </p>
              <p className="text-sm text-[#4A5D58] mt-0.5 font-mono tabular-nums">
                {user.maskedAccount} · After: ₹{(user.balance - parsedAmount).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {isHighAmount && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
              <p className="text-base font-semibold">
                {t.guidance.highAmountWarning(parsedAmount)}
              </p>
            </div>
          )}

          <div className="p-4 rounded-xl bg-[#F2F6F4] border border-[#E2E8E5] text-[#0B2B26] flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#0D7A5F] shrink-0 mt-0.5" />
            <p className="text-sm sm:text-base font-medium">{t.sendFlow.safetyPinReminder}</p>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-base font-semibold">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmPayment}
              className="flex-1 min-h-[58px] px-6 py-4 rounded-xl bg-[#0D7A5F] hover:bg-[#0A624C] text-white font-bold text-lg flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60 transition-colors"
            >
              <ShieldCheck className="w-6 h-6 shrink-0" />
              <span>{submitting ? 'Processing Payment...' : t.sendFlow.confirmButton}</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => setStep(2)}
              className="min-h-[58px] px-6 py-4 rounded-xl bg-white hover:bg-[#F2F6F4] border border-[#D4DFDA] text-[#0B2B26] font-bold text-lg cursor-pointer transition-colors"
            >
              {t.sendFlow.backButton}
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                onGuidanceChange(t.guidance.cancelled);
                onSpeak(t.guidance.cancelled);
                onDone();
              }}
              className="min-h-[58px] px-6 py-4 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-900 font-bold text-lg flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <XCircle className="w-5 h-5 shrink-0" />
              <span>{t.sendFlow.cancelButton}</span>
            </button>
          </div>
        </section>
      )}

      {/* Step 4: Verified Payment Receipt */}
      {step === 4 && receipt && (
        <section className="bg-white border border-[#E2E8E5] rounded-2xl overflow-hidden shadow-sm">
          <div className="bg-emerald-700 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-white/15 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <p className="text-sm font-medium text-emerald-100">
                  Payment Successful · Prototype Receipt
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold font-mono tabular-nums mt-0.5">
                  ₹{receipt.amount.toLocaleString('en-IN')}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onSpeak(
                  t.guidance.paymentCompleted(
                    receipt.amount,
                    receipt.recipientName,
                    receipt.referenceId
                  )
                )
              }
              className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-white text-[#0B2B26] font-bold text-base hover:bg-emerald-50 cursor-pointer self-start transition-colors"
            >
              <Volume2 className="w-5 h-5 text-[#0D7A5F]" />
              <span>{t.sendFlow.readAloud}</span>
            </button>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 text-base">
              <div>
                <p className="text-sm font-medium text-[#4A5D58]">Paid To</p>
                <p className="font-bold text-[#0B2B26] mt-1">{receipt.recipientName}</p>
                <p className="text-sm text-[#4A5D58] font-mono">{receipt.recipientUpiId}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#4A5D58]">UPI Reference ID</p>
                <div className="flex items-center gap-2 mt-1">
                  <p className="font-bold font-mono tabular-nums text-[#0B2B26]">
                    {receipt.referenceId}
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(receipt.referenceId);
                        setCopiedRef(true);
                        setTimeout(() => setCopiedRef(false), 2000);
                      } catch {
                        // Clipboard unavailable in restricted context
                      }
                    }}
                    aria-label="Copy UPI Reference ID"
                    className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-[#F2F6F4] hover:bg-[#E4ECE8] text-[#0B2B26] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {copiedRef ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#0D7A5F]" />
                        <span className="text-[#0D7A5F]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-[#4A5D58]">Date &amp; Time</p>
                <p className="font-bold text-[#0B2B26] mt-1 tabular-nums">
                  {new Date(receipt.createdAt).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#4A5D58]">Updated Balance</p>
                <p className="font-bold font-mono tabular-nums text-[#0D7A5F] mt-1">
                  ₹{user.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-4 border-t border-[#EDF1EE]">
              <button
                type="button"
                onClick={() => {
                  setSelectedContact(null);
                  onContactSelected?.(null);
                  setAmountInput('');
                  setReceipt(null);
                  setCopiedRef(false);
                  setSavedAfterPay(false);
                  setStep(1);
                }}
                className="min-h-[52px] px-6 py-3 rounded-xl bg-[#0D7A5F] hover:bg-[#0A624C] text-white font-bold text-base cursor-pointer transition-colors"
              >
                {t.sendFlow.sendAnother}
              </button>

              {selectedContact?.id.startsWith('direct-') &&
                !savedAfterPay &&
                !user.contacts.some(
                  (c) => c.upiId.toLowerCase() === receipt.recipientUpiId.toLowerCase()
                ) && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const updated = await addTrustedContact({
                          name: receipt.recipientName,
                          relation: 'Frequent Payee',
                          upiId: receipt.recipientUpiId,
                          phoneLast4: selectedContact.phoneLast4 || '0000',
                        });
                        onUserUpdated(updated);
                        setSavedAfterPay(true);
                      } catch {
                        // Ignore duplicate/validation error
                      }
                    }}
                    className="min-h-[52px] px-5 py-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#0B2B26] font-bold text-base inline-flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <UserPlus className="w-5 h-5 text-[#0D7A5F] shrink-0" />
                    <span>Save to Trusted Contacts</span>
                  </button>
                )}

              {savedAfterPay && (
                <span className="inline-flex items-center gap-2 min-h-[52px] px-4 py-3 text-[#0D7A5F] font-bold text-base">
                  <Check className="w-5 h-5 shrink-0" />
                  <span>Saved to Contacts</span>
                </span>
              )}

              <button
                type="button"
                onClick={onDone}
                className="min-h-[52px] px-6 py-3 rounded-xl bg-[#F2F6F4] hover:bg-[#E4ECE8] text-[#0B2B26] font-bold text-base cursor-pointer transition-colors"
              >
                {t.sendFlow.goHome}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
