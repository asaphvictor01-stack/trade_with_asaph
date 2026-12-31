import { Check, Lock } from 'lucide-react';
import { useState } from 'react';
import { BotCategory, BotSlot } from '../../types/trading';
import { BotSlotIcon } from '../BotSlotIcon';

interface PremiumBotsViewProps {
  slots: BotSlot[];
  activeBotId: string | null;
  onLoadBot: (slot: BotSlot) => void;
}

const CATEGORIES: ('ALL' | BotCategory)[] = [
  'ALL',
  'OVER / UNDER',
  'EVEN / ODD',
  'BULK',
  'DIFFERS',
];

export function PremiumBotsView({
  slots,
  activeBotId,
  onLoadBot,
}: PremiumBotsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | BotCategory>('ALL');

  const filtered =
    selectedCategory === 'ALL'
      ? slots
      : slots.filter((slot) => slot.category === selectedCategory);

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#192336]">
        <div className="space-y-1.5 max-w-[60ch]">
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] text-slate-50 leading-tight">
            Premium Bots
          </h1>
          <p className="text-[13.5px] sm:text-[14px] text-[#90a1b8] leading-relaxed">
            Published advanced strategy bots for trade with ASAPH.
          </p>
        </div>

        {slots.length > 0 && (
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0c1321] border border-[#1e2a40] overflow-x-auto no-scrollbar max-w-full">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 rounded-md text-[11.5px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === category
                    ? 'bg-[#1b273b] text-slate-50'
                    : 'text-[#8ea0b8] hover:text-slate-100'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}
      </div>

      {slots.length === 0 ? (
        <div className="mt-7 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] px-6 py-14 text-center">
          <p className="text-[14.5px] text-slate-300">
            No premium strategy bots available yet. New strategy bots will appear here once published.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-7 rounded-[14px] bg-[#111a2a] border border-[#1f2c42] px-6 py-10 text-center text-[13.5px] text-slate-400">
          No bots match the selected category filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mt-7">
          {filtered.map((slot) => {
            const isActive = slot.id === activeBotId;
            const isOrange = slot.accent === 'orange';

            return (
              <article
                key={slot.id}
                className={`rounded-[14px] bg-[#111a2a] border p-5 flex flex-col justify-between min-h-[246px] transition-colors ${
                  isActive
                    ? 'border-[#ff6b1a]/80 bg-[#141f31]'
                    : 'border-[#1f2c42] hover:border-[#2e405e]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 h-[24px] px-2.5 rounded-full bg-[#15283d] border border-[#224160] text-[11px] font-semibold tracking-[0.04em] text-[#5db8f5] whitespace-nowrap">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      {slot.category}
                    </span>

                    <div
                      className={`w-[38px] h-[38px] rounded-[10px] bg-[#192538] border border-[#24344d] flex items-center justify-center shrink-0 ${
                        isOrange ? 'text-[#ff7626]' : 'text-[#38bdf8]'
                      }`}
                    >
                      <BotSlotIcon iconKey={slot.iconKey} className="w-[18px] h-[18px]" />
                    </div>
                  </div>

                  <h2 className="mt-3 text-[17px] font-bold tracking-[-0.015em] text-slate-50 leading-snug">
                    {slot.title}
                  </h2>
                  <p className="mt-2.5 text-[13px] leading-[1.55] text-[#8fa1b8]">
                    {slot.description}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-slate-400 tabular-nums">
                    <span className="text-[#5db8f5]">{slot.config.market}</span>
                    <span>·</span>
                    <span>Stake {slot.config.stake.toFixed(2)}</span>
                    {slot.config.martingaleEnabled && (
                      <>
                        <span>·</span>
                        <span className="text-[#34d399]">
                          Mart ×{slot.config.martingale.toFixed(1)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#1c283d] flex items-center justify-between gap-3">
                  <span className="font-mono text-[11.5px] font-medium tracking-[0.04em] text-[#7f92ac] tabular-nums">
                    {slot.code}
                  </span>

                  <button
                    type="button"
                    onClick={() => onLoadBot(slot)}
                    className={`inline-flex items-center justify-center gap-1.5 h-[36px] px-4 rounded-lg text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#1a2c24] border border-[#217a53] text-[#34d399]'
                        : 'bg-[#1b273b] border border-[#2e405e] text-slate-100 hover:bg-[#ff6b1a] hover:border-[#ff6b1a] hover:text-[#0c1017]'
                    }`}
                  >
                    {isActive ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Configure</span>
                      </>
                    ) : (
                      <span>Load bot</span>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
