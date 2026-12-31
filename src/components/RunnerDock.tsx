import { ChevronDown, Play, Square, Trash2, X } from 'lucide-react';
import {
  BotSlot,
  DerivConnectionStatus,
  DerivTick,
  JournalEntry,
  RunnerPanelTab,
  SessionStats,
  TransactionRecord,
} from '../types/trading';

interface RunnerDockProps {
  activeBot: BotSlot | null;
  isRunning: boolean;
  onToggleRun: () => void;
  panelTab: RunnerPanelTab;
  onSelectPanelTab: (tab: RunnerPanelTab) => void;
  drawerOpen: boolean;
  onToggleDrawer: (open: boolean) => void;
  stats: SessionStats;
  transactions: TransactionRecord[];
  journal: JournalEntry[];
  onClearJournal: () => void;
  wsStatus: DerivConnectionStatus;
  latestTick: DerivTick | null;
  activeSymbol: string;
  direction: 'up' | 'down' | 'flat';
  accountLabel: string | null;
  onHide?: () => void;
}

export function RunnerDock({
  activeBot,
  isRunning,
  onToggleRun,
  panelTab,
  onSelectPanelTab,
  drawerOpen,
  onToggleDrawer,
  stats,
  transactions,
  journal,
  onClearJournal,
  wsStatus,
  latestTick,
  activeSymbol,
  direction,
  accountLabel,
  onHide,
}: RunnerDockProps) {
  const handleTabClick = (tab: RunnerPanelTab) => {
    onSelectPanelTab(tab);
    if (panelTab === tab && drawerOpen) {
      onToggleDrawer(false);
    } else {
      onToggleDrawer(true);
    }
  };

  const formatMoney = (value: number) => value.toFixed(2);

  const feedDotClass =
    wsStatus === 'connected'
      ? 'bg-[#12c471]'
      : wsStatus === 'connecting'
        ? 'bg-amber-400 animate-pulse'
        : wsStatus === 'error'
          ? 'bg-rose-500'
          : 'bg-[#64748b]';

  const plTone =
    stats.totalProfitLoss > 0
      ? 'text-[#34d399]'
      : stats.totalProfitLoss < 0
        ? 'text-rose-400'
        : 'text-slate-100';

  return (
    <>
      <div className="fixed bottom-0 inset-x-0 z-30 bg-[#0d1422]/98 backdrop-blur-sm border-t border-[#1e293d]">
        {/* Expandable drawer for Summary, Transactions & Journal */}
        {drawerOpen && (
          <div className="border-b border-[#1e293d] bg-[#0a101c] max-h-[260px] flex flex-col">
            <div className="px-4 sm:px-6 h-10 flex items-center justify-between border-b border-[#192336] shrink-0">
              <div className="flex items-center gap-3">
                <span className="text-[12.5px] font-semibold text-slate-100">
                  {panelTab === 'summary'
                    ? 'Summary'
                    : panelTab === 'transactions'
                      ? 'Transactions'
                      : 'Journal'}
                </span>
                <span className="text-[11.5px] text-slate-400 font-mono tabular-nums">
                  {panelTab === 'summary'
                    ? activeBot
                      ? `${activeBot.code} · ${activeBot.config.market}`
                      : 'No active slot'
                    : panelTab === 'transactions'
                      ? `${transactions.length} records`
                      : `${journal.length} entries`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {panelTab === 'journal' && journal.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearJournal}
                    className="inline-flex items-center gap-1 text-[11.5px] text-slate-400 hover:text-slate-100 px-2 py-1 rounded hover:bg-[#162033] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleDrawer(false)}
                  aria-label="Collapse panel"
                  className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-400 hover:text-slate-100 hover:bg-[#162033] transition-colors cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto px-4 sm:px-6 py-3 flex-1">
              {panelTab === 'summary' ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12.5px]">
                  <div className="rounded-lg bg-[#101827] border border-[#1f2c42] p-3.5 space-y-1">
                    <span className="text-slate-400 block text-[11.5px]">Active Strategy Rule</span>
                    {activeBot ? (
                      <>
                        <p className="font-semibold text-slate-100">
                          {activeBot.title} ({activeBot.code})
                        </p>
                        <p className="font-mono text-[11.5px] text-[#5db8f5] tabular-nums">
                          {activeBot.config.market} · {activeBot.config.condition}
                          {activeBot.config.condition === 'OVER' ||
                          activeBot.config.condition === 'UNDER'
                            ? ` ${activeBot.config.barrier}`
                            : ''}{' '}
                          · {activeBot.config.duration}t
                        </p>
                      </>
                    ) : (
                      <p className="text-slate-400">
                        Select a custom slot in Free Bots or Bot Builder.
                      </p>
                    )}
                  </div>

                  <div className="rounded-lg bg-[#101827] border border-[#1f2c42] p-3.5 space-y-1">
                    <span className="text-slate-400 block text-[11.5px]">Risk Guardrails</span>
                    {activeBot ? (
                      <p className="font-mono text-[12px] text-slate-200 tabular-nums">
                        Stake: {activeBot.config.stake.toFixed(2)} · TP:{' '}
                        <span className="text-[#34d399]">
                          +{activeBot.config.takeProfit.toFixed(2)}
                        </span>{' '}
                        · SL:{' '}
                        <span className="text-rose-400">
                          -{activeBot.config.stopLoss.toFixed(2)}
                        </span>
                      </p>
                    ) : (
                      <p className="text-slate-400">Not configured</p>
                    )}
                    <p className="text-[11.5px] text-slate-500">
                      Authorized account:{' '}
                      <strong className={accountLabel ? 'text-[#34d399]' : 'text-slate-400'}>
                        {accountLabel || 'Not connected'}
                      </strong>
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#101827] border border-[#1f2c42] p-3.5 space-y-1">
                    <span className="text-slate-400 block text-[11.5px]">Session Outcome</span>
                    <p className={`font-mono text-[16px] font-bold tabular-nums ${plTone}`}>
                      {stats.totalProfitLoss >= 0 ? '+' : ''}
                      {stats.totalProfitLoss.toFixed(2)}
                    </p>
                    <p className="font-mono text-[11.5px] text-slate-400 tabular-nums">
                      Won: {stats.contractsWon} · Lost: {stats.contractsLost} · Stake:{' '}
                      {stats.totalStake.toFixed(2)}
                    </p>
                  </div>
                </div>
              ) : panelTab === 'transactions' ? (
                transactions.length === 0 ? (
                  <div className="py-6 text-center">
                    <p className="text-[13px] font-medium text-slate-300">
                      No transactions recorded yet
                    </p>
                    <p className="text-[12px] text-slate-500 mt-1">
                      Executed Demo or confirmed Live contracts will appear here with contract IDs and results.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[12px]">
                      <thead>
                        <tr className="border-b border-[#1c2638] text-slate-400">
                          <th className="py-2 pr-4 font-medium">Time</th>
                          <th className="py-2 pr-4 font-medium">Reference</th>
                          <th className="py-2 pr-4 font-medium">Contract</th>
                          <th className="py-2 pr-4 font-medium">Market</th>
                          <th className="py-2 pr-4 font-medium">Status</th>
                          <th className="py-2 pr-4 font-medium text-right">Stake</th>
                          <th className="py-2 pr-4 font-medium text-right">Payout</th>
                          <th className="py-2 font-medium text-right">Profit/Loss</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono tabular-nums text-slate-200">
                        {transactions.map((tx) => (
                          <tr key={tx.id} className="border-b border-[#151e2e]">
                            <td className="py-2 pr-4 text-slate-400">{tx.timestamp}</td>
                            <td className="py-2 pr-4">{tx.reference}</td>
                            <td className="py-2 pr-4 font-sans">{tx.contractType}</td>
                            <td className="py-2 pr-4">{tx.market}</td>
                            <td className="py-2 pr-4">
                              <span
                                className={`text-[10.5px] uppercase font-bold ${
                                  tx.status === 'won'
                                    ? 'text-[#34d399]'
                                    : tx.status === 'lost'
                                      ? 'text-rose-400'
                                      : 'text-amber-300'
                                }`}
                              >
                                {tx.status}
                              </span>
                            </td>
                            <td className="py-2 pr-4 text-right">{tx.stake.toFixed(2)}</td>
                            <td className="py-2 pr-4 text-right">{tx.payout.toFixed(2)}</td>
                            <td
                              className={`py-2 text-right ${
                                tx.profitLoss > 0
                                  ? 'text-[#34d399]'
                                  : tx.profitLoss < 0
                                    ? 'text-rose-400'
                                    : 'text-slate-300'
                              }`}
                            >
                              {tx.profitLoss >= 0 ? '+' : ''}
                              {tx.profitLoss.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : (
                <div className="space-y-1.5 font-mono text-[11.5px]">
                  {journal.length === 0 ? (
                    <p className="text-slate-500 py-4 text-center font-sans text-[12.5px]">
                      Journal is empty. Load a bot slot or click Run to record events.
                    </p>
                  ) : (
                    journal.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-start gap-3 py-1.5 border-b border-[#141d2c] last:border-b-0"
                      >
                        <span className="text-slate-500 shrink-0 tabular-nums">
                          {entry.timestamp}
                        </span>
                        <span
                          className={`shrink-0 uppercase text-[10.5px] font-semibold tracking-wide w-14 ${
                            entry.level === 'warning'
                              ? 'text-amber-400'
                              : entry.level === 'action'
                                ? 'text-[#38bdf8]'
                                : 'text-slate-400'
                          }`}
                        >
                          {entry.level}
                        </span>
                        <span className="text-slate-200 font-sans text-[12px]">
                          {entry.message}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Primary docked bottom bar */}
        <div className="px-4 sm:px-6 py-2.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          {/* Left Controls */}
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onToggleRun}
              className={`inline-flex items-center justify-center gap-2 h-[38px] px-5 rounded-lg text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1422] ${
                isRunning
                  ? 'bg-[#ef4444] hover:bg-[#f87171] text-white focus-visible:ring-[#ef4444]'
                  : 'bg-[#12c471] hover:bg-[#19d980] text-[#052113] focus-visible:ring-[#12c471]'
              }`}
            >
              {isRunning ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Run</span>
                </>
              )}
            </button>

            {/* Status Readout + Live Symbol Tick */}
            <div className="inline-flex items-center gap-2.5 h-[38px] px-3.5 rounded-full bg-[#111929] border border-[#1f2c42] text-[12px] text-slate-300 whitespace-nowrap shrink-0 max-w-full overflow-hidden">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isRunning ? 'bg-[#12c471] animate-pulse' : 'bg-[#64748b]'
                }`}
                aria-hidden="true"
              />
              <span className="truncate max-w-[180px]">
                {isRunning && activeBot
                  ? `Bot is running · ${activeBot.code}`
                  : activeBot
                    ? `Bot is not running · ${activeBot.code}`
                    : 'Bot is not running'}
              </span>

              <span className="h-3.5 w-px bg-[#25344c] shrink-0" aria-hidden="true" />

              <div className="inline-flex items-center gap-1.5 font-mono text-[11.5px] tabular-nums shrink-0">
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${feedDotClass}`}
                  aria-hidden="true"
                />
                <span className="text-[#8fa1b9]">{activeSymbol}</span>
                <span
                  className={`font-semibold ${
                    direction === 'up'
                      ? 'text-[#34d399]'
                      : direction === 'down'
                        ? 'text-rose-400'
                        : 'text-slate-100'
                  }`}
                >
                  {latestTick
                    ? latestTick.formattedPrice
                    : wsStatus === 'connecting'
                      ? '...'
                      : '--'}
                </span>
                {latestTick && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded bg-[#18263b] border border-[#2a3f5e] text-[10.5px] font-bold text-[#38bdf8]">
                    D:{latestTick.lastDigit}
                  </span>
                )}
              </div>
            </div>

            {/* Summary / Transactions / Journal Switcher */}
            <div
              role="tablist"
              aria-label="Runner panel tabs"
              className="inline-flex items-center gap-0.5 p-1 rounded-lg bg-[#09101d] border border-[#1d293e] shrink-0"
            >
              {(
                [
                  { id: 'summary', label: 'Summary' },
                  { id: 'transactions', label: 'Transactions' },
                  { id: 'journal', label: 'Journal' },
                ] as const
              ).map((tab) => {
                const selected = panelTab === tab.id && drawerOpen;
                const fallbackSelected = tab.id === 'summary' && !drawerOpen;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={selected || fallbackSelected}
                    onClick={() => handleTabClick(tab.id)}
                    className={`h-[28px] px-3 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected || fallbackSelected
                        ? 'bg-[#1a2538] text-slate-50 shadow-[0_0_0_1px_#2a3a54_inset]'
                        : 'text-[#8ea0b8] hover:text-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Session Stat Boxes */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 xl:gap-2.5">
            <StatBox label="Total stake" value={formatMoney(stats.totalStake)} />
            <StatBox label="Contracts lost" value={String(stats.contractsLost)} />
            <StatBox label="Total payout" value={formatMoney(stats.totalPayout)} />
            <StatBox label="Contracts won" value={String(stats.contractsWon)} />
            <StatBox
              label="Total profit/loss"
              value={`${stats.totalProfitLoss > 0 ? '+' : ''}${formatMoney(stats.totalProfitLoss)}`}
              valueClassName={plTone}
              className="col-span-2 sm:col-span-1"
            />
          </div>

          {onHide && (
            <button
              type="button"
              onClick={onHide}
              title="Hide Run dock"
              aria-label="Hide Run dock"
              className="self-end xl:self-center inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#101827] border border-[#1f2c42] text-slate-400 hover:text-slate-100 hover:border-[#30425f] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function StatBox({
  label,
  value,
  valueClassName = 'text-slate-100',
  className = '',
}: {
  label: string;
  value: string;
  valueClassName?: string;
  className?: string;
}) {
  return (
    <div
      className={`min-w-[116px] xl:min-w-[124px] px-3 py-1.5 rounded-lg bg-[#101827] border border-[#1f2c42] flex flex-col justify-center ${className}`}
    >
      <span className="text-[11px] leading-[1.3] text-[#8fa1b9] whitespace-nowrap">
        {label}
      </span>
      <span
        className={`text-[13px] font-mono font-semibold tabular-nums leading-[1.4] ${valueClassName}`}
      >
        {value}
      </span>
    </div>
  );
}
