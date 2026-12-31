import { BotConfig, BotSlot, MarketSymbolOption, NavItem, TutorialItem } from '../types/trading';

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

export const DEFAULT_BOT_CONFIG: BotConfig = {
  market: 'R_100',
  condition: 'OVER',
  stake: 1.0,
  duration: 1,
  durationUnit: 'ticks',
  barrier: 4,
  martingaleEnabled: false,
  martingale: 2.0,
  maxMartingaleSteps: 5,
  takeProfit: 10.0,
  stopLoss: 25.0,
};

/**
 * Code-driven bot catalog. Add or update BotSlot entries here when publishing
 * new strategy bots to GitHub. Users will see them in Free Bots / Premium Bots
 * and can load any bot into Bot Builder to customize stake & martingale settings.
 *
 * Example entry:
 * {
 *   id: 'my-bot-01',
 *   code: 'BOT-01',
 *   title: 'Volatility 100 Over 4',
 *   category: 'OVER / UNDER',
 *   tier: 'free',
 *   description: 'Short description shown on the bot card.',
 *   accent: 'orange',
 *   iconKey: 'trending',
 *   config: { ...DEFAULT_BOT_CONFIG, market: 'R_100', condition: 'OVER', barrier: 4 },
 * }
 */
export const INITIAL_BOT_SLOTS: BotSlot[] = [];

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
