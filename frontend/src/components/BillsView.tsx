import { ArrowLeft, ChevronRight, Droplets, Pill, Smartphone, Zap } from 'lucide-react';
import { BILLER_PRESETS } from '../data/billers.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { TrustedContact } from '../types.ts';

interface BillsViewProps {
  t: TranslationBundle;
  onSelectBiller: (contact: TrustedContact, suggestedAmount: number, note: string) => void;
  onBack: () => void;
}

const BILLER_VISUALS: Record<
  'electricity' | 'water' | 'mobile' | 'pharmacy',
  { icon: typeof Zap; toneClass: string }
> = {
  electricity: { icon: Zap, toneClass: 'bg-amber-50 text-amber-700' },
  water: { icon: Droplets, toneClass: 'bg-sky-50 text-sky-700' },
  mobile: { icon: Smartphone, toneClass: 'bg-blue-50 text-blue-700' },
  pharmacy: { icon: Pill, toneClass: 'bg-emerald-50 text-emerald-700' },
};

export function BillsView({ t, onSelectBiller, onBack }: BillsViewProps) {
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
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2B26]">
            {t.actions.payBills}
          </h1>
          <p className="text-base sm:text-lg text-[#4A5D58] mt-1">{t.actions.payBillsDesc}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {BILLER_PRESETS.map((biller) => {
            const visual = BILLER_VISUALS[biller.category];
            const Icon = visual.icon;
            return (
              <button
                key={biller.id}
                type="button"
                onClick={() =>
                  onSelectBiller(biller.contact, biller.suggestedAmount, biller.title)
                }
                className="text-left p-5 sm:p-6 rounded-2xl border border-[#E2E8E5] bg-white hover:bg-emerald-50/35 hover:border-[#0D7A5F] transition-colors flex items-center justify-between gap-4 cursor-pointer group"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 ${visual.toneClass}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-[#0B2B26] truncate">
                      {biller.title}
                    </h2>
                    <p className="text-sm sm:text-base text-[#4A5D58] mt-0.5 truncate">
                      {biller.subtitle}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#0B2B26]">
                    ₹{biller.suggestedAmount}
                  </span>
                  <ChevronRight className="w-5 h-5 text-[#7A8C87] group-hover:text-[#0D7A5F]" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
