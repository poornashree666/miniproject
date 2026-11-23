import {
  Clock,
  Home,
  LogOut,
  Send,
  Settings,
  Wallet,
} from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { AppView } from '../types.ts';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onSignOut: () => void;
  t: TranslationBundle;
}

export function TopBar({ activeView, onNavigate, onSignOut, t }: TopBarProps) {
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'guide', label: t.nav.guide },
    { id: 'balance', label: t.nav.balance },
    { id: 'send', label: t.nav.send },
    { id: 'history', label: t.nav.history },
    { id: 'settings', label: t.nav.settings },
  ];

  const mobileTabs: Array<{ id: AppView; label: string; icon: typeof Home }> = [
    { id: 'guide', label: t.nav.guide, icon: Home },
    { id: 'balance', label: t.nav.balance, icon: Wallet },
    { id: 'send', label: t.nav.send, icon: Send },
    { id: 'history', label: t.nav.history, icon: Clock },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  return (
    <>
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="text-xl font-bold tracking-tight text-[#0F1E3D] font-display whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.brandName}
          </button>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {navItems.map((item) => {
              const isActive =
                activeView === item.id ||
                (item.id === 'send' && activeView === 'bills') ||
                (item.id === 'settings' && activeView === 'contacts');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`py-2 text-sm sm:text-base font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'text-blue-700 border-blue-700'
                      : 'text-slate-600 border-transparent hover:text-slate-950 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-900 font-semibold text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150"
            >
              <LogOut className="w-4 h-4 text-slate-700 shrink-0" />
              <span>{t.nav.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 h-16"
        aria-label="Mobile navigation"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                isActive ? 'text-blue-700 font-bold' : 'text-slate-600 font-medium'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[11px] leading-none truncate max-w-[64px]">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
