import { useEffect, useMemo, useState } from 'react';

const RISK_STORAGE_KEY = 'trade_with_asaph_risk_calc_v1';

function readSavedRiskSettings(): {
  balance: number;
  baseStake: number;
  multiplier: number;
  maxLosses: number;
} {
  const defaults = { balance: 100, baseStake: 1, multiplier: 2.1, maxLosses: 6 };
  try {
    const raw = window.localStorage.getItem(RISK_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      balance:
        typeof parsed.balance === 'number' && Number.isFinite(parsed.balance) && parsed.balance >= 0
          ? parsed.balance
          : defaults.balance,
      baseStake:
        typeof parsed.baseStake === 'number' && Number.isFinite(parsed.baseStake) && parsed.baseStake >= 0.1
          ? parsed.baseStake
          : defaults.baseStake,
      multiplier:
        typeof parsed.multiplier === 'number' && Number.isFinite(parsed.multiplier) && parsed.multiplier >= 1
          ? parsed.multiplier
          : defaults.multiplier,
      maxLosses:
        typeof parsed.maxLosses === 'number' && Number.isFinite(parsed.maxLosses)
          ? Math.min(12, Math.max(1, Math.floor(parsed.maxLosses)))
          : defaults.maxLosses,
    };
  } catch {
    return defaults;
  }
}

export function RiskCalculatorView() {
  const [initial] = useState(readSavedRiskSettings);
  const [balance, setBalance] = useState(initial.balance);
  const [baseStake, setBaseStake] = useState(initial.baseStake);
  const [multiplier, setMultiplier] = useState(initial.multiplier);
  const [maxLosses, setMaxLosses] = useState(initial.maxLosses);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        RISK_STORAGE_KEY,
        JSON.stringify({ balance, baseStake, multiplier, maxLosses })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [balance, baseStake, multiplier, maxLosses]);

  const rows = useMemo(() => {
    const safeBalance = Math.max(0, balance);
    const safeStake = Math.max(0.01, baseStake);
    const safeMult = Math.max(1, multiplier);
    const safeSteps = Math.min(12, Math.max(1, Math.floor(maxLosses)));

    let cumulative = 0;
    return Array.from({ length: safeSteps }, (_, idx) => {
      const step = idx + 1;
      const stake = safeStake * Math.pow(safeMult, idx);
      cumulative += stake;
      const remaining = safeBalance - cumulative;
      return {
        step,
        stake,
        cumulative,
        remaining,
        drawdownPct: safeBalance > 0 ? (cumulative / safeBalance) * 100 : 0,
      };
    });
  }, [balance, baseStake, multiplier, maxLosses]);

  const totalRequired = rows.length > 0 ? rows[rows.length - 1].cumulative : 0;

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#192336]">
        <div className="space-y-1.5 max-w-[62ch]">
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] text-slate-50 leading-tight">
            Risk Calculator
          </h1>
          <p className="text-[13.5px] sm:text-[14px] text-[#90a1b8] leading-relaxed">
            Local client-side stake progression calculator. Model consecutive loss exposure
            before assigning recovery rules to a bot slot.
          </p>
        </div>

        <div className="px-4 py-2 rounded-lg bg-[#111a2a] border border-[#1f2c42] flex items-center gap-4">
          <div>
            <span className="block text-[11px] text-[#8fa1b8]">Cumulative exposure</span>
            <span className="font-mono text-[15px] font-semibold text-slate-100 tabular-nums">
              {totalRequired.toFixed(2)}
            </span>
          </div>
          <div className="h-7 w-px bg-[#223047]" />
          <div>
            <span className="block text-[11px] text-[#8fa1b8]">Capital status</span>
            <span
              className={`font-mono text-[13px] font-semibold ${
                totalRequired <= balance ? 'text-[#34d399]' : 'text-rose-400'
              }`}
            >
              {totalRequired <= balance ? 'Covered' : 'Exceeds balance'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-6">
        <div className="lg:col-span-4 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] p-5 space-y-4">
          <h2 className="text-[15px] font-semibold text-slate-100">Inputs</h2>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-slate-300">Starting balance</label>
            <input
              type="number"
              min="0"
              step="10"
              value={balance}
              onChange={(e) => setBalance(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-slate-300">Base stake</label>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={baseStake}
              onChange={(e) => setBaseStake(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-slate-300">
              Progression multiplier
            </label>
            <input
              type="number"
              min="1"
              step="0.1"
              value={multiplier}
              onChange={(e) => setMultiplier(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-[#233149] font-mono tabular-nums text-[13px] text-slate-100 focus:outline-none focus:border-[#ff6b1a]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-slate-300">
              Consecutive losses ({maxLosses})
            </label>
            <input
              type="range"
              min={1}
              max={12}
              value={maxLosses}
              onChange={(e) => setMaxLosses(Number(e.target.value))}
              className="w-full accent-[#ff6b1a] cursor-pointer"
            />
          </div>
        </div>

        <div className="lg:col-span-8 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1c283d] flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-slate-100">
              Progression Schedule
            </h2>
            <span className="text-[11.5px] text-slate-400">Pure local calculation</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-[#1c283d] text-[#8fa1b8]">
                  <th className="py-3 px-5 font-medium">Loss Step</th>
                  <th className="py-3 px-5 font-medium text-right">Next Stake</th>
                  <th className="py-3 px-5 font-medium text-right">Cumulative Risk</th>
                  <th className="py-3 px-5 font-medium text-right">Remaining Balance</th>
                  <th className="py-3 px-5 font-medium text-right">Drawdown</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums text-slate-100">
                {rows.map((row) => (
                  <tr
                    key={row.step}
                    className="border-b border-[#172133] last:border-b-0 hover:bg-[#152033]"
                  >
                    <td className="py-2.5 px-5 text-slate-300">#{row.step}</td>
                    <td className="py-2.5 px-5 text-right">{row.stake.toFixed(2)}</td>
                    <td className="py-2.5 px-5 text-right">{row.cumulative.toFixed(2)}</td>
                    <td
                      className={`py-2.5 px-5 text-right ${
                        row.remaining < 0 ? 'text-rose-400' : 'text-slate-200'
                      }`}
                    >
                      {row.remaining.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-5 text-right text-[#5db8f5]">
                      {row.drawdownPct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
