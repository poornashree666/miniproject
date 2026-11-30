import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, Search, Volume2 } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { PrototypeTransaction } from '../types.ts';

interface HistoryViewProps {
  transactions: PrototypeTransaction[];
  t: TranslationBundle;
  onSpeak: (text: string) => void;
  onBack: () => void;
}

export function HistoryView({ transactions, t, onSpeak, onBack }: HistoryViewProps) {
  const [filter, setFilter] = useState<'all' | 'sent' | 'bill' | 'added'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter !== 'all' && tx.type !== filter) return false;
      if (!q) return true;
      return (
        tx.recipientName.toLowerCase().includes(q) ||
        tx.note.toLowerCase().includes(q) ||
        tx.referenceId.toLowerCase().includes(q)
      );
    });
  }, [transactions, filter, query]);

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

      <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2B26]">
              {t.actions.viewHistory}
            </h1>
            <p className="text-sm sm:text-base text-[#4A5D58] mt-1">
              {transactions.length} prototype records · Tap Hear to read any receipt aloud
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F6F4] rounded-xl" role="tablist">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'sent', label: 'Sent' },
                { id: 'bill', label: 'Bills' },
                { id: 'added', label: 'Added Funds' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  filter === tab.id
                    ? 'bg-white text-[#0B2B26] shadow-sm'
                    : 'text-[#4A5D58] hover:text-[#0B2B26]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative max-w-md">
          <Search className="w-5 h-5 text-[#7A8C87] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, note, or UPI reference..."
            aria-label="Search prototype transactions"
            className="w-full min-h-[48px] pl-11 pr-4 rounded-xl border border-[#DDE5E1] bg-[#F6F8F7] focus:bg-white text-base text-[#0B2B26] focus:border-[#0D7A5F]"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center text-lg text-[#4A5D58]">
            No matching prototype transactions found.
          </div>
        ) : (
          <div className="divide-y divide-[#EDF1EE]">
            {filtered.map((tx) => {
              const isCredit = tx.type === 'added';
              const spokenSummary = isCredit
                ? `Added ${tx.amount} prototype rupees on ${new Date(tx.createdAt).toLocaleDateString('en-IN')}.`
                : `${tx.amount} rupees paid to ${tx.recipientName} for ${tx.note} on ${new Date(tx.createdAt).toLocaleDateString('en-IN')}. Status ${tx.status}.`;
              return (
                <div
                  key={tx.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                        isCredit
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#F2F6F4] text-[#0B2B26]'
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="w-5 h-5" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5" />
                      )}
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-base sm:text-lg font-bold text-[#0B2B26]">
                          {tx.recipientName}
                        </p>
                        <span className="text-xs sm:text-sm text-[#4A5D58] font-mono tabular-nums">
                          · {tx.referenceId}
                        </span>
                      </div>
                      <p className="text-sm sm:text-base text-[#4A5D58] tabular-nums">
                        {tx.note} ·{' '}
                        {new Date(tx.createdAt).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="sm:text-right">
                      <p
                        className={`text-lg sm:text-xl font-bold font-mono tabular-nums ${
                          isCredit ? 'text-emerald-700' : 'text-[#0B2B26]'
                        }`}
                      >
                        {isCredit ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-emerald-700">
                        {tx.status}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSpeak(spokenSummary)}
                      aria-label={`Read transaction to ${tx.recipientName} aloud`}
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#F6F8F7] hover:bg-emerald-50 border border-[#DDE5E1] text-[#0B2B26] font-semibold text-sm cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4 text-[#0D7A5F]" />
                      <span>Hear</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
