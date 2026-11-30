import { useState } from 'react';
import { ArrowLeft, Building2, Check, Copy, PlusCircle, ShieldCheck, Volume2 } from 'lucide-react';
import { addDemoFunds } from '../api/client.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { PublicUserProfile } from '../types.ts';

interface BalanceViewProps {
  user: PublicUserProfile;
  t: TranslationBundle;
  onUserUpdated: (user: PublicUserProfile) => void;
  onSpeak: (text: string) => void;
  onBack: () => void;
}

export function BalanceView({
  user,
  t,
  onUserUpdated,
  onSpeak,
  onBack,
}: BalanceViewProps) {
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const handleSlug = user.email.split('@')[0] || 'member';
  const upiId = `${handleSlug}@okswara`;

  async function handleCopyUpi() {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  }

  async function handleAddDemoFunds() {
    setAdding(true);
    setNotice(null);
    try {
      const updated = await addDemoFunds();
      onUserUpdated(updated);
      const msg = `Added 5,000 prototype rupees. Your new balance is ${updated.balance.toLocaleString('en-IN')} rupees.`;
      setNotice(msg);
      onSpeak(msg);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to add demo funds.');
    } finally {
      setAdding(false);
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

      <section className="bg-white border border-[#E2E8E5] rounded-2xl overflow-hidden shadow-sm">
        {/* Verified Bank Balance Header */}
        <div className="bg-gradient-to-br from-[#0B2B26] via-[#0F3831] to-[#13463D] text-white p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5 text-sm text-emerald-200 font-medium">
              <Building2 className="w-4 h-4 shrink-0" />
              <span>{user.bankName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{user.maskedAccount}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleCopyUpi}
                aria-label="Copy UPI ID"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-mono text-xs sm:text-sm cursor-pointer transition-colors"
              >
                <span>{upiId}</span>
                {copiedUpi ? (
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-emerald-200" />
                )}
              </button>
            </div>
            <p className="text-base font-medium text-emerald-100">{t.balanceLabel}</p>
            <p className="text-4xl sm:text-5xl font-bold font-mono tabular-nums tracking-tight text-white">
              ₹{user.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSpeak(t.guidance.balanceAnnounce(user.balance))}
            className="inline-flex items-center justify-center gap-2.5 min-h-[52px] px-6 py-3 rounded-xl bg-[#0D7A5F] hover:bg-[#109372] text-white font-bold text-base cursor-pointer transition-colors self-start sm:self-center shrink-0"
          >
            <Volume2 className="w-5 h-5 shrink-0" />
            <span>{t.hearBalance}</span>
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <p className="text-base text-[#4A5D58]">{t.prototypeAccountNote}</p>

          {notice && (
            <div
              role="status"
              className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-base font-semibold"
            >
              {notice}
            </div>
          )}

          <div className="pt-4 border-t border-[#EDF1EE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 text-base text-[#4A5D58] max-w-xl">
              <ShieldCheck className="w-5 h-5 text-[#0D7A5F] shrink-0 mt-1" />
              <span>
                Practicing here is completely safe. Add demo funds anytime to keep practicing voice transfers.
              </span>
            </div>

            <button
              type="button"
              disabled={adding}
              onClick={handleAddDemoFunds}
              className="inline-flex items-center justify-center gap-2 min-h-[50px] px-5 py-3 rounded-xl bg-[#F6F8F7] hover:bg-[#EBF1EE] border border-[#DDE5E1] text-[#0B2B26] font-bold text-base cursor-pointer shrink-0 disabled:opacity-60"
            >
              <PlusCircle className="w-5 h-5 text-[#0D7A5F]" />
              <span>{adding ? 'Adding...' : 'Add ₹5,000 Demo Funds'}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
