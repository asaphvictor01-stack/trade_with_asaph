import { ArrowRight, Check, Play, RotateCcw, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DERIV_SYMBOLS, getSymbolLabel } from '../../data/botSlots';
import { BotCondition, BotConfig, BotSlot, DerivTick } from '../../types/trading';

interface BotBuilderViewProps {
  slots: BotSlot[];
  activeBotId: string | null;
  onSelectBot: (slot: BotSlot) => void;
  onUpdateSlot: (slotId: string, title: string, description: string, config: BotConfig) => void;
  onLoadIntoRunner: (slotId: string, title: string, description: string, config: BotConfig) => void;
  activeSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  currentTick: DerivTick | null;
  isRunnerReady?: boolean;
  onOpenDCircles?: () => void;
}

const BUILDER_STEPS = [
  { id: 'market', label: '01. Trade Parameters', note: 'Market symbol & tick duration' },
  { id: 'purchase', label: '02. Entry Condition', note: 'Last digit Over / Under / Even / Odd' },
  { id: 'stake', label: '03. Stake & Progression', note: 'Base stake and recovery multiplier' },
  { id: 'limits', label: '04. Risk Guardrails', note: 'Take-profit and stop-loss session caps' },
] as const;

const CONDITIONS: { value: BotCondition; label: string }[] = [
  { value: 'OVER', label: 'Last Digit Over (>)' },
  { value: 'UNDER', label: 'Last Digit Under (<)' },
  { value: 'EVEN', label: 'Last Digit Even' },
  { value: 'ODD', label: 'Last Digit Odd' },
];

export function BotBuilderView({
  slots,
  activeBotId,
  onSelectBot,
  onUpdateSlot,
  onLoadIntoRunner,
  activeSymbol,
  onSelectSymbol,
  currentTick,
  isRunnerReady = false,
  onOpenDCircles,
}: BotBuilderViewProps) {
  const currentSlot = slots.find((s) => s.id === activeBotId) ?? slots[0];
  const [title, setTitle] = useState(currentSlot.title);
  const [description, setDescription] = useState(currentSlot.description);
  const [config, setConfig] = useState<BotConfig>(currentSlot.config);
  const [selectedBlock, setSelectedBlock] = useState<(typeof BUILDER_STEPS)[number]['id']>('market');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setTitle(currentSlot.title);
    setDescription(currentSlot.description);
    setConfig(currentSlot.config);
    setSavedNotice(false);
  }, [currentSlot]);

  const handleSave = () => {
    onUpdateSlot(currentSlot.id, title.trim() || currentSlot.title, description.trim(), config);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleLoadRunner = () => {
    onLoadIntoRunner(currentSlot.id, title.trim() || currentSlot.title, description.trim(), config);
  };

  const handleReset = () => {
    setTitle(currentSlot.title);
    setDescription(currentSlot.description);
    setConfig(currentSlot.config);
  };

  const needsBarrier = config.condition === 'OVER' || config.condition === 'UNDER';

  const ruleMatchesLiveTick =
    currentTick && currentTick.symbol === config.market
      ? config.condition === 'OVER'
        ? currentTick.lastDigit > config.barrier
        : config.condition === 'UNDER'
          ? currentTick.lastDigit < config.barrier
          : config.condition === 'EVEN'
            ? currentTick.lastDigit % 2 === 0
            : currentTick.lastDigit % 2 === 1
      : null;

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#192336]">
        <div className="space-y-1.5 max-w-[60ch]">
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] text-slate-50 leading-tight">
            Bot Builder
          </h1>
          <p className="text-[13.5px] sm:text-[14px] text-[#90a1b8] leading-relaxed">
            Configure market symbol, digit condition (Over / Under / Even / Odd), stake, martingale,
            take profit, and stop loss before revealing the Run dock.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select bot slot to edit"
            value={currentSlot.id}
            onChange={(e) => {
              const found = slots.find((s) => s.id === e.target.value);
              if (found) onSelectBot(found);
            }}
            className="h-9 px-3 rounded-lg bg-[#111a2a] border border-[#24344d] text-[12.5px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
          >
            {slots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.code} — {slot.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#121b2b] border border-[#24344d] text-[12.5px] font-medium text-slate-200 hover:bg-[#19263b] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleLoadRunner}
            className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border text-[12.5px] font-semibold cursor-pointer transition-colors ${
              isRunnerReady
                ? 'bg-[#0d241c] border-[#12c471]/60 text-[#34d399] hover:bg-[#123328]'
                : 'bg-[#0f253b] border-[#204c75] text-[#38bdf8] hover:bg-[#14324f]'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>{isRunnerReady ? 'Ready (Show Run dock)' : 'Load into runner'}</span>
          </button>

          {isRunnerReady && onOpenDCircles && (
            <button
              type="button"
              onClick={onOpenDCircles}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#142033] border border-[#2c4060] text-slate-100 hover:bg-[#1b2b44] text-[12.5px] font-medium cursor-pointer"
            >
              <span>Analyze in DCircles</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#ff6b1a] hover:bg-[#ff7f38] text-[12.5px] font-bold text-[#0c1017] cursor-pointer"
          >
            {savedNotice ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savedNotice ? 'Saved to slot' : 'Save to slot'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-6">
        {/* Left: Block Sequence Flow */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[12.5px] font-semibold text-slate-300">Strategy Flow</h2>
            <span className="font-mono text-[11px] text-slate-500">{currentSlot.category}</span>
          </div>

          {BUILDER_STEPS.map((step, index) => {
            const active = selectedBlock === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setSelectedBlock(step.id)}
                className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#142033] border-[#ff6b1a]/80'
                    : 'bg-[#111a2a] border-[#1f2c42] hover:border-[#2e405e]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13.5px] font-semibold text-slate-100">
                    {step.label}
                  </span>
                  <ArrowRight
                    className={`w-3.5 h-3.5 ${active ? 'text-[#ff7f38]' : 'text-slate-600'}`}
                  />
                </div>
                <p className="text-[12px] text-[#8fa1b8] mt-1">{step.note}</p>
                {index === 0 && (
                  <p className="mt-2 font-mono text-[11.5px] text-[#5db8f5] tabular-nums">
                    {config.market} · {config.duration} {config.durationUnit}
                  </p>
                )}
                {index === 1 && (
                  <p className="mt-2 font-mono text-[11.5px] text-[#ff8b4d] tabular-nums">
                    {config.condition}
                    {needsBarrier ? ` ${config.barrier}` : ''}
                  </p>
                )}
                {index === 2 && (
                  <p className="mt-2 font-mono text-[11.5px] text-[#5db8f5] tabular-nums">
                    Stake {config.stake.toFixed(2)} · ×{config.martingale.toFixed(1)}
                  </p>
                )}
                {index === 3 && (
                  <p className="mt-2 font-mono text-[11.5px] text-[#34d399] tabular-nums">
                    TP {config.takeProfit.toFixed(2)} / SL {config.stopLoss.toFixed(2)}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Slot Configuration Inspector */}
        <div className="lg:col-span-8 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1c283d]">
            <div>
              <span className="font-mono text-[11px] text-[#38bdf8]">{currentSlot.code}</span>
              <h2 className="text-[18px] font-bold text-slate-50 mt-0.5">
                {BUILDER_STEPS.find((s) => s.id === selectedBlock)?.label}
              </h2>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-[#0b1220] border border-[#1f2c42] px-3 py-1.5 text-[12px] font-mono tabular-nums">
              <span className="text-slate-400">{activeSymbol}:</span>
              <span className="text-slate-100 font-semibold">
                {currentTick ? currentTick.formattedPrice : '--'}
              </span>
              {currentTick && (
                <span className="px-1.5 py-0.5 rounded bg-[#18263b] text-[#38bdf8] text-[10.5px] font-bold">
                  D:{currentTick.lastDigit}
                </span>
              )}
              {ruleMatchesLiveTick !== null && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[10.5px] font-bold ${
                    ruleMatchesLiveTick
                      ? 'bg-emerald-500/20 text-[#34d399]'
                      : 'bg-slate-700/40 text-slate-400'
                  }`}
                >
                  {ruleMatchesLiveTick ? 'MATCH' : 'WAIT'}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-[12px] font-medium text-slate-300">Slot Name</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-[12px] font-medium text-slate-300">
                Strategy Notes / Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0b1220] border border-[#233149] text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-slate-300">Market Symbol</label>
              <select
                value={config.market}
                onChange={(e) => {
                  const sym = e.target.value;
                  setConfig({ ...config, market: sym });
                  onSelectSymbol(sym);
                }}
                className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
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
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-slate-300">
                Entry Condition
              </label>
              <select
                value={config.condition}
                onChange={(e) =>
                  setConfig({ ...config, condition: e.target.value as BotCondition })
                }
                className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
              >
                {CONDITIONS.map((cond) => (
                  <option key={cond.value} value={cond.value}>
                    {cond.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-slate-300">
                Barrier / Prediction Digit {needsBarrier ? '' : '(unused for Even/Odd)'}
              </label>
              <input
                type="number"
                min={0}
                max={9}
                disabled={!needsBarrier}
                value={config.barrier}
                onChange={(e) =>
                  setConfig({ ...config, barrier: Math.min(9, Math.max(0, Number(e.target.value))) })
                }
                className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a] disabled:opacity-45"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-slate-300">Base Stake</label>
              <input
                type="number"
                step="0.1"
                min="0.35"
                value={config.stake}
                onChange={(e) =>
                  setConfig({ ...config, stake: Math.max(0.35, Number(e.target.value)) })
                }
                className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-slate-300">
                Duration ({config.durationUnit})
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={config.duration}
                  onChange={(e) =>
                    setConfig({ ...config, duration: Math.max(1, Number(e.target.value)) })
                  }
                  className="flex-1 h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
                />
                <select
                  value={config.durationUnit}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      durationUnit: e.target.value as 'ticks' | 'minutes',
                    })
                  }
                  className="h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
                >
                  <option value="ticks">ticks</option>
                  <option value="minutes">minutes</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-slate-300">
                Recovery Multiplier
              </label>
              <input
                type="number"
                step="0.1"
                min="1"
                value={config.martingale}
                onChange={(e) =>
                  setConfig({ ...config, martingale: Math.max(1, Number(e.target.value)) })
                }
                className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-[12px] font-medium text-slate-300">
                Take Profit / Stop Loss
              </label>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="1"
                  min="0"
                  aria-label="Take profit"
                  value={config.takeProfit}
                  onChange={(e) =>
                    setConfig({ ...config, takeProfit: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-[#34d399] focus:outline-none focus:border-[#ff6b1a]"
                />
                <input
                  type="number"
                  step="1"
                  min="0"
                  aria-label="Stop loss"
                  value={config.stopLoss}
                  onChange={(e) =>
                    setConfig({ ...config, stopLoss: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-rose-400 focus:outline-none focus:border-[#ff6b1a]"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#1c283d] flex flex-wrap items-center justify-between gap-3 text-[12px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-[#12c471]" />
              Rule: <strong className="text-slate-200">{getSymbolLabel(config.market)}</strong> ·{' '}
              <strong className="text-slate-200">
                {config.condition}
                {needsBarrier ? ` ${config.barrier}` : ''}
              </strong>{' '}
              · Stake <strong className="text-slate-200">{config.stake.toFixed(2)}</strong>
            </span>
            <span>Saved locally into {currentSlot.code}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
