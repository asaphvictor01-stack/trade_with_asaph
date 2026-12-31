import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { RunnerDock } from './components/RunnerDock';
import { TopBar } from './components/TopBar';
import { BotBuilderView } from './components/views/BotBuilderView';
import { FreeBotsView } from './components/views/FreeBotsView';
import {
  ChartsView,
  CopyTradingView,
  DashboardView,
  DCirclesView,
  ManualTraderView,
  OUSignalsView,
  ProHedgeView,
  SpeedLabView,
  TutorialsView,
} from './components/views/MarketPlaceholderViews';
import { PremiumBotsView } from './components/views/PremiumBotsView';
import { RiskCalculatorView } from './components/views/RiskCalculatorView';
import { DEFAULT_BOT_CONFIG, INITIAL_BOT_SLOTS } from './data/botSlots';
import { useDerivTicks } from './hooks/useDerivTicks';
import { derivApi } from './services/derivApi';
import {
  AuthModalMode,
  BotCondition,
  BotConfig,
  BotSlot,
  DerivAccount,
  DerivBuyResult,
  DerivContractSettlement,
  DerivDigitContractType,
  DerivOAuthSession,
  JournalEntry,
  NavTabId,
  RunnerPanelTab,
  SessionStats,
  TransactionRecord,
} from './types/trading';

const SESSION_TOKEN_KEY = 'deriv_session_token';
const SESSION_ACCOUNTS_KEY = 'deriv_oauth_accounts';
const SAVED_SLOTS_KEY = 'trade_with_asaph_bot_settings_v3';
const LEGACY_KEYS = ['trade_with_asaph_bot_slots_v1', 'trade_with_asaph_bot_slots_v2'];
const SAVED_PREFS_KEY = 'trade_with_asaph_ui_prefs_v1';
const TRADE_COOLDOWN_MS = 3500;
const VALID_CONDITIONS: BotCondition[] = ['OVER', 'UNDER', 'EVEN', 'ODD'];

function formatTimestamp(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

function mapConditionToContractType(condition: BotCondition): DerivDigitContractType {
  switch (condition) {
    case 'OVER':
      return 'DIGITOVER';
    case 'UNDER':
      return 'DIGITUNDER';
    case 'EVEN':
      return 'DIGITEVEN';
    case 'ODD':
      return 'DIGITODD';
  }
}

function evaluateCondition(config: BotConfig, lastDigit: number): boolean {
  switch (config.condition) {
    case 'OVER':
      return lastDigit > config.barrier;
    case 'UNDER':
      return lastDigit < config.barrier;
    case 'EVEN':
      return lastDigit % 2 === 0;
    case 'ODD':
      return lastDigit % 2 === 1;
  }
}

function sanitizeBotConfig(raw: unknown, fallback: BotConfig): BotConfig {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const market =
    typeof obj.market === 'string' && obj.market.trim().length > 0
      ? obj.market.trim().toUpperCase()
      : fallback.market;
  const condition =
    typeof obj.condition === 'string' &&
    VALID_CONDITIONS.includes(obj.condition as BotCondition)
      ? (obj.condition as BotCondition)
      : fallback.condition;
  const stake =
    typeof obj.stake === 'number' && Number.isFinite(obj.stake) && obj.stake >= 0.35
      ? obj.stake
      : fallback.stake;
  const duration =
    typeof obj.duration === 'number' && Number.isFinite(obj.duration) && obj.duration >= 1
      ? Math.min(60, Math.floor(obj.duration))
      : fallback.duration;
  const durationUnit =
    obj.durationUnit === 'minutes' || obj.durationUnit === 'ticks'
      ? obj.durationUnit
      : fallback.durationUnit;
  const barrier =
    typeof obj.barrier === 'number' && Number.isFinite(obj.barrier)
      ? Math.min(9, Math.max(0, Math.floor(obj.barrier)))
      : fallback.barrier;
  const martingaleEnabled =
    typeof obj.martingaleEnabled === 'boolean'
      ? obj.martingaleEnabled
      : fallback.martingaleEnabled;
  const martingale =
    typeof obj.martingale === 'number' && Number.isFinite(obj.martingale) && obj.martingale >= 1
      ? obj.martingale
      : fallback.martingale;
  const maxMartingaleSteps =
    typeof obj.maxMartingaleSteps === 'number' &&
    Number.isFinite(obj.maxMartingaleSteps) &&
    obj.maxMartingaleSteps >= 1
      ? Math.min(20, Math.floor(obj.maxMartingaleSteps))
      : fallback.maxMartingaleSteps;
  const takeProfit =
    typeof obj.takeProfit === 'number' && Number.isFinite(obj.takeProfit) && obj.takeProfit >= 0
      ? obj.takeProfit
      : fallback.takeProfit;
  const stopLoss =
    typeof obj.stopLoss === 'number' && Number.isFinite(obj.stopLoss) && obj.stopLoss >= 0
      ? obj.stopLoss
      : fallback.stopLoss;

  return {
    market,
    condition,
    stake,
    duration,
    durationUnit,
    barrier,
    martingaleEnabled,
    martingale,
    maxMartingaleSteps,
    takeProfit,
    stopLoss,
  };
}

function loadInitialSlots(): BotSlot[] {
  try {
    for (const key of LEGACY_KEYS) {
      window.localStorage.removeItem(key);
    }
    if (INITIAL_BOT_SLOTS.length === 0) {
      return [];
    }
    const raw = window.localStorage.getItem(SAVED_SLOTS_KEY);
    if (!raw) return INITIAL_BOT_SLOTS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_BOT_SLOTS;

    // Strictly driven by INITIAL_BOT_SLOTS — only apply saved parameter edits to matching IDs
    return INITIAL_BOT_SLOTS.map((base) => {
      const saved = parsed.find(
        (item): item is Partial<BotSlot> =>
          Boolean(item && typeof item === 'object' && (item as BotSlot).id === base.id)
      );
      if (!saved) return base;
      return {
        ...base,
        title:
          typeof saved.title === 'string' && saved.title.trim().length > 0
            ? saved.title.trim()
            : base.title,
        description:
          typeof saved.description === 'string' ? saved.description : base.description,
        config: sanitizeBotConfig(saved.config, base.config),
      };
    });
  } catch {
    return INITIAL_BOT_SLOTS;
  }
}

function loadInitialPrefs(): { activeBotId: string | null; activeSymbol: string } {
  try {
    const raw = window.localStorage.getItem(SAVED_PREFS_KEY);
    if (!raw) return { activeBotId: null, activeSymbol: 'R_100' };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      activeBotId:
        typeof parsed.activeBotId === 'string' && parsed.activeBotId.trim().length > 0
          ? parsed.activeBotId
          : null,
      activeSymbol:
        typeof parsed.activeSymbol === 'string' && parsed.activeSymbol.trim().length > 0
          ? parsed.activeSymbol.trim().toUpperCase()
          : 'R_100',
    };
  } catch {
    return { activeBotId: null, activeSymbol: 'R_100' };
  }
}

export default function App() {
  const [initialPrefs] = useState(loadInitialPrefs);
  const [activeTab, setActiveTab] = useState<NavTabId>('free-bots');
  const [botSlots, setBotSlots] = useState<BotSlot[]>(loadInitialSlots);
  const [activeBotId, setActiveBotId] = useState<string | null>(initialPrefs.activeBotId);
  const [isRunning, setIsRunning] = useState(false);
  const [runnerReady, setRunnerReady] = useState(false);
  const [runnerDockVisible, setRunnerDockVisible] = useState(false);

  const [runnerTab, setRunnerTab] = useState<RunnerPanelTab>('summary');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>(null);

  const [account, setAccount] = useState<DerivAccount | null>(null);
  const [oauthAccounts, setOauthAccounts] = useState<DerivOAuthSession[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [stats, setStats] = useState<SessionStats>({
    totalStake: 0,
    contractsLost: 0,
    totalPayout: 0,
    contractsWon: 0,
    totalProfitLoss: 0,
  });

  const [journal, setJournal] = useState<JournalEntry[]>([
    {
      id: 'init-1',
      timestamp: formatTimestamp(),
      level: 'info',
      message: 'Workspace initialized for trade with ASAPH. Connecting live R_100 tick feed...',
    },
  ]);

  const {
    symbol: activeSymbol,
    setSymbol: setActiveSymbol,
    wsStatus,
    currentTick: latestTick,
    direction,
    history: tickHistory,
  } = useDerivTicks(initialPrefs.activeSymbol);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SAVED_PREFS_KEY,
        JSON.stringify({ activeBotId, activeSymbol })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [activeBotId, activeSymbol]);

  const inFlightRef = useRef(false);
  const lastTradeAtRef = useRef(0);
  const lastEvaluatedTickKeyRef = useRef<string | null>(null);
  const settledIdsRef = useRef<Set<number>>(new Set());
  const automatedContractIdsRef = useRef<Set<number>>(new Set());
  const currentStakeRef = useRef<number>(DEFAULT_BOT_CONFIG.stake);
  const martingaleStepRef = useRef<number>(0);
  const activeBotRef = useRef<BotSlot | null>(null);
  const statsRef = useRef<SessionStats>(stats);

  const addJournalEntry = useCallback(
    (message: string, level: JournalEntry['level'] = 'info') => {
      setJournal((prev) => [
        {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: formatTimestamp(),
          level,
          message,
        },
        ...prev,
      ]);
    },
    []
  );

  const activeBot = useMemo(
    () => botSlots.find((slot) => slot.id === activeBotId) ?? null,
    [botSlots, activeBotId]
  );

  useEffect(() => {
    activeBotRef.current = activeBot;
  }, [activeBot]);

  useEffect(() => {
    statsRef.current = stats;
  }, [stats]);

  const handleAuthorizeToken = useCallback(
    async (token: string) => {
      const authorized = await derivApi.authorize(token);
      setAccount(authorized);
      try {
        window.sessionStorage.setItem(SESSION_TOKEN_KEY, token);
      } catch {
        // Ignore sessionStorage restrictions
      }
      addJournalEntry(
        `Authorized ${authorized.isVirtual ? 'DEMO' : 'REAL'} account ${authorized.loginId} (${authorized.balance.toFixed(2)} ${authorized.currency}).`,
        'action'
      );
    },
    [addJournalEntry]
  );

  const handleSwitchAccount = useCallback(
    async (session: DerivOAuthSession) => {
      setIsRunning(false);
      await handleAuthorizeToken(session.token);
    },
    [handleAuthorizeToken]
  );

  const handleDisconnectAccount = useCallback(async () => {
    setIsRunning(false);
    await derivApi.logoutAccount();
    setAccount(null);
    setOauthAccounts([]);
    try {
      window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
      window.sessionStorage.removeItem(SESSION_ACCOUNTS_KEY);
    } catch {
      // Ignore sessionStorage restrictions
    }
    addJournalEntry('Deriv account disconnected from session.', 'info');
  }, [addJournalEntry]);

  const handleTradeExecuted = useCallback(
    (result: DerivBuyResult, contractType: DerivDigitContractType, market: string) => {
      setTransactions((prev) => [
        {
          id: `tx-${result.contractId}`,
          reference: String(result.contractId),
          timestamp: formatTimestamp(),
          contractType,
          market,
          stake: result.buyPrice,
          payout: result.payout,
          profitLoss: 0,
          status: 'open',
        },
        ...prev,
      ]);
      setStats((prev) => ({
        ...prev,
        totalStake: prev.totalStake + result.buyPrice,
      }));
      addJournalEntry(
        `Contract ${result.contractId} opened (${contractType} on ${market}, stake ${result.buyPrice.toFixed(2)}).`,
        'action'
      );
      void derivApi.watchContract(result.contractId);
    },
    [addJournalEntry]
  );

  const handleContractSettlement = useCallback(
    (update: DerivContractSettlement) => {
      if (!update.isSold || settledIdsRef.current.has(update.contractId)) {
        return;
      }
      settledIdsRef.current.add(update.contractId);

      const won = update.status === 'won';
      const netProfit = update.profit;
      const settledPayout = won ? update.payout : 0;

      setTransactions((prev) =>
        prev.map((tx) =>
          tx.reference === String(update.contractId)
            ? {
                ...tx,
                status: won ? 'won' : 'lost',
                payout: settledPayout,
                profitLoss: netProfit,
              }
            : tx
        )
      );

      const isAutomated = automatedContractIdsRef.current.delete(update.contractId);
      const activeSnapshot = activeBotRef.current;

      if (isAutomated && activeSnapshot) {
        if (won) {
          martingaleStepRef.current = 0;
          currentStakeRef.current = activeSnapshot.config.stake;
        } else if (
          activeSnapshot.config.martingaleEnabled &&
          activeSnapshot.config.martingale > 1
        ) {
          const nextStep = martingaleStepRef.current + 1;
          if (nextStep < activeSnapshot.config.maxMartingaleSteps) {
            martingaleStepRef.current = nextStep;
            currentStakeRef.current = Number(
              (currentStakeRef.current * activeSnapshot.config.martingale).toFixed(2)
            );
            addJournalEntry(
              `Martingale step ${nextStep + 1}/${activeSnapshot.config.maxMartingaleSteps}: next stake set to ${currentStakeRef.current.toFixed(2)}.`,
              'info'
            );
          } else {
            martingaleStepRef.current = 0;
            currentStakeRef.current = activeSnapshot.config.stake;
            addJournalEntry(
              `Max martingale steps (${activeSnapshot.config.maxMartingaleSteps}) reached. Stake reset to ${currentStakeRef.current.toFixed(2)}.`,
              'warning'
            );
          }
        } else {
          martingaleStepRef.current = 0;
          currentStakeRef.current = activeSnapshot.config.stake;
        }
      }

      setStats((prev) => {
        const nextProfitLoss = prev.totalProfitLoss + netProfit;
        const bot = activeBotRef.current;

        if (bot) {
          if (bot.config.takeProfit > 0 && nextProfitLoss >= bot.config.takeProfit) {
            setIsRunning(false);
            addJournalEntry(
              `Take profit reached (+${nextProfitLoss.toFixed(2)} >= ${bot.config.takeProfit.toFixed(2)}). Bot stopped automatically.`,
              'action'
            );
          } else if (bot.config.stopLoss > 0 && nextProfitLoss <= -bot.config.stopLoss) {
            setIsRunning(false);
            addJournalEntry(
              `Stop loss reached (${nextProfitLoss.toFixed(2)} <= -${bot.config.stopLoss.toFixed(2)}). Bot stopped automatically.`,
              'warning'
            );
          }
        }

        return {
          ...prev,
          contractsWon: prev.contractsWon + (won ? 1 : 0),
          contractsLost: prev.contractsLost + (won ? 0 : 1),
          totalPayout: prev.totalPayout + settledPayout,
          totalProfitLoss: nextProfitLoss,
        };
      });

      addJournalEntry(
        `Contract ${update.contractId} settled: ${won ? 'WON' : 'LOST'} (${netProfit >= 0 ? '+' : ''}${netProfit.toFixed(2)}).`,
        won ? 'action' : 'warning'
      );
    },
    [addJournalEntry]
  );

  // Listen for Deriv status, balance, and contract settlements
  useEffect(() => {
    let loggedConnected = false;

    const unsubscribeStatus = derivApi.onStatusChange((status, errMessage) => {
      if (status === 'connected' && !loggedConnected) {
        loggedConnected = true;
        addJournalEntry('Connected to Deriv WebSocket. Streaming live ticks.', 'action');
      } else if (status === 'error' && errMessage) {
        addJournalEntry(errMessage, 'warning');
      }
    });

    const unsubscribeBalance = derivApi.onBalance((balance, currency) => {
      setAccount((prev) => (prev ? { ...prev, balance, currency } : prev));
    });

    const unsubscribeContracts = derivApi.onContractUpdate(handleContractSettlement);

    derivApi.onAuthFailure((msg) => {
      setIsRunning(false);
      setAccount(null);
      try {
        window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
      } catch {
        // Ignore sessionStorage restrictions
      }
      addJournalEntry(`Session reset: ${msg}`, 'warning');
    });

    const params = new URLSearchParams(window.location.search);
    const parsedOAuthAccounts: DerivOAuthSession[] = [];
    for (let i = 1; i <= 12; i++) {
      const tokenVal = params.get(`token${i}`);
      const acctVal = params.get(`acct${i}`);
      if (!tokenVal || !acctVal) continue;
      const curVal = params.get(`cur${i}`) || 'USD';
      parsedOAuthAccounts.push({
        loginId: acctVal.trim(),
        token: tokenVal.trim(),
        currency: curVal.trim().toUpperCase(),
        isVirtual: acctVal.trim().toUpperCase().startsWith('VRT'),
      });
    }

    const fallbackToken = params.get('token1');
    if (parsedOAuthAccounts.length > 0 || fallbackToken) {
      window.history.replaceState(
        {},
        document.title,
        `${window.location.pathname}${window.location.hash}`
      );
      if (parsedOAuthAccounts.length > 0) {
        setOauthAccounts(parsedOAuthAccounts);
        try {
          window.sessionStorage.setItem(
            SESSION_ACCOUNTS_KEY,
            JSON.stringify(parsedOAuthAccounts)
          );
        } catch {
          // Ignore sessionStorage restrictions
        }
      }
      const primaryToken = parsedOAuthAccounts[0]?.token ?? fallbackToken!;
      void handleAuthorizeToken(primaryToken).catch((err) => {
        addJournalEntry(
          err instanceof Error ? err.message : 'OAuth token authorization failed.',
          'warning'
        );
      });
    } else {
      try {
        const storedAccountsRaw = window.sessionStorage.getItem(SESSION_ACCOUNTS_KEY);
        if (storedAccountsRaw) {
          const parsed = JSON.parse(storedAccountsRaw) as unknown;
          if (Array.isArray(parsed)) {
            const valid = parsed.filter(
              (item): item is DerivOAuthSession =>
                Boolean(
                  item &&
                    typeof item === 'object' &&
                    typeof (item as DerivOAuthSession).loginId === 'string' &&
                    typeof (item as DerivOAuthSession).token === 'string'
                )
            );
            setOauthAccounts(valid);
          }
        }
        const storedToken = window.sessionStorage.getItem(SESSION_TOKEN_KEY);
        if (storedToken) {
          void derivApi
            .authorize(storedToken)
            .then((authorized) => setAccount(authorized))
            .catch(() => {
              window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
              window.sessionStorage.removeItem(SESSION_ACCOUNTS_KEY);
              setOauthAccounts([]);
            });
        }
      } catch {
        // Ignore sessionStorage restrictions
      }
    }

    return () => {
      unsubscribeStatus();
      unsubscribeBalance();
      unsubscribeContracts();
    };
  }, [addJournalEntry, handleAuthorizeToken, handleContractSettlement]);

  // Automated bot evaluation loop triggered on incoming ticks
  useEffect(() => {
    if (!isRunning || !activeBot || !latestTick || !account) {
      return;
    }

    if (latestTick.symbol !== activeBot.config.market) {
      return;
    }

    const tickKey = `${latestTick.symbol}-${latestTick.timestamp}-${latestTick.formattedPrice}`;
    if (lastEvaluatedTickKeyRef.current === tickKey) {
      return;
    }
    lastEvaluatedTickKeyRef.current = tickKey;

    // Enforce risk limits before evaluating next entry
    const currentPL = statsRef.current.totalProfitLoss;
    if (activeBot.config.takeProfit > 0 && currentPL >= activeBot.config.takeProfit) {
      setIsRunning(false);
      addJournalEntry(
        `Take profit limit reached (+${currentPL.toFixed(2)}). Bot stopped.`,
        'action'
      );
      return;
    }
    if (activeBot.config.stopLoss > 0 && currentPL <= -activeBot.config.stopLoss) {
      setIsRunning(false);
      addJournalEntry(
        `Stop loss limit reached (${currentPL.toFixed(2)}). Bot stopped.`,
        'warning'
      );
      return;
    }

    // Check cooldown and in-flight guard to avoid duplicate rapid orders
    const now = Date.now();
    if (inFlightRef.current || now - lastTradeAtRef.current < TRADE_COOLDOWN_MS) {
      return;
    }

    // Evaluate configured rule against current tick's last digit
    const matched = evaluateCondition(activeBot.config, latestTick.lastDigit);
    if (!matched) {
      return;
    }

    const contractType = mapConditionToContractType(activeBot.config.condition);
    inFlightRef.current = true;
    lastTradeAtRef.current = now;

    const executeTriggeredTrade = async () => {
      try {
        addJournalEntry(
          `Rule triggered on ${latestTick.symbol} (digit ${latestTick.lastDigit} matched ${activeBot.config.condition}${activeBot.config.condition === 'OVER' || activeBot.config.condition === 'UNDER' ? ` ${activeBot.config.barrier}` : ''}). Requesting quote...`,
          'info'
        );

        const tradeStake = Math.max(0.35, Number(currentStakeRef.current.toFixed(2)));
        const quote = await derivApi.getProposal({
          symbol: activeBot.config.market,
          contractType,
          amount: tradeStake,
          duration: activeBot.config.durationUnit === 'ticks' ? activeBot.config.duration : 1,
          barrier: activeBot.config.barrier,
          currency: account.currency,
        });

        const receipt = await derivApi.buyContract({
          proposalId: quote.id,
          maxPrice: quote.askPrice,
        });

        automatedContractIdsRef.current.add(receipt.contractId);
        handleTradeExecuted(receipt, contractType, activeBot.config.market);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Automated trade failed.';
        const code =
          err instanceof Error && 'code' in err
            ? String((err as Error & { code?: string }).code ?? '')
            : '';

        if (
          code === 'InvalidToken' ||
          code === 'AuthorizationRequired' ||
          code === 'InsufficientBalance' ||
          code === 'MarketIsClosed'
        ) {
          setIsRunning(false);
          setRunnerTab('journal');
          setDrawerOpen(true);
          if (code === 'InvalidToken' || code === 'AuthorizationRequired') {
            setAccount(null);
            try {
              window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
            } catch {
              // Ignore sessionStorage restrictions
            }
          }
          addJournalEntry(`Bot stopped safely: ${message}`, 'warning');
        } else {
          addJournalEntry(`Order error: ${message}`, 'warning');
        }
      } finally {
        inFlightRef.current = false;
      }
    };

    void executeTriggeredTrade();
  }, [
    isRunning,
    activeBot,
    latestTick,
    account,
    addJournalEntry,
    handleTradeExecuted,
  ]);

  const freeSlots = useMemo(
    () => botSlots.filter((slot) => slot.tier === 'free'),
    [botSlots]
  );

  const premiumSlots = useMemo(
    () => botSlots.filter((slot) => slot.tier === 'premium'),
    [botSlots]
  );

  const handleSelectTab = useCallback(
    (tab: NavTabId) => {
      setActiveTab(tab);
      if (tab === 'dcircles' && activeBotId && runnerReady) {
        setRunnerDockVisible(true);
      }
    },
    [activeBotId, runnerReady]
  );

  const handleLoadBot = useCallback(
    (slot: BotSlot) => {
      setActiveBotId(slot.id);
      setIsRunning(false);
      setRunnerReady(false);
      setRunnerDockVisible(false);
      if (slot.config.market) {
        setActiveSymbol(slot.config.market);
      }
      setActiveTab('bot-builder');
      addJournalEntry(
        `Opened ${slot.title} (${slot.code}) in Bot Builder to configure stake, martingale, and limits before running.`,
        'action'
      );
    },
    [addJournalEntry, setActiveSymbol]
  );

  const handleCustomizeBot = useCallback(
    (slot: BotSlot) => {
      setActiveBotId(slot.id);
      setActiveTab('bot-builder');
      addJournalEntry(`Opened ${slot.code} in Bot Builder.`, 'info');
    },
    [addJournalEntry]
  );

  const persistSlots = useCallback((next: BotSlot[]) => {
    try {
      window.localStorage.setItem(SAVED_SLOTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  const handleUpdateSlot = useCallback(
    (slotId: string, title: string, description: string, config: BotConfig) => {
      setBotSlots((prev) => {
        const next = prev.map((slot) =>
          slot.id === slotId ? { ...slot, title, description, config } : slot
        );
        persistSlots(next);
        return next;
      });
      addJournalEntry(
        `Saved rule settings for ${title} (${config.market} · ${config.condition}).`,
        'action'
      );
    },
    [addJournalEntry, persistSlots]
  );

  const handleLoadIntoRunner = useCallback(
    (slotId: string, title: string, description: string, config: BotConfig) => {
      setBotSlots((prev) => {
        const next = prev.map((slot) =>
          slot.id === slotId ? { ...slot, title, description, config } : slot
        );
        persistSlots(next);
        return next;
      });
      setActiveBotId(slotId);
      setActiveSymbol(config.market);
      setIsRunning(false);
      martingaleStepRef.current = 0;
      currentStakeRef.current = config.stake;
      setRunnerReady(true);
      setRunnerDockVisible(true);
      addJournalEntry(
        `Loaded ${title} into runner (${config.market} · ${config.condition} · stake ${config.stake.toFixed(2)} · martingale ${config.martingaleEnabled ? `ON ×${config.martingale.toFixed(1)}` : 'OFF'}). Run dock is ready.`,
        'action'
      );
    },
    [addJournalEntry, persistSlots, setActiveSymbol]
  );

  const handleToggleRun = useCallback(() => {
    if (isRunning) {
      setIsRunning(false);
      addJournalEntry(
        activeBot ? `Bot stopped (${activeBot.code}).` : 'Bot stopped.',
        'info'
      );
      return;
    }

    if (!activeBot) {
      setRunnerDockVisible(true);
      setRunnerTab('journal');
      setDrawerOpen(true);
      addJournalEntry(
        'No bot slot selected. Click "Load bot" on any card in Free Bots or "Load into runner" in Bot Builder.',
        'warning'
      );
      return;
    }

    if (!account) {
      setRunnerTab('journal');
      setDrawerOpen(true);
      setAuthModalMode('connect');
      addJournalEntry(
        'Authorization required before running a bot. Connect a Deriv account first.',
        'warning'
      );
      return;
    }

    if (activeBot.config.stake < 0.35) {
      setRunnerTab('journal');
      setDrawerOpen(true);
      addJournalEntry('Configured stake must be at least 0.35 before running.', 'warning');
      return;
    }

    // Sync active live tick stream to the selected bot's symbol
    if (activeSymbol !== activeBot.config.market) {
      setActiveSymbol(activeBot.config.market);
    }

    lastEvaluatedTickKeyRef.current = null;
    martingaleStepRef.current = 0;
    currentStakeRef.current = activeBot.config.stake;
    setIsRunning(true);
    addJournalEntry(
      `Bot started for ${activeBot.title} (${activeBot.code}) on ${activeBot.config.market} · ${activeBot.config.condition}${activeBot.config.condition === 'OVER' || activeBot.config.condition === 'UNDER' ? ` ${activeBot.config.barrier}` : ''} · Stake ${activeBot.config.stake.toFixed(2)} · Martingale ${activeBot.config.martingaleEnabled ? `ON ×${activeBot.config.martingale.toFixed(1)}` : 'OFF'} (${account.isVirtual ? 'DEMO' : 'REAL'}).`,
      'action'
    );
  }, [isRunning, activeBot, account, activeSymbol, setActiveSymbol, addJournalEntry]);

  const handleClearJournal = useCallback(() => {
    setJournal([]);
  }, []);

  return (
    <div className="min-h-screen bg-[#090f1c] text-slate-100 flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenAuthModal={(mode) => setAuthModalMode(mode)}
        wsStatus={wsStatus}
        account={account}
      />

      {/* Main Content Viewport with bottom clearance only when RunnerDock is visible */}
      <main
        className={`flex-1 transition-[padding] duration-150 ${
          runnerDockVisible && activeBot
            ? drawerOpen
              ? 'pb-[460px] xl:pb-[340px]'
              : 'pb-[240px] sm:pb-[190px] xl:pb-[88px]'
            : 'pb-10'
        }`}
      >
        {activeTab === 'free-bots' && (
          <FreeBotsView
            slots={freeSlots}
            activeBotId={activeBotId}
            onLoadBot={handleLoadBot}
            onCustomizeBot={handleCustomizeBot}
          />
        )}

        {activeTab === 'premium-bots' && (
          <PremiumBotsView
            slots={premiumSlots}
            activeBotId={activeBotId}
            onLoadBot={handleLoadBot}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            activeBot={activeBot}
            stats={stats}
            onNavigate={handleSelectTab}
            onOpenConnect={() => setAuthModalMode('connect')}
            wsStatus={wsStatus}
            account={account}
            latestTick={latestTick}
            activeSymbol={activeSymbol}
          />
        )}

        {activeTab === 'bot-builder' && (
          <BotBuilderView
            slots={botSlots}
            activeBotId={activeBotId}
            onSelectBot={(slot) => setActiveBotId(slot.id)}
            onUpdateSlot={handleUpdateSlot}
            onLoadIntoRunner={handleLoadIntoRunner}
            activeSymbol={activeSymbol}
            onSelectSymbol={setActiveSymbol}
            currentTick={latestTick}
            isRunnerReady={runnerReady}
            onOpenDCircles={() => handleSelectTab('dcircles')}
            onOpenFreeBots={() => handleSelectTab('free-bots')}
          />
        )}

        {activeTab === 'ou-signals' && (
          <OUSignalsView
            symbol={activeSymbol}
            onSelectSymbol={setActiveSymbol}
            currentTick={latestTick}
            direction={direction}
            history={tickHistory}
          />
        )}

        {activeTab === 'dcircles' && (
          <DCirclesView
            symbol={activeSymbol}
            onSelectSymbol={setActiveSymbol}
            currentTick={latestTick}
            history={tickHistory}
            wsStatus={wsStatus}
            direction={direction}
            canShowRunnerDock={Boolean(activeBot && runnerReady)}
            runnerDockVisible={runnerDockVisible}
            onShowRunnerDock={() => setRunnerDockVisible(true)}
          />
        )}

        {activeTab === 'speed-lab' && <SpeedLabView />}
        {activeTab === 'pro-hedge' && <ProHedgeView />}
        {activeTab === 'risk-calculator' && <RiskCalculatorView />}

        {activeTab === 'charts' && (
          <ChartsView
            symbol={activeSymbol}
            onSelectSymbol={setActiveSymbol}
            currentTick={latestTick}
            direction={direction}
            history={tickHistory}
            wsStatus={wsStatus}
          />
        )}

        {activeTab === 'manual-trader' && (
          <ManualTraderView
            symbol={activeSymbol}
            onSelectSymbol={setActiveSymbol}
            currentTick={latestTick}
            direction={direction}
            account={account}
            onOpenConnect={() => setAuthModalMode('connect')}
            onTradeExecuted={handleTradeExecuted}
          />
        )}

        {activeTab === 'tutorials' && <TutorialsView />}
        {activeTab === 'copy-trading' && (
          <CopyTradingView onOpenConnect={() => setAuthModalMode('connect')} />
        )}
      </main>

      {runnerDockVisible && activeBot ? (
        <RunnerDock
          activeBot={activeBot}
          isRunning={isRunning}
          onToggleRun={handleToggleRun}
          panelTab={runnerTab}
          onSelectPanelTab={setRunnerTab}
          drawerOpen={drawerOpen}
          onToggleDrawer={setDrawerOpen}
          stats={stats}
          transactions={transactions}
          journal={journal}
          onClearJournal={handleClearJournal}
          wsStatus={wsStatus}
          latestTick={latestTick}
          activeSymbol={activeSymbol}
          direction={direction}
          accountLabel={
            account ? `${account.loginId} (${account.isVirtual ? 'DEMO' : 'REAL'})` : null
          }
          onHide={() => setRunnerDockVisible(false)}
        />
      ) : activeBot && runnerReady ? (
        <button
          type="button"
          onClick={() => setRunnerDockVisible(true)}
          className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#111a2a] border border-[#12c471]/60 text-[12.5px] font-semibold text-[#34d399] shadow-lg hover:bg-[#16253b] cursor-pointer"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isRunning ? 'bg-[#12c471] animate-pulse' : 'bg-[#64748b]'
            }`}
          />
          <span>Show Run dock · {activeBot.code}</span>
        </button>
      ) : null}

      <AuthModal
        mode={authModalMode}
        onClose={() => setAuthModalMode(null)}
        wsStatus={wsStatus}
        account={account}
        oauthAccounts={oauthAccounts}
        onSwitchAccount={handleSwitchAccount}
        onAuthorizeToken={handleAuthorizeToken}
        onDisconnectAccount={handleDisconnectAccount}
        onLogEvent={addJournalEntry}
      />
    </div>
  );
}
