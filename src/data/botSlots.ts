import { BotSlot, MarketSymbolOption, NavItem, TutorialItem } from '../types/trading';

export const NAV_ITEMS: NavItem[] = [
  { id: 'premium-bots', label: 'Premium Bots' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'free-bots', label: 'Free Bots' },
  { id: 'bot-builder', label: 'Bot Builder' },
  { id: 'ou-signals', label: 'OU Signals' },
  { id: 'dcircles', label: 'DCircles' },
  { id: 'speed-lab', label: 'Speed Lab' },
  { id: 'pro-hedge', label: 'Pro Hedge' },
  { id: 'risk-calculator', label: 'Risk Calculator' },
  { id: 'charts', label: 'Charts' },
  { id: 'manual-trader', label: 'Manual Trader' },
  { id: 'tutorials', label: 'Tutorials' },
  { id: 'copy-trading', label: 'Copy Trading' },
];

export const DERIV_SYMBOLS: MarketSymbolOption[] = [
  { code: 'R_10', label: 'Volatility 10 Index' },
  { code: 'R_25', label: 'Volatility 25 Index' },
  { code: 'R_50', label: 'Volatility 50 Index' },
  { code: 'R_75', label: 'Volatility 75 Index' },
  { code: 'R_100', label: 'Volatility 100 Index' },
  { code: '1HZ10V', label: 'Volatility 10 (1s) Index' },
  { code: '1HZ25V', label: 'Volatility 25 (1s) Index' },
  { code: '1HZ50V', label: 'Volatility 50 (1s) Index' },
  { code: '1HZ75V', label: 'Volatility 75 (1s) Index' },
  { code: '1HZ100V', label: 'Volatility 100 (1s) Index' },
];

export const MARKET_OPTIONS = DERIV_SYMBOLS.map((s) => s.code);

export function getSymbolLabel(code: string): string {
  return DERIV_SYMBOLS.find((s) => s.code === code)?.label ?? code;
}

export const INITIAL_BOT_SLOTS: BotSlot[] = [
  {
    id: 'slot-01',
    code: 'SLOT-01',
    title: 'Custom Bot Slot 01',
    category: 'OVER / UNDER',
    tier: 'free',
    description:
      'Placeholder slot for your custom Over/Under digit prediction bot, barrier offset, and stake progression rules.',
    accent: 'orange',
    iconKey: 'trending',
    config: {
      market: 'R_100',
      condition: 'OVER',
      stake: 1.0,
      duration: 1,
      durationUnit: 'ticks',
      barrier: 4,
      martingale: 2.0,
      takeProfit: 10.0,
      stopLoss: 25.0,
    },
  },
  {
    id: 'slot-02',
    code: 'SLOT-02',
    title: 'Custom Bot Slot 02',
    category: 'EVEN / ODD',
    tier: 'free',
    description:
      'Placeholder slot for your custom Even/Odd parity sequence bot with configurable tick-window filters.',
    accent: 'sky',
    iconKey: 'scale',
    config: {
      market: 'R_75',
      condition: 'EVEN',
      stake: 0.5,
      duration: 2,
      durationUnit: 'ticks',
      barrier: 0,
      martingale: 2.1,
      takeProfit: 8.0,
      stopLoss: 20.0,
    },
  },
  {
    id: 'slot-03',
    code: 'SLOT-03',
    title: 'Custom Bot Slot 03',
    category: 'BULK',
    tier: 'free',
    description:
      'Placeholder slot for your custom bulk contract execution bot supporting parallel entry batches.',
    accent: 'orange',
    iconKey: 'layers',
    config: {
      market: '1HZ100V',
      condition: 'UNDER',
      stake: 1.0,
      duration: 1,
      durationUnit: 'ticks',
      barrier: 5,
      martingale: 1.8,
      takeProfit: 15.0,
      stopLoss: 30.0,
    },
  },
  {
    id: 'slot-04',
    code: 'SLOT-04',
    title: 'Custom Bot Slot 04',
    category: 'DIFFERS',
    tier: 'free',
    description:
      'Placeholder slot for your custom Differs digit-avoidance bot with volatility threshold checks.',
    accent: 'sky',
    iconKey: 'network',
    config: {
      market: 'R_25',
      condition: 'ODD',
      stake: 2.0,
      duration: 1,
      durationUnit: 'ticks',
      barrier: 7,
      martingale: 1.5,
      takeProfit: 12.0,
      stopLoss: 20.0,
    },
  },
  {
    id: 'prem-01',
    code: 'PRO-01',
    title: 'Reserved Strategy Slot A',
    category: 'OVER / UNDER',
    tier: 'premium',
    description:
      'Reserved layout for a future multi-barrier Over/Under strategy with adaptive recovery sizing.',
    accent: 'orange',
    iconKey: 'compass',
    config: {
      market: 'R_100',
      condition: 'OVER',
      stake: 2.0,
      duration: 1,
      durationUnit: 'ticks',
      barrier: 3,
      martingale: 2.2,
      takeProfit: 20.0,
      stopLoss: 40.0,
    },
  },
  {
    id: 'prem-02',
    code: 'PRO-02',
    title: 'Reserved Strategy Slot B',
    category: 'EVEN / ODD',
    tier: 'premium',
    description:
      'Reserved layout for a future parity streak analyzer with session stop guardrails.',
    accent: 'sky',
    iconKey: 'repeat',
    config: {
      market: 'R_75',
      condition: 'EVEN',
      stake: 1.0,
      duration: 3,
      durationUnit: 'ticks',
      barrier: 0,
      martingale: 2.0,
      takeProfit: 15.0,
      stopLoss: 30.0,
    },
  },
  {
    id: 'prem-03',
    code: 'PRO-03',
    title: 'Reserved Strategy Slot C',
    category: 'DIFFERS',
    tier: 'premium',
    description:
      'Reserved layout for a future digit-heat avoidance strategy with cooldown scheduling.',
    accent: 'sky',
    iconKey: 'shield',
    config: {
      market: 'R_10',
      condition: 'UNDER',
      stake: 2.5,
      duration: 1,
      durationUnit: 'ticks',
      barrier: 9,
      martingale: 1.5,
      takeProfit: 18.0,
      stopLoss: 35.0,
    },
  },
  {
    id: 'prem-04',
    code: 'PRO-04',
    title: 'Reserved Strategy Slot D',
    category: 'BULK',
    tier: 'premium',
    description:
      'Reserved layout for a future synchronized multi-contract batch template.',
    accent: 'orange',
    iconKey: 'gauge',
    config: {
      market: 'R_50',
      condition: 'OVER',
      stake: 1.5,
      duration: 2,
      durationUnit: 'ticks',
      barrier: 6,
      martingale: 1.7,
      takeProfit: 25.0,
      stopLoss: 50.0,
    },
  },
];

export const TUTORIAL_ITEMS: TutorialItem[] = [
  {
    id: 'tut-01',
    title: 'Getting around trade with ASAPH',
    category: 'Getting Started',
    duration: '4 min guide',
    summary:
      'Walk through the top navigation modules, custom bot slots, and the docked runner panel before connecting live feeds.',
    steps: [
      'Select a placeholder bot from Free Bots to mark it active in the runner bar.',
      'Inspect the Summary, Transactions, and Journal tabs docked along the bottom edge.',
      'Open Risk Calculator to model stake progression limits locally before going live.',
    ],
  },
  {
    id: 'tut-02',
    title: 'Structuring custom logic in Bot Builder',
    category: 'Bot Builder',
    duration: '6 min guide',
    summary:
      'Configure market selection, tick duration, barrier offset, and take-profit/stop-loss notes for any slot.',
    steps: [
      'Choose a target slot (SLOT-01 through SLOT-04 or reserved premium slots).',
      'Adjust market, condition, base stake, barrier digit, and recovery multiplier inside the inspector.',
      'Save changes to keep the slot updated throughout your UI workspace session.',
    ],
  },
  {
    id: 'tut-03',
    title: 'Understanding stake progression & drawdown caps',
    category: 'Risk Management',
    duration: '5 min guide',
    summary:
      'How consecutive loss multipliers impact total required balance and why strict stop-loss limits matter.',
    steps: [
      'Enter your intended base stake and starting capital in Risk Calculator.',
      'Review cumulative exposure across 3, 5, and 7 consecutive losing contracts.',
      'Set a hard stop-loss well below your total session balance.',
    ],
  },
  {
    id: 'tut-04',
    title: 'Reading OU Signals and DCircles layouts',
    category: 'Signal Tools',
    duration: '5 min guide',
    summary:
      'Use live WebSocket tick streams to monitor Over/Under probabilities and digit frequency rings.',
    steps: [
      'Pick a synthetic index market (R_100, R_75, 1HZ100V, etc.) and target tick window.',
      'Check the Over/Under barrier threshold matrix updating with each live tick.',
      'Use DCircles to inspect even/odd balance and hot/cold digit distributions.',
    ],
  },
];
