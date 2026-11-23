import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Droplets,
  Eye,
  EyeOff,
  FileText,
  Pill,
  Send,
  Smartphone,
  Users,
  Volume2,
  Wallet,
  Zap,
} from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { AppView, PublicUserProfile, TrustedContact } from '../types.ts';

interface DashboardHubProps {
  user: PublicUserProfile;
  t: TranslationBundle;
  onNavigate: (view: AppView) => void;
  onSendToContact: (contact: TrustedContact) => void;
  onAnnounceBalance: () => void;
}

const AVATAR_TONES = [
  'bg-blue-100 text-blue-900',
  'bg-indigo-100 text-indigo-900',
  'bg-emerald-100 text-emerald-900',
  'bg-amber-100 text-amber-900',
  'bg-sky-100 text-sky-900',
  'bg-slate-200 text-slate-900',
];

export function DashboardHub({
  user,
  t,
  onNavigate,
  onSendToContact,
  onAnnounceBalance,
}: DashboardHubProps) {
  const [balanceHidden, setBalanceHidden] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const recent = user.transactions.slice(0, 4);
  const handleSlug = user.email.split('@')[0] || 'member';
  const upiHandle = `${handleSlug}@okswara`;

  async function handleCopyUpi() {
    try {
      await navigator.clipboard.writeText(upiHandle);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      // Clipboard blocked in restricted frame
    }
  }

  return (
    <div className="space-y-6">
      {/* Primary Bank & UPI Account Card (PhonePe / Google Pay Header Card) */}
      <section className="bg-[#0F1E3D] text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-sm text-blue-200 font-medium">
            <Building2 className="w-4 h-4 shrink-0" />
            <span>{user.bankName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{user.maskedAccount}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleCopyUpi}
              className="inline-flex items-center gap-1.5 font-mono text-blue-100 hover:text-white cursor-pointer"
              title="Copy your UPI ID"
            >
              <span>{upiHandle}</span>
              {copiedUpi ? (
                <Check className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-blue-200" />
              )}
            </button>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t.welcomeGreeting(user.fullName)}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
            {t.prototypeAccountNote}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:text-right shrink-0">
          <div>
            <div className="flex items-center lg:justify-end gap-2">
              <p className="text-sm font-medium text-blue-200">{t.balanceLabel}</p>
              <button
                type="button"
                onClick={() => setBalanceHidden((prev) => !prev)}
                aria-label={balanceHidden ? 'Show balance' : 'Hide balance'}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-blue-200 hover:bg-white/10 cursor-pointer"
              >
                {balanceHidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-white mt-0.5">
              {balanceHidden
                ? '₹ ••••••'
                : `₹${user.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
            </p>
          </div>

          <button
            type="button"
            onClick={onAnnounceBalance}
            className="inline-flex items-center justify-center gap-2.5 min-h-[50px] px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-base cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-5 h-5 shrink-0" />
            <span>{t.hearBalance}</span>
          </button>
        </div>
      </section>

      {/* Money Transfers & Quick Actions Grid (4 Primary Fintech Tiles) */}
      <section aria-label="Main Payment Actions" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('send')}
          className="text-left bg-white hover:border-blue-600 border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm transition-colors flex flex-col justify-between gap-4 min-h-[158px] cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center">
            <Send className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center justify-between gap-2">
              <span>{t.actions.sendMoney}</span>
              <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 shrink-0" />
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1 leading-snug">
              {t.actions.sendMoneyDesc}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('balance')}
          className="text-left bg-white hover:border-blue-600 border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm transition-colors flex flex-col justify-between gap-4 min-h-[158px] cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#0F1E3D] text-white flex items-center justify-center">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center justify-between gap-2">
              <span>{t.actions.checkBalance}</span>
              <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 shrink-0" />
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1 leading-snug">
              {t.actions.checkBalanceDesc}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('bills')}
          className="text-left bg-white hover:border-blue-600 border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm transition-colors flex flex-col justify-between gap-4 min-h-[158px] cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center justify-between gap-2">
              <span>{t.actions.payBills}</span>
              <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 shrink-0" />
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1 leading-snug">
              {t.actions.payBillsDesc}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="text-left bg-white hover:border-blue-600 border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm transition-colors flex flex-col justify-between gap-4 min-h-[158px] cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center justify-between gap-2">
              <span>{t.actions.viewHistory}</span>
              <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 shrink-0" />
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1 leading-snug">
              {t.actions.viewHistoryDesc}
            </p>
          </div>
        </button>
      </section>

      {/* Google Pay Style Quick People Row + Recharge & Bills Shortcuts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* People Quick-Pay Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-blue-700 shrink-0" />
              <h3 className="text-lg sm:text-xl font-bold text-[#0F1E3D]">
                {t.actions.trustedContacts}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('contacts')}
              className="text-sm font-bold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
            >
              Manage ({user.contacts.length})
            </button>
          </div>

          {/* Avatar Grid (GPay "People" Style) */}
          <div className="grid grid-cols-3 gap-3">
            {user.contacts.slice(0, 6).map((contact, idx) => {
              const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
              return (
                <button
                  key={contact.id}
                  type="button"
                  onClick={() => onSendToContact(contact)}
                  className="p-3 rounded-xl hover:bg-[#F4F7FA] transition-colors flex flex-col items-center text-center gap-2 cursor-pointer group"
                >
                  <div
                    className={`w-14 h-14 rounded-full font-bold text-lg flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${tone}`}
                  >
                    {contact.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="w-full min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{contact.name}</p>
                    <p className="text-xs text-slate-500 truncate">{contact.relation}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Utility Bill Shortcuts (PhonePe Style) */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-slate-700">Recharge &amp; Bills</p>
              <button
                type="button"
                onClick={() => onNavigate('bills')}
                className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                <span>See all</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: 'Electricity', icon: Zap },
                { label: 'Water', icon: Droplets },
                { label: 'Mobile', icon: Smartphone },
                { label: 'Pharmacy', icon: Pill },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onNavigate('bills')}
                    className="py-2.5 px-1 rounded-xl hover:bg-[#F4F7FA] flex flex-col items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-slate-800 truncate max-w-full">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent UPI Passbook / Transactions */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-[#0F1E3D]">
                {t.actions.viewHistory}
              </h3>
              <p className="text-sm text-slate-500">
                Latest activity in your prototype UPI ledger
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 min-h-[44px] px-3 text-sm sm:text-base font-bold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>View All</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {recent.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-base text-slate-600">
                No prototype transactions yet. Try sending ₹500 to a trusted contact.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('send')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm cursor-pointer"
              >
                {t.actions.sendMoney}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recent.map((tx) => {
                const isCredit = tx.type === 'added';
                return (
                  <div
                    key={tx.id}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                          isCredit
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="w-5 h-5" />
                        ) : (
                          <ArrowUpRight className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-bold text-slate-900 truncate">
                          {tx.recipientName}
                        </p>
                        <p className="text-sm text-slate-500 truncate">
                          {tx.note} ·{' '}
                          {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`text-base sm:text-lg font-bold font-mono tabular-nums ${
                          isCredit ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {isCredit ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs font-semibold text-emerald-700">{tx.status}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
