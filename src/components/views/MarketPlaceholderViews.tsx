import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Copy,
  Gauge,
  Link2,
  Shield,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DERIV_SYMBOLS, getSymbolLabel, TUTORIAL_ITEMS } from '../../data/botSlots';
import { derivApi } from '../../services/derivApi';
import {
  BotSlot,
  DerivAccount,
  DerivBuyResult,
  DerivConnectionStatus,
  DerivDigitContractType,
  DerivProposalResult,
  DerivTick,
  NavTabId,
  SessionStats,
  TickDirection,
  TutorialItem,
} from '../../types/trading';

function ViewHeader({
  title,
  subtitle,
  badge,
}: {
  title: string;
  subtitle: string;
  badge?: string;
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#192336]">
      <div className="space-y-1.5 max-w-[64ch]">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] text-slate-50 leading-tight">
          {title}
        </h1>
        <p className="text-[13.5px] sm:text-[14px] text-[#90a1b8] leading-relaxed">
          {subtitle}
        </p>
      </div>
      {badge && (
        <div className="inline-flex items-center h-8 px-3.5 rounded-full bg-[#111928] border border-[#202d44] text-[11px] font-mono font-medium tracking-[0.06em] text-[#9aaac0] whitespace-nowrap shrink-0">
          {badge}
        </div>
      )}
    </div>
  );
}

function DirectionChip({ direction }: { direction: TickDirection }) {
  if (direction === 'up') {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-mono font-semibold text-[#34d399]">
        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        UP
      </span>
    );
  }
  if (direction === 'down') {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-mono font-semibold text-rose-400">
        <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
        DOWN
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 text-[11px] font-mono font-semibold text-slate-400">
      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      FLAT
    </span>
  );
}

function SymbolSelect({
  value,
  onChange,
  ariaLabel = 'Select market symbol',
}: {
  value: string;
  onChange: (next: string) => void;
  ariaLabel?: string;
}) {
  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 px-3 rounded-lg bg-[#111a2a] border border-[#24344d] text-[12.5px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
    >
      <optgroup label="Standard Volatility Indices">
        {DERIV_SYMBOLS.filter((s) => s.code.startsWith('R_')).map((sym) => (
          <option key={sym.code} value={sym.code}>
            {sym.code} — {sym.label}
          </option>
        ))}
      </optgroup>
      <optgroup label="Volatility (1s) Indices">
        {DERIV_SYMBOLS.filter((s) => s.code.startsWith('1HZ')).map((sym) => (
          <option key={sym.code} value={sym.code}>
            {sym.code} — {sym.label}
          </option>
        ))}
      </optgroup>
    </select>
  );
}

/* ---------- Dashboard ---------- */
export function DashboardView({
  activeBot,
  stats,
  onNavigate,
  onOpenConnect,
  wsStatus,
  account,
  latestTick,
  activeSymbol,
}: {
  activeBot: BotSlot | null;
  stats: SessionStats;
  onNavigate: (tab: NavTabId) => void;
  onOpenConnect: () => void;
  wsStatus: DerivConnectionStatus;
  account: DerivAccount | null;
  latestTick: DerivTick | null;
  activeSymbol: string;
}) {
  const statusBadge =
    account !== null
      ? `${account.isVirtual ? 'DEMO' : 'REAL'} · ${account.loginId}`
      : wsStatus === 'connected'
        ? 'LIVE FEED CONNECTED'
        : wsStatus === 'connecting'
          ? 'CONNECTING FEED...'
          : 'API DISCONNECTED';

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <ViewHeader
        title="Dashboard"
        subtitle="Account workspace overview for trade with ASAPH. Monitor the live Deriv tick feed and authorize a Demo or Real account to view live balances."
        badge={statusBadge}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-7">
        <div className="rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5">
          <span className="text-[12px] text-[#8fa1b8]">Account Balance</span>
          <p className="mt-2 font-mono text-[24px] font-bold text-slate-100 tabular-nums">
            {account
              ? `${account.balance.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })} ${account.currency}`
              : '0.00'}
          </p>
          <span className="text-[11.5px] text-slate-500">
            {account ? `${account.isVirtual ? 'Demo' : 'Real'} account` : 'Not authorized'}
          </span>
        </div>

        <div className="rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5">
          <span className="text-[12px] text-[#8fa1b8]">Active Bot Slot</span>
          <p className="mt-2 text-[18px] font-bold text-slate-100 truncate">
            {activeBot ? activeBot.title : 'None loaded'}
          </p>
          <span className="text-[11.5px] font-mono text-[#5db8f5]">
            {activeBot ? activeBot.code : 'Select in Free Bots'}
          </span>
        </div>

        <div className="rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5">
          <span className="text-[12px] text-[#8fa1b8]">Live {activeSymbol} Tick</span>
          <p className="mt-2 font-mono text-[24px] font-bold text-slate-100 tabular-nums">
            {latestTick ? latestTick.formattedPrice : '--'}
          </p>
          <span className="text-[11.5px] text-slate-500 font-mono tabular-nums">
            {latestTick ? `Last digit: ${latestTick.lastDigit}` : statusBadge}
          </span>
        </div>

        <div className="rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5">
          <span className="text-[12px] text-[#8fa1b8]">Session Profit / Loss</span>
          <p
            className={`mt-2 font-mono text-[24px] font-bold tabular-nums ${
              stats.totalProfitLoss > 0
                ? 'text-[#34d399]'
                : stats.totalProfitLoss < 0
                  ? 'text-rose-400'
                  : 'text-slate-100'
            }`}
          >
            {stats.totalProfitLoss > 0 ? '+' : ''}
            {stats.totalProfitLoss.toFixed(2)}
          </p>
          <span className="text-[11.5px] text-slate-500 font-mono tabular-nums">
            {stats.contractsWon} won · {stats.contractsLost} lost · Stake{' '}
            {stats.totalStake.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-5">
        <div className="lg:col-span-7 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-6">
          <h2 className="text-[16px] font-bold text-slate-100">Quick Actions</h2>
          <p className="text-[12.5px] text-[#8fa1b8] mt-1">
            Jump directly to your custom bot slots, strategy editor, or local tools.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
            <button
              type="button"
              onClick={() => onNavigate('free-bots')}
              className="rounded-xl bg-[#0b1220] border border-[#1f2c42] hover:border-[#ff6b1a]/70 p-4 text-left transition-colors cursor-pointer"
            >
              <span className="text-[13.5px] font-semibold text-slate-100 flex items-center justify-between">
                Free Bots
                <ArrowUpRight className="w-3.5 h-3.5 text-[#ff7f38]" />
              </span>
              <span className="block text-[12px] text-slate-400 mt-1">
                Load custom slots
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('bot-builder')}
              className="rounded-xl bg-[#0b1220] border border-[#1f2c42] hover:border-[#ff6b1a]/70 p-4 text-left transition-colors cursor-pointer"
            >
              <span className="text-[13.5px] font-semibold text-slate-100 flex items-center justify-between">
                Bot Builder
                <ArrowUpRight className="w-3.5 h-3.5 text-[#ff7f38]" />
              </span>
              <span className="block text-[12px] text-slate-400 mt-1">
                Edit slot parameters
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('manual-trader')}
              className="rounded-xl bg-[#0b1220] border border-[#1f2c42] hover:border-[#ff6b1a]/70 p-4 text-left transition-colors cursor-pointer"
            >
              <span className="text-[13.5px] font-semibold text-slate-100 flex items-center justify-between">
                Manual Trader
                <ArrowUpRight className="w-3.5 h-3.5 text-[#ff7f38]" />
              </span>
              <span className="block text-[12px] text-slate-400 mt-1">
                Live Demo execution
              </span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#38bdf8]">
              <Link2 className="w-4 h-4" />
              <span className="text-[12px] font-semibold tracking-wide">
                DERIV CONNECTION
              </span>
            </div>
            <h2 className="text-[16px] font-bold text-slate-100 mt-2">
              {account
                ? `Connected to ${account.loginId}`
                : wsStatus === 'connected'
                  ? 'Public tick feed active'
                  : 'Waiting for WebSocket connection'}
            </h2>
            <p className="text-[12.5px] text-[#8fa1b8] mt-1.5 leading-relaxed">
              {account
                ? `Authorized ${account.isVirtual ? 'Demo' : 'Real'} balance updates are streaming live from Deriv.`
                : 'Paste a Demo API token or sign in via Deriv OAuth to authorize your account balance.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenConnect}
            className="mt-5 h-9 px-4 rounded-lg bg-[#0e1f33] border border-[#1f4466] text-[#38bdf8] hover:bg-[#132b45] text-[12.5px] font-semibold self-start cursor-pointer"
          >
            {account ? 'Manage connection' : 'Connect Deriv'}
          </button>
        </div>
      </div>
    </section>
  );
}

/* ---------- OU Signals (Live) ---------- */
export function OUSignalsView({
  symbol,
  onSelectSymbol,
  currentTick,
  direction,
  history,
}: {
  symbol: string;
  onSelectSymbol: (sym: string) => void;
  currentTick: DerivTick | null;
  direction: TickDirection;
  history: DerivTick[];
}) {
  const [barrier, setBarrier] = useState(4);
  const [windowSize, setWindowSize] = useState(50);
  const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  const recent = useMemo(() => history.slice(-windowSize), [history, windowSize]);

  const stats = useMemo(() => {
    const total = recent.length;
    const counts = new Array<number>(10).fill(0);
    let overCount = 0;
    let equalCount = 0;
    let underOrEqualCount = 0;

    for (const tick of recent) {
      counts[tick.lastDigit] += 1;
      if (tick.lastDigit > barrier) {
        overCount += 1;
      } else {
        underOrEqualCount += 1;
        if (tick.lastDigit === barrier) equalCount += 1;
      }
    }

    const overPct = total > 0 ? (overCount / total) * 100 : 0;
    const underOrEqualPct = total > 0 ? (underOrEqualCount / total) * 100 : 0;
    const equalPct = total > 0 ? (equalCount / total) * 100 : 0;
    const perDigitPct = counts.map((c) => (total > 0 ? (c / total) * 100 : 0));

    let signalLabel = 'Collecting live ticks...';
    let signalTone: 'neutral' | 'over' | 'under' = 'neutral';
    if (total >= 8) {
      if (overPct >= 60) {
        signalLabel = `OVER > ${barrier} bias (${overPct.toFixed(1)}%)`;
        signalTone = 'over';
      } else if (underOrEqualPct >= 60) {
        signalLabel = `UNDER ≤ ${barrier} bias (${underOrEqualPct.toFixed(1)}%)`;
        signalTone = 'under';
      } else {
        signalLabel = 'Balanced / Neutral';
      }
    }

    return {
      total,
      overPct,
      underOrEqualPct,
      equalPct,
      perDigitPct,
      counts,
      signalLabel,
      signalTone,
    };
  }, [recent, barrier]);

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <ViewHeader
        title="OU Signals"
        subtitle="Live Over/Under digit signal monitor powered by the rolling Deriv WebSocket tick history."
        badge={`${symbol} · ${stats.total}/${windowSize} TICKS`}
      />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <SymbolSelect value={symbol} onChange={onSelectSymbol} />

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0c1321] border border-[#1e2a40]">
          {[20, 50, 100].map((win) => (
            <button
              key={win}
              type="button"
              onClick={() => setWindowSize(win)}
              className={`px-2.5 py-1 rounded font-mono text-[11.5px] font-medium cursor-pointer ${
                windowSize === win
                  ? 'bg-[#1b273b] text-slate-50'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {win}t
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0c1321] border border-[#1e2a40] overflow-x-auto no-scrollbar">
          {digits.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => setBarrier(digit)}
              className={`w-8 h-7 rounded font-mono text-[12px] font-semibold transition-colors cursor-pointer ${
                barrier === digit
                  ? 'bg-[#ff6b1a] text-[#0b0f17]'
                  : 'text-slate-300 hover:bg-[#172236]'
              }`}
            >
              {digit}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-3 rounded-lg bg-[#111a2a] border border-[#1f2c42] px-3.5 py-1.5 font-mono text-[12.5px] tabular-nums">
          <span className="text-slate-400">Live</span>
          <span className="text-slate-50 font-bold">
            {currentTick ? currentTick.formattedPrice : '--'}
          </span>
          <DirectionChip direction={direction} />
          {currentTick && (
            <span className="px-2 py-0.5 rounded bg-[#18263b] border border-[#2a3f5e] text-[#38bdf8] font-bold">
              D:{currentTick.lastDigit}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-6">
        <div className="rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-[#8fa1b8]">Under ≤ {barrier}</span>
            <span className="text-[11px] font-mono text-slate-500">
              = {barrier}: {stats.equalPct.toFixed(1)}%
            </span>
          </div>
          <p className="mt-2 font-mono text-[26px] font-bold text-[#38bdf8] tabular-nums">
            {stats.total > 0 ? `${stats.underOrEqualPct.toFixed(1)}%` : '-- %'}
          </p>
          <div className="h-2 rounded-full bg-[#0b1220] border border-[#1f2c42] mt-4 overflow-hidden">
            <div
              className="h-full bg-[#38bdf8] transition-[width] duration-200"
              style={{ width: `${stats.underOrEqualPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5">
          <span className="text-[12px] text-[#8fa1b8]">Current Signal State</span>
          <p
            className={`mt-2 text-[19px] font-bold ${
              stats.signalTone === 'over'
                ? 'text-[#ff7f38]'
                : stats.signalTone === 'under'
                  ? 'text-[#38bdf8]'
                  : 'text-slate-100'
            }`}
          >
            {stats.signalLabel}
          </p>
          <span className="text-[11.5px] text-slate-400 font-mono tabular-nums mt-2 block">
            Based on last {stats.total} ticks on {symbol}
          </span>
        </div>

        <div className="rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5">
          <span className="text-[12px] text-[#8fa1b8]">Over &gt; {barrier}</span>
          <p className="mt-2 font-mono text-[26px] font-bold text-[#ff7f38] tabular-nums">
            {stats.total > 0 ? `${stats.overPct.toFixed(1)}%` : '-- %'}
          </p>
          <div className="h-2 rounded-full bg-[#0b1220] border border-[#1f2c42] mt-4 overflow-hidden">
            <div
              className="h-full bg-[#ff6b1a] transition-[width] duration-200"
              style={{ width: `${stats.overPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Live digit strip */}
      <div className="mt-5 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-[14px] font-semibold text-slate-100">
            Last 20 Digits Stream
          </h2>
          <span className="text-[11.5px] text-slate-400 font-mono">
            Orange: &gt;{barrier} · Sky: ≤{barrier}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {recent.slice(-20).length === 0 ? (
            <span className="text-[12.5px] text-slate-500">Waiting for live ticks...</span>
          ) : (
            recent.slice(-20).map((tick, idx, arr) => {
              const isLatest = idx === arr.length - 1;
              const isOver = tick.lastDigit > barrier;
              return (
                <span
                  key={`${tick.timestamp}-${idx}`}
                  className={`w-8 h-8 rounded-lg font-mono text-[13px] font-bold flex items-center justify-center border tabular-nums ${
                    isOver
                      ? 'bg-[#2a1911] border-[#ff6b1a]/60 text-[#ff8b4d]'
                      : 'bg-[#10253a] border-[#255580] text-[#5db8f5]'
                  } ${isLatest ? 'ring-2 ring-slate-100' : ''}`}
                >
                  {tick.lastDigit}
                </span>
              );
            })
          )}
        </div>
      </div>

      <div className="mt-5 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-6">
        <h2 className="text-[15px] font-semibold text-slate-100">
          Digit Threshold Grid · {getSymbolLabel(symbol)}
        </h2>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5 mt-4">
          {digits.map((digit) => {
            const relation =
              digit < barrier ? 'UNDER' : digit === barrier ? 'BARRIER' : 'OVER';
            const isCurrent = currentTick?.lastDigit === digit;
            return (
              <div
                key={digit}
                className={`rounded-xl border p-3 text-center transition-colors ${
                  isCurrent
                    ? 'bg-[#1a2b44] border-slate-100'
                    : relation === 'BARRIER'
                      ? 'bg-[#261710] border-[#ff6b1a]/70'
                      : 'bg-[#0b1220] border-[#1f2c42]'
                }`}
              >
                <span className="font-mono text-[16px] font-bold text-slate-100 tabular-nums">
                  {digit}
                </span>
                <span className="block text-[10px] font-mono text-slate-400 mt-1">
                  {relation}
                </span>
                <span className="block font-mono text-[11px] text-[#5db8f5] mt-1 tabular-nums">
                  {stats.total > 0 ? `${stats.perDigitPct[digit].toFixed(1)}%` : '--%'}
                </span>
                <span className="block font-mono text-[10px] text-slate-500 tabular-nums">
                  ({stats.counts[digit]})
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- DCircles (Live) ---------- */
export function DCirclesView({
  symbol,
  onSelectSymbol,
  currentTick,
  history,
  wsStatus,
  direction = 'flat',
  canShowRunnerDock = false,
  runnerDockVisible = false,
  onShowRunnerDock,
}: {
  symbol: string;
  onSelectSymbol: (sym: string) => void;
  currentTick: DerivTick | null;
  history: DerivTick[];
  wsStatus?: DerivConnectionStatus;
  direction?: TickDirection;
  canShowRunnerDock?: boolean;
  runnerDockVisible?: boolean;
  onShowRunnerDock?: () => void;
}) {
  const [windowSize, setWindowSize] = useState(100);
  const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const circumference = 2 * Math.PI * 26;

  const {
    counts,
    percentages,
    total,
    evenPct,
    oddPct,
    over4Pct,
    under5Pct,
    mostDigit,
    secondMostDigit,
    secondLeastDigit,
    leastDigit,
  } = useMemo(() => {
    const sample = history.slice(-windowSize);
    const countArr = new Array<number>(10).fill(0);
    let even = 0;
    let over4 = 0;

    for (const tick of sample) {
      countArr[tick.lastDigit] += 1;
      if (tick.lastDigit % 2 === 0) even += 1;
      if (tick.lastDigit > 4) over4 += 1;
    }

    const len = sample.length;
    const pctArr = countArr.map((c) => (len > 0 ? (c / len) * 100 : 0));

    let most: number | null = null;
    let secondMost: number | null = null;
    let secondLeast: number | null = null;
    let least: number | null = null;

    if (len > 0) {
      // Deterministic tie-breaking: higher count first, then lower digit index
      const ranked = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort((a, b) => {
        const diff = countArr[b] - countArr[a];
        return diff !== 0 ? diff : a - b;
      });
      most = ranked[0];
      secondMost = ranked[1];
      secondLeast = ranked[8];
      least = ranked[9];
    }

    return {
      counts: countArr,
      percentages: pctArr,
      total: len,
      evenPct: len > 0 ? (even / len) * 100 : 0,
      oddPct: len > 0 ? ((len - even) / len) * 100 : 0,
      over4Pct: len > 0 ? (over4 / len) * 100 : 0,
      under5Pct: len > 0 ? ((len - over4) / len) * 100 : 0,
      mostDigit: most,
      secondMostDigit: secondMost,
      secondLeastDigit: secondLeast,
      leastDigit: least,
    };
  }, [history, windowSize]);

  const getRank = (
    digit: number
  ): 'most' | 'second-most' | 'second-least' | 'least' | 'normal' => {
    if (total === 0) return 'normal';
    if (digit === mostDigit) return 'most';
    if (digit === secondMostDigit) return 'second-most';
    if (digit === secondLeastDigit) return 'second-least';
    if (digit === leastDigit) return 'least';
    return 'normal';
  };

  const recentTwenty = history.slice(-20);
  const feedBadge =
    wsStatus === 'connected'
      ? { label: 'LIVE', dot: 'bg-[#12c471]', text: 'text-[#12c471]', border: 'border-[#12c471]/40 bg-[#0d241c]' }
      : wsStatus === 'connecting'
        ? { label: 'CONNECTING', dot: 'bg-amber-400 animate-pulse', text: 'text-amber-300', border: 'border-amber-400/40 bg-amber-950/30' }
        : wsStatus === 'error'
          ? { label: 'DISCONNECTED', dot: 'bg-rose-400', text: 'text-rose-300', border: 'border-rose-400/40 bg-rose-950/30' }
          : { label: 'OFFLINE', dot: 'bg-slate-400', text: 'text-slate-300', border: 'border-slate-500/40 bg-slate-900/40' };

  const formattedTickTime = currentTick
    ? new Date(currentTick.timestamp * 1000).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <section className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 pt-7 pb-10">
      <ViewHeader
        title="DCircles"
        subtitle="Live last-digit frequency rings (0–9) calculated strictly from live Deriv WebSocket ticks — no simulated data."
        badge={`${symbol} · ${total}/${windowSize} TICKS`}
      />

      <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3">
        <SymbolSelect value={symbol} onChange={onSelectSymbol} />

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0c1321] border border-[#1e2a40] w-fit">
          {[25, 50, 100].map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setWindowSize(size)}
              className={`px-2.5 sm:px-3.5 py-1.5 rounded-md font-mono text-[11.5px] sm:text-[12px] font-medium cursor-pointer transition-colors ${
                windowSize === size
                  ? 'bg-[#1b273b] text-slate-50'
                  : 'text-[#8ea0b8] hover:text-slate-100'
              }`}
            >
              {size} ticks
            </button>
          ))}
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono text-[11px] font-semibold tracking-wide ${feedBadge.border} ${feedBadge.text}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${feedBadge.dot}`} />
          {feedBadge.label}
        </span>

        {canShowRunnerDock && !runnerDockVisible && onShowRunnerDock && (
          <button
            type="button"
            onClick={onShowRunnerDock}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#0d241c] border border-[#12c471]/50 text-[#34d399] hover:bg-[#123328] text-[12px] font-semibold cursor-pointer"
          >
            <span>Show Run dock</span>
          </button>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-2 text-[12px] font-mono tabular-nums">
          <span className="text-slate-400">Latest:</span>
          <span
            className={`inline-flex items-center gap-1 font-bold ${
              direction === 'up'
                ? 'text-[#12c471]'
                : direction === 'down'
                  ? 'text-rose-400'
                  : 'text-slate-100'
            }`}
          >
            {direction === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
            {direction === 'down' && <ArrowDownRight className="w-3.5 h-3.5" />}
            {currentTick ? currentTick.formattedPrice : '--'}
          </span>
          {currentTick && (
            <span className="px-2 py-0.5 rounded bg-[#ff6b1a] text-[#0b0f17] font-bold">
              D:{currentTick.lastDigit}
            </span>
          )}
          {formattedTickTime && (
            <span className="text-[11px] text-slate-500">{formattedTickTime}</span>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-3 sm:p-6">
        {(wsStatus === 'error' || wsStatus === 'disconnected' || total === 0) && (
          <div className="mb-4 rounded-lg bg-[#0b1220] border border-[#1f2c42] px-3.5 py-2.5 text-[12.5px] text-slate-300 flex flex-wrap items-center justify-between gap-2">
            <span>
              {wsStatus === 'error'
                ? `Disconnected from Deriv WebSocket. No simulated data is displayed for ${symbol}.`
                : wsStatus === 'disconnected'
                  ? `Live tick feed is offline for ${symbol}. Reconnect to view real digit frequencies.`
                  : `Waiting for live Deriv WebSocket ticks for ${getSymbolLabel(symbol)}...`}
            </span>
            <span className="font-mono text-[11px] text-slate-500">Live data only</span>
          </div>
        )}

        {/* Fixed 5x2 grid: Row 1 (0-4), Row 2 (5-9) across mobile and desktop */}
        <div className="grid grid-cols-5 gap-1.5 sm:gap-3.5 md:gap-5">
          {digits.map((digit) => {
            const pct = percentages[digit];
            const isLatest = currentTick?.lastDigit === digit;
            const rank = getRank(digit);

            const strokeColor =
              rank === 'most'
                ? '#12c471'
                : rank === 'second-most'
                  ? '#3b82f6'
                  : rank === 'second-least'
                    ? '#facc15'
                    : rank === 'least'
                      ? '#f43f5e'
                      : '#475569';

            const bgFill =
              rank === 'most'
                ? '#0b1e16'
                : rank === 'second-most'
                  ? '#0c1a30'
                  : rank === 'second-least'
                    ? '#211c09'
                    : rank === 'least'
                      ? '#241016'
                      : '#0b1220';

            const digitTextClass =
              rank === 'most'
                ? 'text-[#34d399]'
                : rank === 'second-most'
                  ? 'text-[#60a5fa]'
                  : rank === 'second-least'
                    ? 'text-[#fde047]'
                    : rank === 'least'
                      ? 'text-[#fb7185]'
                      : 'text-slate-100';

            const rankLabel =
              rank === 'most'
                ? '1st'
                : rank === 'second-most'
                  ? '2nd'
                  : rank === 'second-least'
                    ? '9th'
                    : rank === 'least'
                      ? '10th'
                      : null;

            const rankBadgeClass =
              rank === 'most'
                ? 'text-[#34d399]'
                : rank === 'second-most'
                  ? 'text-[#60a5fa]'
                  : rank === 'second-least'
                    ? 'text-[#fde047]'
                    : rank === 'least'
                      ? 'text-[#fb7185]'
                      : '';

            // Scale ring visually so 25% fills the full circle nicely
            const visualRatio = Math.min(1, pct / 25);
            const dashOffset = circumference * (1 - visualRatio);

            return (
              <div key={digit} className="flex flex-col items-center gap-1 sm:gap-2 min-w-0">
                <div
                  className={`relative w-12 h-12 sm:w-16 sm:h-16 md:w-[74px] md:h-[74px] rounded-full transition-shadow ${
                    isLatest ? 'ring-2 ring-[#ff6b1a] ring-offset-2 ring-offset-[#111a2a]' : ''
                  }`}
                >
                  <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
                    <circle
                      cx="32"
                      cy="32"
                      r="26"
                      fill={bgFill}
                      stroke="#1f2c42"
                      strokeWidth="4"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r="26"
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth="5"
                      strokeDasharray={circumference}
                      strokeDashoffset={total > 0 ? dashOffset : circumference}
                      strokeLinecap="round"
                      className="transition-[stroke-dashoffset] duration-200"
                    />
                  </svg>
                  <span
                    className={`absolute inset-0 flex items-center justify-center font-mono text-[13px] sm:text-[16px] md:text-[18px] font-bold tabular-nums ${digitTextClass}`}
                  >
                    {digit}
                  </span>
                  {isLatest && (
                    <span
                      title="Latest tick digit"
                      className="absolute -bottom-0.5 -right-0.5 w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-[#ff6b1a] border-2 border-[#111a2a]"
                    />
                  )}
                </div>

                <div className="text-center leading-tight">
                  <span className="block font-mono text-[10px] sm:text-[12px] font-semibold text-slate-200 tabular-nums">
                    {total > 0 ? `${pct.toFixed(1)}%` : '--.-%'}
                  </span>
                  <span className="block font-mono text-[9px] sm:text-[10px] text-slate-500 tabular-nums">
                    {counts[digit]} hit{counts[digit] === 1 ? '' : 's'}
                    {rankLabel ? (
                      <span className={`hidden sm:inline ml-1 font-semibold ${rankBadgeClass}`}>
                        · {rankLabel}
                      </span>
                    ) : null}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Highlight Legend */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-mono text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#12c471]" />
            Most
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#3b82f6]" />
            2nd Most
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#facc15]" />
            2nd Least
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#f43f5e]" />
            Least
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-[#ff6b1a] bg-transparent" />
            Latest Tick
          </span>
        </div>

        <div className="mt-6 pt-5 border-t border-[#1c283d]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-[13.5px] font-semibold text-slate-100">
              Last 20 Digits Stream
            </h2>
            <span className="text-[11px] font-mono text-slate-400">
              Live Deriv ticks only
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recentTwenty.length === 0 ? (
              <span className="text-[12.5px] text-slate-500">
                {wsStatus === 'error' || wsStatus === 'disconnected'
                  ? `Waiting for Deriv WebSocket connection for ${getSymbolLabel(symbol)}...`
                  : `Connecting to live Deriv ticks for ${getSymbolLabel(symbol)}...`}
              </span>
            ) : (
              recentTwenty.map((tick, idx, arr) => {
                const isLatest = idx === arr.length - 1;
                const rank = getRank(tick.lastDigit);
                const rankStyle =
                  rank === 'most'
                    ? 'bg-[#0d241c] border-[#12c471]/70 text-[#34d399]'
                    : rank === 'second-most'
                      ? 'bg-[#0c1d38] border-[#3b82f6]/70 text-[#60a5fa]'
                      : rank === 'second-least'
                        ? 'bg-[#262009] border-[#facc15]/70 text-[#fde047]'
                        : rank === 'least'
                          ? 'bg-rose-950/40 border-rose-500/70 text-rose-300'
                          : 'bg-[#0b1220] border-[#1f2c42] text-slate-200';
                return (
                  <span
                    key={`${tick.timestamp}-${idx}`}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg font-mono text-[12px] sm:text-[13px] font-bold flex items-center justify-center border tabular-nums ${rankStyle} ${
                      isLatest ? 'ring-2 ring-[#ff6b1a]' : ''
                    }`}
                  >
                    {tick.lastDigit}
                  </span>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[#1c283d] grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-[13px]">
          <div className="rounded-lg bg-[#0b1220] border border-[#1f2c42] px-4 py-3 flex items-center justify-between">
            <span className="text-slate-400">Even / Odd Split</span>
            <span className="font-mono text-slate-200 tabular-nums">
              {total > 0 ? `${evenPct.toFixed(1)}% / ${oddPct.toFixed(1)}%` : '-- / --'}
            </span>
          </div>
          <div className="rounded-lg bg-[#0b1220] border border-[#1f2c42] px-4 py-3 flex items-center justify-between">
            <span className="text-slate-400">Over 4 / Under 5</span>
            <span className="font-mono text-slate-200 tabular-nums">
              {total > 0 ? `${over4Pct.toFixed(1)}% / ${under5Pct.toFixed(1)}%` : '-- / --'}
            </span>
          </div>
          <div className="rounded-lg bg-[#0b1220] border border-[#1f2c42] px-4 py-3 flex items-center justify-between">
            <span className="text-slate-400">Sample Size</span>
            <span className="font-mono text-slate-200 tabular-nums">
              {total} / {windowSize}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Speed Lab ---------- */
export function SpeedLabView() {
  const [batchSize, setBatchSize] = useState(5);
  const [intervalMs, setIntervalMs] = useState(500);

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <ViewHeader
        title="Speed Lab"
        subtitle="Execution pacing and bulk batch sandbox placeholder. Tune cycle settings here for future automated stress testing."
        badge="SANDBOX LAYOUT"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-6">
        <div className="lg:col-span-4 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#ff7f38]">
            <Gauge className="w-4 h-4" />
            <h2 className="text-[15px] font-semibold text-slate-100">Cycle Parameters</h2>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] text-slate-300">Batch count ({batchSize})</label>
            <input
              type="range"
              min={1}
              max={20}
              value={batchSize}
              onChange={(e) => setBatchSize(Number(e.target.value))}
              className="w-full accent-[#ff6b1a] cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] text-slate-300">
              Cooldown interval (ms)
            </label>
            <input
              type="number"
              min={100}
              step={50}
              value={intervalMs}
              onChange={(e) => setIntervalMs(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100"
            />
          </div>
        </div>

        <div className="lg:col-span-8 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-6 flex flex-col justify-center items-center text-center min-h-[220px]">
          <p className="text-[15px] font-semibold text-slate-200">
            No benchmark runs recorded
          </p>
          <p className="text-[12.5px] text-slate-400 mt-1.5 max-w-md">
            Configured for {batchSize} parallel slots spaced {intervalMs} ms apart. Live
            automated stress testing will plug into this runner slot.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Pro Hedge ---------- */
export function ProHedgeView() {
  const [ratio, setRatio] = useState(50);

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <ViewHeader
        title="Pro Hedge"
        subtitle="Paired contract hedging layout for balancing primary and offset legs before enabling live order routing."
        badge="OFFLINE PREVIEW"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
        <div className="rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-slate-100">Leg A · Primary</h2>
            <span className="font-mono text-[12px] text-[#38bdf8] tabular-nums">
              {ratio}% weight
            </span>
          </div>
          <p className="text-[12.5px] text-slate-400">
            Placeholder configuration for primary directional or digit contract exposure.
          </p>
          <div className="pt-2 border-t border-[#1c283d] flex justify-between text-[12.5px]">
            <span className="text-slate-400">Planned Stake</span>
            <span className="font-mono text-slate-100 tabular-nums">0.00</span>
          </div>
        </div>

        <div className="rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-slate-100">Leg B · Hedge</h2>
            <span className="font-mono text-[12px] text-[#ff7f38] tabular-nums">
              {100 - ratio}% weight
            </span>
          </div>
          <p className="text-[12.5px] text-slate-400">
            Placeholder configuration for offsetting contract allocation.
          </p>
          <div className="pt-2 border-t border-[#1c283d] flex justify-between text-[12.5px]">
            <span className="text-slate-400">Planned Stake</span>
            <span className="font-mono text-slate-100 tabular-nums">0.00</span>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5">
        <div className="flex items-center justify-between text-[12.5px] mb-2">
          <span className="font-medium text-slate-300">Allocation Split</span>
          <span className="font-mono text-slate-400 tabular-nums">
            {ratio} / {100 - ratio}
          </span>
        </div>
        <input
          type="range"
          min={10}
          max={90}
          value={ratio}
          onChange={(e) => setRatio(Number(e.target.value))}
          className="w-full accent-[#ff6b1a] cursor-pointer"
        />
      </div>
    </section>
  );
}

/* ---------- Charts (Live Tick Line Chart) ---------- */
export function ChartsView({
  symbol,
  onSelectSymbol,
  currentTick,
  direction,
  history,
  wsStatus,
}: {
  symbol: string;
  onSelectSymbol: (sym: string) => void;
  currentTick: DerivTick | null;
  direction: TickDirection;
  history: DerivTick[];
  wsStatus?: DerivConnectionStatus;
}) {
  const [windowSize, setWindowSize] = useState(50);
  const [showDots, setShowDots] = useState(true);

  const sample = useMemo(() => history.slice(-windowSize), [history, windowSize]);

  const chartData = useMemo(() => {
    const width = 920;
    const height = 300;
    const padX = 16;
    const padY = 24;
    if (sample.length === 0) {
      return null;
    }

    const prices = sample.map((t) => t.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const range = maxPrice - minPrice || Math.max(0.01, maxPrice * 0.0005);
    const pip = sample[sample.length - 1].pipSize;
    const delta = sample[sample.length - 1].price - sample[0].price;

    const coords = sample.map((tick, idx) => {
      const x =
        sample.length === 1
          ? width / 2
          : padX + (idx / (sample.length - 1)) * (width - padX * 2);
      const norm = (tick.price - minPrice) / range;
      const y = height - padY - norm * (height - padY * 2);
      return { x, y, tick };
    });

    const linePath = coords
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} L ${coords[0].x.toFixed(1)} ${height - padY} Z`;

    return {
      width,
      height,
      padY,
      minPrice,
      maxPrice,
      pip,
      delta,
      coords,
      linePath,
      areaPath,
    };
  }, [sample]);

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <ViewHeader
        title="Charts"
        subtitle="Live updating tick price chart plotted directly from the Deriv WebSocket rolling history."
        badge={`${symbol} · ${sample.length} TICKS`}
      />

      <div className="mt-6 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1c283d] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <SymbolSelect value={symbol} onChange={onSelectSymbol} />

            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#0b1220] border border-[#1f2c42]">
              {[25, 50, 100].map((win) => (
                <button
                  key={win}
                  type="button"
                  onClick={() => setWindowSize(win)}
                  className={`px-2.5 py-1 rounded text-[11.5px] font-mono cursor-pointer ${
                    windowSize === win
                      ? 'bg-[#1b273b] text-slate-50'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {win}t
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowDots((prev) => !prev)}
              className={`px-2.5 py-1 rounded-md text-[11.5px] border cursor-pointer transition-colors ${
                showDots
                  ? 'bg-[#15283d] border-[#25496b] text-[#5db8f5]'
                  : 'bg-[#0b1220] border-[#1f2c42] text-slate-400 hover:text-slate-100'
              }`}
            >
              Tick markers
            </button>
          </div>

          <div className="flex items-center gap-3 font-mono text-[12.5px] tabular-nums">
            <span className="text-slate-100 font-bold">
              {currentTick ? currentTick.formattedPrice : '--'}
            </span>
            <DirectionChip direction={direction} />
            {currentTick && (
              <span className="px-1.5 py-0.5 rounded bg-[#18263b] text-[#38bdf8] text-[11px] font-bold">
                D:{currentTick.lastDigit}
              </span>
            )}
          </div>
        </div>

        <div className="bg-[#0a101d] p-4 sm:p-5">
          {!chartData ? (
            <div className="h-[300px] flex flex-col items-center justify-center gap-1.5 text-center px-4">
              <p className="text-[13.5px] font-medium text-slate-300">
                {wsStatus === 'error'
                  ? `Disconnected from Deriv WebSocket for ${symbol}.`
                  : wsStatus === 'disconnected'
                    ? `Live chart feed is offline for ${symbol}.`
                    : `Waiting for live ${symbol} ticks from Deriv WebSocket...`}
              </p>
              <p className="text-[12px] text-slate-500">
                Only live Deriv tick data is plotted — no simulated prices are used.
              </p>
            </div>
          ) : (
            <div className="relative">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2 tabular-nums">
                <span>High: {chartData.maxPrice.toFixed(chartData.pip)}</span>
                <span
                  className={
                    chartData.delta >= 0 ? 'text-[#34d399]' : 'text-rose-400'
                  }
                >
                  Window Delta: {chartData.delta >= 0 ? '+' : ''}
                  {chartData.delta.toFixed(chartData.pip)}
                </span>
                <span>Low: {chartData.minPrice.toFixed(chartData.pip)}</span>
              </div>

              <svg
                viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                className="w-full h-[280px] sm:h-[330px] overflow-visible"
                role="img"
                aria-label={`Live tick chart for ${symbol}`}
              >
                <defs>
                  <linearGradient id="tickAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {[0.25, 0.5, 0.75].map((pct) => {
                  const y = chartData.height * pct;
                  return (
                    <line
                      key={pct}
                      x1={0}
                      y1={y}
                      x2={chartData.width}
                      y2={y}
                      stroke="#182438"
                      strokeDasharray="4 4"
                    />
                  );
                })}

                <path d={chartData.areaPath} fill="url(#tickAreaGrad)" />
                <path
                  d={chartData.linePath}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {showDots &&
                  chartData.coords.map((pt, i) => {
                    const isLast = i === chartData.coords.length - 1;
                    return (
                      <circle
                        key={`${pt.tick.timestamp}-${i}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={isLast ? 5 : 2.3}
                        fill={isLast ? '#ff6b1a' : '#7dd3fc'}
                        stroke={isLast ? '#0b1220' : 'none'}
                        strokeWidth={isLast ? 2 : 0}
                      />
                    );
                  })}
              </svg>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- Manual Trader (Live Demo Execution) ---------- */
export function ManualTraderView({
  symbol,
  onSelectSymbol,
  currentTick,
  direction,
  account,
  onOpenConnect,
  onTradeExecuted,
}: {
  symbol: string;
  onSelectSymbol: (sym: string) => void;
  currentTick: DerivTick | null;
  direction: TickDirection;
  account: DerivAccount | null;
  onOpenConnect: () => void;
  onTradeExecuted: (result: DerivBuyResult, contractType: DerivDigitContractType, market: string) => void;
}) {
  const [mode, setMode] = useState<'OU' | 'EO'>('OU');
  const [stake, setStake] = useState(1.0);
  const [duration, setDuration] = useState(1);
  const [barrier, setBarrier] = useState(4);

  const [busy, setBusy] = useState(false);
  const [proposal, setProposal] = useState<{
    contractType: DerivDigitContractType;
    data: DerivProposalResult;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<DerivBuyResult | null>(null);

  const isAuthorized = Boolean(account);

  const requestQuote = async (contractType: DerivDigitContractType) => {
    setError(null);
    setLastReceipt(null);
    if (!isAuthorized) {
      setError('Connect and authorize a Deriv account first to place a trade.');
      return;
    }
    setBusy(true);
    try {
      const quote = await derivApi.getProposal({
        symbol,
        contractType,
        amount: stake,
        duration,
        barrier,
        currency: account?.currency,
      });
      setProposal({ contractType, data: quote });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch quote.');
    } finally {
      setBusy(false);
    }
  };

  const confirmBuy = async () => {
    if (!proposal) return;
    setError(null);
    setBusy(true);
    try {
      const receipt = await derivApi.buyContract({
        proposalId: proposal.data.id,
        maxPrice: proposal.data.askPrice,
      });
      setLastReceipt(receipt);
      onTradeExecuted(receipt, proposal.contractType, symbol);
      setProposal(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Contract buy failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <ViewHeader
        title="Manual Trader"
        subtitle="Live price ticket for Over/Under and Even/Odd digit contracts. Authorized Deriv accounts (Demo or Real) enable confirmed proposal and buy requests."
        badge={
          account
            ? `${account.isVirtual ? 'DEMO' : 'REAL'} READY · ${account.loginId}`
            : 'ACCOUNT NOT CONNECTED'
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-6">
        <div className="lg:col-span-5 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#ff7f38]">
              <SlidersHorizontal className="w-4 h-4" />
              <h2 className="text-[15px] font-semibold text-slate-100">Order Ticket</h2>
            </div>

            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#0b1220] border border-[#1f2c42]">
              <button
                type="button"
                onClick={() => {
                  setMode('OU');
                  setProposal(null);
                }}
                className={`px-2.5 py-1 rounded text-[11.5px] font-semibold cursor-pointer ${
                  mode === 'OU' ? 'bg-[#1b273b] text-slate-50' : 'text-slate-400'
                }`}
              >
                Over / Under
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('EO');
                  setProposal(null);
                }}
                className={`px-2.5 py-1 rounded text-[11.5px] font-semibold cursor-pointer ${
                  mode === 'EO' ? 'bg-[#1b273b] text-slate-50' : 'text-slate-400'
                }`}
              >
                Even / Odd
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] text-slate-300">Market</label>
            <SymbolSelect
              value={symbol}
              onChange={(s) => {
                onSelectSymbol(s);
                setProposal(null);
              }}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-[12px] text-slate-300">Stake</label>
              <input
                type="number"
                min="0.35"
                step="0.5"
                value={stake}
                onChange={(e) => {
                  setStake(Math.max(0.35, Number(e.target.value)));
                  setProposal(null);
                }}
                className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] text-slate-300">Ticks</label>
              <input
                type="number"
                min={1}
                max={10}
                value={duration}
                onChange={(e) => {
                  setDuration(Math.min(10, Math.max(1, Number(e.target.value))));
                  setProposal(null);
                }}
                className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] text-slate-300">Barrier</label>
              <input
                type="number"
                min={0}
                max={9}
                disabled={mode === 'EO'}
                value={barrier}
                onChange={(e) => {
                  setBarrier(Math.min(9, Math.max(0, Number(e.target.value))));
                  setProposal(null);
                }}
                className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100 disabled:opacity-40"
              />
            </div>
          </div>

          {!isAuthorized ? (
            <div className="rounded-xl bg-[#0b1220] border border-[#1f3b54] p-4 space-y-2.5">
              <p className="text-[12.5px] text-slate-200 font-semibold">
                Connect and authorize a Deriv account to enable order placement.
              </p>
              <button
                type="button"
                onClick={onOpenConnect}
                className="h-9 px-4 rounded-lg bg-[#38bdf8] hover:bg-[#56cbff] text-[#071929] text-[12.5px] font-bold cursor-pointer"
              >
                Connect Deriv
              </button>
            </div>
          ) : mode === 'OU' ? (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => void requestQuote('DIGITOVER')}
                className="h-10 rounded-lg bg-[#12c471] hover:bg-[#19d980] text-[#052113] text-[12.5px] font-bold cursor-pointer disabled:opacity-60"
              >
                Quote Over {barrier}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void requestQuote('DIGITUNDER')}
                className="h-10 rounded-lg bg-[#ff6b1a] hover:bg-[#ff7f38] text-[#0c1017] text-[12.5px] font-bold cursor-pointer disabled:opacity-60"
              >
                Quote Under {barrier}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => void requestQuote('DIGITEVEN')}
                className="h-10 rounded-lg bg-[#12c471] hover:bg-[#19d980] text-[#052113] text-[12.5px] font-bold cursor-pointer disabled:opacity-60"
              >
                Quote Even
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void requestQuote('DIGITODD')}
                className="h-10 rounded-lg bg-[#ff6b1a] hover:bg-[#ff7f38] text-[#0c1017] text-[12.5px] font-bold cursor-pointer disabled:opacity-60"
              >
                Quote Odd
              </button>
            </div>
          )}

          {error && (
            <p className="text-[12px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>

        {/* Right: Live Tick + Confirmation / Receipt */}
        <div className="lg:col-span-7 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1c283d]">
            <div>
              <span className="text-[11.5px] font-mono text-[#38bdf8]">{symbol}</span>
              <h2 className="text-[18px] font-bold text-slate-50">
                {getSymbolLabel(symbol)}
              </h2>
            </div>

            <div className="flex items-center gap-3 font-mono tabular-nums">
              <div className="text-right">
                <span className="block text-[11px] text-slate-400">Live Price</span>
                <span className="text-[20px] font-bold text-slate-50">
                  {currentTick ? currentTick.formattedPrice : '--'}
                </span>
              </div>
              <div className="h-8 w-px bg-[#223047]" />
              <div className="text-center">
                <span className="block text-[11px] text-slate-400">Digit</span>
                <span className="inline-flex w-9 h-8 items-center justify-center rounded-lg bg-[#18263b] border border-[#2a3f5e] text-[16px] font-bold text-[#38bdf8]">
                  {currentTick ? currentTick.lastDigit : '-'}
                </span>
              </div>
              <DirectionChip direction={direction} />
            </div>
          </div>

          {proposal ? (
            <div className="rounded-xl bg-[#0b1220] border border-[#ff6b1a]/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-semibold text-[#ff8b4d]">
                  Confirm {account?.isVirtual ? 'Demo' : 'Real'} Contract · {proposal.contractType}
                </span>
                <button
                  type="button"
                  onClick={() => setProposal(null)}
                  className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <p className="text-[12.5px] text-slate-300 leading-relaxed">
                {proposal.data.longcode}
              </p>
              <div className="grid grid-cols-2 gap-3 text-[12.5px] font-mono tabular-nums pt-1">
                <div>
                  <span className="block text-[11px] text-slate-400">Ask Price</span>
                  <span className="text-slate-100 font-bold">
                    {proposal.data.askPrice.toFixed(2)} {account?.currency}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-400">Potential Payout</span>
                  <span className="text-[#34d399] font-bold">
                    {proposal.data.payout.toFixed(2)} {account?.currency}
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirmBuy()}
                className="w-full h-10 rounded-lg bg-[#12c471] hover:bg-[#19d980] text-[#052113] text-[13px] font-bold cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Executing buy...' : `Confirm Buy (${proposal.data.askPrice.toFixed(2)})`}
              </button>
            </div>
          ) : lastReceipt ? (
            <div className="rounded-xl bg-[#0b1e16] border border-[#1d5e41] p-4 space-y-2">
              <div className="flex items-center gap-2 text-[#34d399] text-[13px] font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>{account?.isVirtual ? 'Demo' : 'Real'} contract placed</span>
              </div>
              <p className="text-[12.5px] text-slate-200">{lastReceipt.longcode}</p>
              <div className="flex flex-wrap gap-4 pt-1 font-mono text-[12px] text-slate-300 tabular-nums">
                <span>Contract ID: {lastReceipt.contractId}</span>
                <span>Buy Price: {lastReceipt.buyPrice.toFixed(2)}</span>
                <span>Payout: {lastReceipt.payout.toFixed(2)}</span>
              </div>
            </div>
          ) : (
            <div className="text-[13px] text-slate-400 leading-relaxed">
              {isAuthorized
                ? 'Choose a stake, duration, and contract button to fetch a live Deriv proposal quote before confirming purchase.'
                : 'Live price and last digit are streaming now. Authorize your Deriv account from the top bar to enable proposal quotes and contract purchases.'}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- Tutorials ---------- */
export function TutorialsView() {
  const [selected, setSelected] = useState<TutorialItem | null>(null);

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <ViewHeader
        title="Tutorials"
        subtitle="Walkthrough guides for organizing bot slots, editing parameters, and planning disciplined risk limits inside trade with ASAPH."
        badge={`${TUTORIAL_ITEMS.length} GUIDES`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
        {TUTORIAL_ITEMS.map((item) => (
          <article
            key={item.id}
            className="rounded-[14px] bg-[#111a2a] border border-[#1f2c42] hover:border-[#2e405e] p-5 flex flex-col justify-between transition-colors"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="text-[#5db8f5] font-semibold">{item.category}</span>
                <span className="font-mono text-slate-400">{item.duration}</span>
              </div>
              <h2 className="mt-2.5 text-[17px] font-bold text-slate-50">{item.title}</h2>
              <p className="mt-2 text-[13px] text-[#8fa1b8] leading-relaxed">
                {item.summary}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-[#1c283d] flex justify-end">
              <button
                type="button"
                onClick={() => setSelected(item)}
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#182438] border border-[#283a57] text-[12.5px] font-semibold text-slate-100 hover:bg-[#ff6b1a] hover:border-[#ff6b1a] hover:text-[#0c1017] transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read outline</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg rounded-xl bg-[#101827] border border-[#24334a] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11.5px] font-semibold text-[#5db8f5]">
                  {selected.category} · {selected.duration}
                </span>
                <h3 className="text-[18px] font-bold text-slate-50 mt-1">
                  {selected.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-[#1a2538] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[13px] text-slate-300 leading-relaxed">{selected.summary}</p>
            <ol className="space-y-2.5 pt-1">
              {selected.steps.map((step, i) => (
                <li
                  key={step}
                  className="flex items-start gap-3 text-[13px] text-slate-200 bg-[#0b1220] border border-[#1f2c42] rounded-lg p-3"
                >
                  <span className="font-mono text-[11.5px] text-[#ff7f38] font-semibold mt-0.5">
                    0{i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------- Copy Trading ---------- */
export function CopyTradingView({ onOpenConnect }: { onOpenConnect: () => void }) {
  const [maxStakeCap, setMaxStakeCap] = useState(5);
  const [dailyLossLimit, setDailyLossLimit] = useState(25);

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <ViewHeader
        title="Copy Trading"
        subtitle="Workspace layout for linking a master account and setting follower risk guardrails. Copy execution stays offline in this UI build."
        badge="COPIER OFFLINE"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-6">
        <div className="lg:col-span-5 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#38bdf8]">
            <Copy className="w-4 h-4" />
            <h2 className="text-[15px] font-semibold text-slate-100">
              Follower Guardrails
            </h2>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] text-slate-300">Max stake cap per trade</label>
            <input
              type="number"
              min="1"
              value={maxStakeCap}
              onChange={(e) => setMaxStakeCap(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] text-slate-300">Daily drawdown stop</label>
            <input
              type="number"
              min="1"
              value={dailyLossLimit}
              onChange={(e) => setDailyLossLimit(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100"
            />
          </div>
        </div>

        <div className="lg:col-span-7 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-6 flex flex-col justify-center items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#0e1f33] border border-[#1f4466] flex items-center justify-center text-[#38bdf8]">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-[17px] font-bold text-slate-50">
              No master or follower accounts connected
            </h2>
            <p className="text-[13px] text-[#8fa1b8] mt-1 max-w-lg leading-relaxed">
              Future trade replication will enforce your max stake cap ({maxStakeCap.toFixed(2)})
              and daily drawdown stop ({dailyLossLimit.toFixed(2)}) once copy trading is wired.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenConnect}
            className="h-9 px-4 rounded-lg bg-[#ff6b1a] hover:bg-[#ff7f38] text-[12.5px] font-bold text-[#0b0f17] cursor-pointer"
          >
            Connect Deriv
          </button>
        </div>
      </div>
    </section>
  );
}
