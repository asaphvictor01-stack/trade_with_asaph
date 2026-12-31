export type NavTabId =
  | 'premium-bots'
  | 'dashboard'
  | 'free-bots'
  | 'bot-builder'
  | 'ou-signals'
  | 'dcircles'
  | 'speed-lab'
  | 'pro-hedge'
  | 'risk-calculator'
  | 'charts'
  | 'manual-trader'
  | 'tutorials'
  | 'copy-trading';

export interface NavItem {
  id: NavTabId;
  label: string;
}

export type BotCategory = 'OVER / UNDER' | 'EVEN / ODD' | 'BULK' | 'DIFFERS';

export type BotCondition = 'OVER' | 'UNDER' | 'EVEN' | 'ODD';

export interface BotConfig {
  market: string;
  condition: BotCondition;
  stake: number;
  duration: number;
  durationUnit: 'ticks' | 'minutes';
  barrier: number;
  martingaleEnabled: boolean;
  martingale: number;
  maxMartingaleSteps: number;
  takeProfit: number;
  stopLoss: number;
}

export interface BotSlot {
  id: string;
  code: string;
  title: string;
  category: BotCategory;
  tier: 'free' | 'premium';
  description: string;
  accent: 'orange' | 'sky';
  iconKey: 'trending' | 'scale' | 'layers' | 'network' | 'shield' | 'gauge' | 'repeat' | 'compass';
  config: BotConfig;
}

export type RunnerPanelTab = 'summary' | 'transactions' | 'journal';

export interface JournalEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'action';
  message: string;
}

export interface TransactionRecord {
  id: string;
  reference: string;
  timestamp: string;
  contractType: string;
  market: string;
  stake: number;
  payout: number;
  profitLoss: number;
  status: 'open' | 'won' | 'lost';
}

export interface DerivContractSettlement {
  contractId: number;
  status: 'open' | 'won' | 'lost';
  profit: number;
  payout: number;
  buyPrice: number;
  isSold: boolean;
}

export interface SessionStats {
  totalStake: number;
  contractsLost: number;
  totalPayout: number;
  contractsWon: number;
  totalProfitLoss: number;
}

export type AuthModalMode = 'connect' | 'login' | 'signup' | null;

export interface TutorialItem {
  id: string;
  title: string;
  category: 'Getting Started' | 'Bot Builder' | 'Risk Management' | 'Signal Tools';
  duration: string;
  summary: string;
  steps: string[];
}

export type DerivConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export type TickDirection = 'up' | 'down' | 'flat';

export interface MarketSymbolOption {
  code: string;
  label: string;
}

export interface DerivTick {
  symbol: string;
  price: number;
  formattedPrice: string;
  timestamp: number;
  lastDigit: number;
  pipSize: number;
}

export interface DerivAccount {
  loginId: string;
  currency: string;
  balance: number;
  isVirtual: boolean;
  fullName?: string;
}

export interface DerivOAuthSession {
  loginId: string;
  token: string;
  currency: string;
  isVirtual: boolean;
}

export type DerivDigitContractType =
  | 'DIGITOVER'
  | 'DIGITUNDER'
  | 'DIGITEVEN'
  | 'DIGITODD';

export interface DerivProposalResult {
  id: string;
  askPrice: number;
  payout: number;
  spot: number;
  displayValue: string;
  longcode: string;
}

export interface DerivBuyResult {
  contractId: number;
  buyPrice: number;
  payout: number;
  longcode: string;
  transactionId?: number;
  balanceAfter?: number;
}
