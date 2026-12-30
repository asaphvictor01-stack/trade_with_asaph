import { Link2, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { NAV_ITEMS } from '../data/botSlots';
import {
  AuthModalMode,
  DerivAccount,
  DerivConnectionStatus,
  NavTabId,
} from '../types/trading';
import { BrandMark } from './BrandMark';

interface TopBarProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onOpenAuthModal: (mode: Exclude<AuthModalMode, null>) => void;
  wsStatus: DerivConnectionStatus;
  account: DerivAccount | null;
}

function getStatusDotClass(status: DerivConnectionStatus): string {
  switch (status) {
    case 'connected':
      return 'bg-[#12c471]';
    case 'connecting':
      return 'bg-amber-400 animate-pulse';
    case 'error':
      return 'bg-rose-500';
    default:
      return 'bg-slate-500';
  }
}

function getStatusLabel(status: DerivConnectionStatus): string {
  switch (status) {
    case 'connected':
      return 'Deriv WS connected';
    case 'connecting':
      return 'Connecting to Deriv';
    case 'error':
      return 'Deriv WS error';
    default:
      return 'Deriv WS disconnected';
  }
}

export function TopBar({
  activeTab,
  onSelectTab,
  onOpenAuthModal,
  wsStatus,
  account,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const formattedBalance = account
    ? account.balance.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : null;

  return (
    <header className="sticky top-0 z-30 bg-[#0d1422]/95 backdrop-blur-sm border-b border-[#1c2638]">
      {/* Row 1: Brand + Auth Actions */}
      <div className="h-[52px] px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-[#182234]">
        <button
          type="button"
          onClick={() => {
            onSelectTab('free-bots');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6b1a] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BrandMark className="w-8 h-8 transition-transform duration-150 group-hover:scale-[1.03]" />
          <span className="text-[15px] sm:text-[16px] font-bold tracking-[-0.015em] text-slate-50">
            trade with ASAPH
          </span>
        </button>

        {/* Desktop utility buttons */}
        <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          {account && formattedBalance !== null ? (
            <button
              type="button"
              onClick={() => onOpenAuthModal('connect')}
              title={`${account.loginId} (${getStatusLabel(wsStatus)})`}
              className="inline-flex items-center gap-2 h-8 px-3 rounded-full text-[12px] font-semibold border bg-[#0f1f2e] border-[#21475e] text-slate-100 hover:bg-[#14293d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotClass(wsStatus)}`}
                aria-label={getStatusLabel(wsStatus)}
              />
              <span className="font-mono tabular-nums text-slate-50">
                {formattedBalance} {account.currency}
              </span>
              <span
                className={`text-[10px] font-mono font-bold tracking-wider px-1.5 py-0.5 rounded ${
                  account.isVirtual
                    ? 'bg-sky-500/20 text-[#38bdf8] border border-sky-500/35'
                    : 'bg-emerald-500/20 text-[#34d399] border border-emerald-500/35'
                }`}
              >
                {account.isVirtual ? 'DEMO' : 'REAL'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuthModal('connect')}
              title={getStatusLabel(wsStatus)}
              className="inline-flex items-center gap-2 h-8 px-3.5 rounded-full text-[12px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer bg-[#0e1f33] border-[#1f4466] text-[#38bdf8] hover:bg-[#132b45] hover:border-[#2d6291]"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotClass(wsStatus)}`}
                aria-label={getStatusLabel(wsStatus)}
              />
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Connect Deriv</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenAuthModal('login')}
            className="inline-flex items-center justify-center h-8 px-4 rounded-full text-[12px] font-semibold text-slate-100 bg-[#121b2b] border border-[#2a3850] hover:bg-[#182438] hover:border-[#394b6b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Log in
          </button>

          <button
            type="button"
            onClick={() => onOpenAuthModal('signup')}
            className="inline-flex items-center justify-center h-8 px-4 rounded-full text-[12px] font-bold text-[#0b0f17] bg-[#ff6b1a] hover:bg-[#ff7f38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign up
          </button>
        </div>

        {/* Mobile menu trigger */}
        <div className="sm:hidden flex items-center gap-2 shrink-0">
          <span
            className={`w-2 h-2 rounded-full ${getStatusDotClass(wsStatus)}`}
            title={getStatusLabel(wsStatus)}
            aria-label={getStatusLabel(wsStatus)}
          />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close account menu' : 'Open account menu'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#223047] bg-[#121b2b] text-slate-200 hover:bg-[#182438] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile utility actions dropdown */}
      {mobileMenuOpen && (
        <div className="sm:hidden px-4 py-3 border-b border-[#1c2638] bg-[#0c1320] flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenAuthModal('connect');
              setMobileMenuOpen(false);
            }}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[12px] font-semibold border bg-[#0e1f33] border-[#1f4466] text-[#38bdf8] whitespace-nowrap cursor-pointer"
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotClass(wsStatus)}`}
            />
            {account && formattedBalance !== null ? (
              <span className="font-mono tabular-nums text-slate-100">
                {formattedBalance} {account.currency} · {account.isVirtual ? 'DEMO' : 'REAL'}
              </span>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Connect Deriv</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenAuthModal('login');
              setMobileMenuOpen(false);
            }}
            className="inline-flex items-center justify-center h-9 px-4 rounded-full text-[12px] font-semibold text-slate-100 bg-[#121b2b] border border-[#2a3850] whitespace-nowrap cursor-pointer"
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenAuthModal('signup');
              setMobileMenuOpen(false);
            }}
            className="inline-flex items-center justify-center h-9 px-4 rounded-full text-[12px] font-bold text-[#0b0f17] bg-[#ff6b1a] whitespace-nowrap cursor-pointer"
          >
            Sign up
          </button>
        </div>
      )}

      {/* Row 2: Exact 13-item Navigation Bar */}
      <nav
        aria-label="Primary modules"
        className="h-[44px] px-3 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6b1a] ${
                isActive
                  ? 'bg-[#1b273b] text-slate-50 shadow-[0_0_0_1px_#2d3f5c_inset]'
                  : 'text-[#9aa9bf] hover:text-slate-100 hover:bg-[#141e30]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
