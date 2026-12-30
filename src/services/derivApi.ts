import {
  DerivAccount,
  DerivBuyResult,
  DerivConnectionStatus,
  DerivContractSettlement,
  DerivDigitContractType,
  DerivProposalResult,
  DerivTick,
} from '../types/trading';

export const DERIV_APP_ID = '35nQCCIfUAmvhD7gGTFaw';
export const DERIV_WS_URL = `wss://ws.derivws.com/websockets/v3?app_id=${DERIV_APP_ID}`;

export function getDerivOAuthUrl(): string {
  const origin =
    typeof window !== 'undefined' &&
    window.location &&
    typeof window.location.origin === 'string' &&
    window.location.origin !== 'null'
      ? window.location.origin
      : 'http://localhost';
  return `https://oauth.deriv.com/oauth2/authorize?app_id=${DERIV_APP_ID}&redirect_uri=${encodeURIComponent(origin)}`;
}

export const DERIV_OAUTH_URL = getDerivOAuthUrl();

type StatusListener = (status: DerivConnectionStatus, errorMessage?: string) => void;
type TickListener = (tick: DerivTick) => void;
type TickHistoryListener = (symbol: string, ticks: DerivTick[]) => void;
type BalanceListener = (balance: number, currency: string) => void;
type ContractListener = (update: DerivContractSettlement) => void;

interface PendingRequest {
  resolve: (data: Record<string, unknown>) => void;
  reject: (err: Error) => void;
  timer: number;
}

function extractFormattedQuote(quote: number, pipSize: number): {
  formattedPrice: string;
  lastDigit: number;
} {
  const safePip = Number.isFinite(pipSize) && pipSize >= 0 ? pipSize : 2;
  const formattedPrice = quote.toFixed(safePip);
  const digitsOnly = formattedPrice.replace(/\D/g, '');
  const lastDigit = digitsOnly.length > 0 ? Number(digitsOnly[digitsOnly.length - 1]) : 0;
  return { formattedPrice, lastDigit };
}

class DerivApiService {
  private ws: WebSocket | null = null;
  private status: DerivConnectionStatus = 'disconnected';
  private reqCounter = 1;
  private pending = new Map<number, PendingRequest>();

  private statusListeners = new Set<StatusListener>();
  private tickListeners = new Set<TickListener>();
  private tickHistoryListeners = new Set<TickHistoryListener>();
  private balanceListeners = new Set<BalanceListener>();
  private contractListeners = new Set<ContractListener>();
  private contractSubIds = new Map<number, string>();

  private activeSymbol: string | null = null;
  private activeTickSubId: string | null = null;
  private activeBalanceSubId: string | null = null;
  private currentAccount: DerivAccount | null = null;
  private activeToken: string | null = null;

  private connectPromise: Promise<void> | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts = 5;
  private pingTimer: number | null = null;
  private intentionalClose = false;
  private onAuthFailureCallback: ((message: string) => void) | null = null;

  onAuthFailure(callback: (message: string) => void): void {
    this.onAuthFailureCallback = callback;
  }

  getStatus(): DerivConnectionStatus {
    return this.status;
  }

  getAccount(): DerivAccount | null {
    return this.currentAccount;
  }

  onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  onTick(listener: TickListener): () => void {
    this.tickListeners.add(listener);
    return () => {
      this.tickListeners.delete(listener);
    };
  }

  onTickHistory(listener: TickHistoryListener): () => void {
    this.tickHistoryListeners.add(listener);
    return () => {
      this.tickHistoryListeners.delete(listener);
    };
  }

  onBalance(listener: BalanceListener): () => void {
    this.balanceListeners.add(listener);
    return () => {
      this.balanceListeners.delete(listener);
    };
  }

  onContractUpdate(listener: ContractListener): () => void {
    this.contractListeners.add(listener);
    return () => {
      this.contractListeners.delete(listener);
    };
  }

  private setStatus(next: DerivConnectionStatus, errorMessage?: string) {
    this.status = next;
    this.statusListeners.forEach((listener) => listener(next, errorMessage));
  }

  private startPing() {
    this.stopPing();
    this.pingTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ ping: 1 }));
      }
    }, 30000);
  }

  private stopPing() {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private clearReconnect() {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private rejectAllPending(reason: string) {
    this.pending.forEach((entry) => {
      window.clearTimeout(entry.timer);
      entry.reject(new Error(reason));
    });
    this.pending.clear();
  }

  async connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }
    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.intentionalClose = false;
    this.clearReconnect();
    this.setStatus('connecting');

    this.connectPromise = new Promise<void>((resolve, reject) => {
      try {
        const socket = new WebSocket(DERIV_WS_URL);
        this.ws = socket;

        socket.onopen = () => {
          this.connectPromise = null;
          this.reconnectAttempts = 0;
          this.setStatus('connected');
          this.startPing();
          resolve();

          // Re-subscribe to ticks if a symbol was active before reconnect
          if (this.activeSymbol) {
            void this.sendTickSubscription(this.activeSymbol);
          }
          // Re-authorize if a user-supplied token is held in memory
          if (this.activeToken) {
            void this.authorize(this.activeToken).catch((err) => {
              this.activeToken = null;
              this.currentAccount = null;
              const msg =
                err instanceof Error
                  ? err.message
                  : 'Saved session token could not be re-authorized.';
              this.onAuthFailureCallback?.(msg);
            });
          }
        };

        socket.onmessage = (event) => {
          this.handleMessage(event.data);
        };

        socket.onerror = () => {
          if (this.reconnectAttempts === 0) {
            this.setStatus('error', 'Unable to reach Deriv WebSocket. Checking connection...');
          }
        };

        socket.onclose = () => {
          this.stopPing();
          this.activeTickSubId = null;
          this.activeBalanceSubId = null;
          this.contractSubIds.clear();
          this.ws = null;
          const hadPendingConnect = this.connectPromise !== null;
          this.connectPromise = null;
          this.rejectAllPending('Deriv WebSocket connection closed.');

          if (hadPendingConnect) {
            reject(new Error('Deriv WebSocket closed before opening.'));
          }

          if (this.intentionalClose) {
            this.setStatus('disconnected');
            return;
          }

          if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            this.setStatus(
              'error',
              'WebSocket disconnected after multiple retries. Use Connect Deriv to reconnect.'
            );
            return;
          }

          const delayMs = Math.min(30000, 2000 * Math.pow(2, this.reconnectAttempts));
          this.reconnectAttempts += 1;
          this.setStatus(
            'error',
            `Connection dropped. Reconnecting (${this.reconnectAttempts}/${this.maxReconnectAttempts}) in ${Math.round(delayMs / 1000)}s...`
          );
          this.reconnectTimer = window.setTimeout(() => {
            void this.connect().catch(() => {
              // Handled by next onclose cycle up to maxReconnectAttempts
            });
          }, delayMs);
        };
      } catch (err) {
        this.connectPromise = null;
        const message =
          err instanceof Error ? err.message : 'Failed to initialize WebSocket.';
        this.setStatus('error', message);
        reject(new Error(message));
      }
    });

    return this.connectPromise;
  }

  async reconnect(): Promise<void> {
    this.reconnectAttempts = 0;
    this.clearReconnect();
    this.intentionalClose = false;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    await this.connect();
  }

  private handleMessage(raw: unknown) {
    if (typeof raw !== 'string') return;
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    const reqId = typeof payload.req_id === 'number' ? payload.req_id : null;
    if (reqId !== null && this.pending.has(reqId)) {
      const pendingReq = this.pending.get(reqId)!;
      this.pending.delete(reqId);
      window.clearTimeout(pendingReq.timer);

      if (payload.error && typeof payload.error === 'object') {
        const errObj = payload.error as { code?: string; message?: string };
        const code = errObj.code || '';
        let friendlyMessage = errObj.message || 'Deriv API request failed.';
        if (code === 'InvalidToken') {
          friendlyMessage = 'Invalid or expired Deriv API token. Please re-authorize.';
        } else if (code === 'InsufficientBalance') {
          friendlyMessage = 'Insufficient account balance for the configured stake.';
        } else if (code === 'MarketIsClosed') {
          friendlyMessage = 'Selected market is currently closed.';
        } else if (code === 'RateLimit') {
          friendlyMessage = 'Deriv rate limit reached. Slowing down requests.';
        }
        const err = new Error(friendlyMessage);
        (err as Error & { code?: string }).code = code;
        pendingReq.reject(err);
      } else {
        pendingReq.resolve(payload);
      }
    }

    const msgType = typeof payload.msg_type === 'string' ? payload.msg_type : '';

    if (msgType === 'history' && payload.history && typeof payload.history === 'object') {
      const subObj = payload.subscription as { id?: string } | undefined;
      if (subObj && typeof subObj.id === 'string') {
        this.activeTickSubId = subObj.id;
      }
      const echoReq = payload.echo_req as { ticks_history?: string } | undefined;
      const histSymbol =
        echoReq && typeof echoReq.ticks_history === 'string'
          ? echoReq.ticks_history
          : this.activeSymbol;
      const histObj = payload.history as { prices?: unknown[]; times?: unknown[] };
      if (
        histSymbol &&
        histSymbol === this.activeSymbol &&
        Array.isArray(histObj.prices) &&
        Array.isArray(histObj.times)
      ) {
        const pipSize = typeof payload.pip_size === 'number' ? payload.pip_size : 2;
        const len = Math.min(histObj.prices.length, histObj.times.length);
        const ticks: DerivTick[] = [];
        for (let i = 0; i < len; i++) {
          const rawPrice = Number(histObj.prices[i]);
          const rawTime = Number(histObj.times[i]);
          if (!Number.isFinite(rawPrice) || !Number.isFinite(rawTime)) continue;
          const { formattedPrice, lastDigit } = extractFormattedQuote(rawPrice, pipSize);
          ticks.push({
            symbol: histSymbol,
            price: rawPrice,
            formattedPrice,
            timestamp: rawTime,
            lastDigit,
            pipSize,
          });
        }
        if (ticks.length > 0) {
          this.tickHistoryListeners.forEach((listener) => listener(histSymbol, ticks));
        }
      }
    }

    if (msgType === 'tick' && payload.tick && typeof payload.tick === 'object') {
      const tickObj = payload.tick as {
        symbol?: string;
        quote?: number;
        epoch?: number;
        pip_size?: number;
        id?: string;
      };
      if (typeof tickObj.id === 'string') {
        this.activeTickSubId = tickObj.id;
      }
      if (typeof tickObj.quote === 'number' && typeof tickObj.symbol === 'string') {
        const pipSize = typeof tickObj.pip_size === 'number' ? tickObj.pip_size : 2;
        const { formattedPrice, lastDigit } = extractFormattedQuote(tickObj.quote, pipSize);
        const tick: DerivTick = {
          symbol: tickObj.symbol,
          price: tickObj.quote,
          formattedPrice,
          timestamp: typeof tickObj.epoch === 'number' ? tickObj.epoch : Math.floor(Date.now() / 1000),
          lastDigit,
          pipSize,
        };
        this.tickListeners.forEach((listener) => listener(tick));
      }
    }

    if (msgType === 'balance' && payload.balance && typeof payload.balance === 'object') {
      const balObj = payload.balance as {
        balance?: number;
        currency?: string;
        id?: string;
      };
      if (typeof balObj.id === 'string') {
        this.activeBalanceSubId = balObj.id;
      }
      if (typeof balObj.balance === 'number' && typeof balObj.currency === 'string') {
        if (this.currentAccount) {
          this.currentAccount = {
            ...this.currentAccount,
            balance: balObj.balance,
            currency: balObj.currency,
          };
        }
        this.balanceListeners.forEach((listener) =>
          listener(balObj.balance!, balObj.currency!)
        );
      }
    }

    if (
      msgType === 'proposal_open_contract' &&
      payload.proposal_open_contract &&
      typeof payload.proposal_open_contract === 'object'
    ) {
      const poc = payload.proposal_open_contract as {
        contract_id?: number;
        status?: string;
        profit?: number;
        sell_price?: number;
        payout?: number;
        buy_price?: number;
        is_sold?: number;
        id?: string;
      };
      if (typeof poc.contract_id === 'number') {
        if (typeof poc.id === 'string') {
          this.contractSubIds.set(poc.contract_id, poc.id);
        }
        const isSold = poc.is_sold === 1 || poc.status === 'won' || poc.status === 'lost';
        const status: DerivContractSettlement['status'] =
          poc.status === 'won' ? 'won' : poc.status === 'lost' ? 'lost' : 'open';
        const update: DerivContractSettlement = {
          contractId: poc.contract_id,
          status,
          profit: typeof poc.profit === 'number' ? poc.profit : 0,
          payout:
            status === 'won'
              ? typeof poc.sell_price === 'number'
                ? poc.sell_price
                : typeof poc.payout === 'number'
                  ? poc.payout
                  : 0
              : 0,
          buyPrice: typeof poc.buy_price === 'number' ? poc.buy_price : 0,
          isSold,
        };
        this.contractListeners.forEach((listener) => listener(update));

        if (isSold) {
          const subId = this.contractSubIds.get(poc.contract_id);
          if (subId && this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.contractSubIds.delete(poc.contract_id);
            this.ws.send(JSON.stringify({ forget: subId }));
          }
        }
      }
    }
  }

  private async send(payload: Record<string, unknown>, timeoutMs = 12000): Promise<Record<string, unknown>> {
    await this.connect();
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('Deriv WebSocket is not connected.');
    }

    const reqId = this.reqCounter++;
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.pending.delete(reqId);
        reject(new Error('Deriv API request timed out.'));
      }, timeoutMs);

      this.pending.set(reqId, { resolve, reject, timer });
      this.ws!.send(JSON.stringify({ ...payload, req_id: reqId }));
    });
  }

  private async sendTickSubscription(symbol: string): Promise<void> {
    if (this.activeTickSubId && this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        await this.send({ forget: this.activeTickSubId });
      } catch {
        // Safe to ignore if subscription already ended
      }
      this.activeTickSubId = null;
    }

    if (this.activeSymbol !== symbol) {
      return;
    }

    try {
      const res = await this.send({
        ticks_history: symbol,
        adjust_start_time: 1,
        count: 100,
        end: 'latest',
        style: 'ticks',
        subscribe: 1,
      });
      if (res.subscription && typeof res.subscription === 'object') {
        const sub = res.subscription as { id?: string };
        if (typeof sub.id === 'string') {
          this.activeTickSubId = sub.id;
        }
      }
    } catch {
      if (this.activeSymbol !== symbol) return;
      try {
        const res = await this.send({ ticks: symbol, subscribe: 1 });
        if (res.subscription && typeof res.subscription === 'object') {
          const sub = res.subscription as { id?: string };
          if (typeof sub.id === 'string') {
            this.activeTickSubId = sub.id;
          }
        }
      } catch {
        // Handled via connection error listeners
      }
    }
  }

  async subscribeTicks(symbol = 'R_100'): Promise<void> {
    const cleanSymbol = symbol.trim().toUpperCase() || 'R_100';
    this.activeSymbol = cleanSymbol;
    const wasOpen = this.ws !== null && this.ws.readyState === WebSocket.OPEN;
    await this.connect();
    if (wasOpen && this.activeSymbol === cleanSymbol) {
      await this.sendTickSubscription(cleanSymbol);
    }
  }

  async unsubscribeTicks(): Promise<void> {
    this.activeSymbol = null;
    if (this.activeTickSubId && this.ws && this.ws.readyState === WebSocket.OPEN) {
      const id = this.activeTickSubId;
      this.activeTickSubId = null;
      try {
        await this.send({ forget: id });
      } catch {
        // Ignore forget errors during teardown
      }
    }
  }

  async authorize(token: string): Promise<DerivAccount> {
    const trimmed = token.trim();
    if (!trimmed) {
      throw new Error('Please paste a valid Deriv API token.');
    }

    const res = await this.send({ authorize: trimmed });
    const auth = res.authorize as
      | {
          loginid?: string;
          currency?: string;
          balance?: number;
          is_virtual?: number;
          fullname?: string;
        }
      | undefined;

    if (!auth || typeof auth.loginid !== 'string') {
      throw new Error('Invalid authorization response from Deriv.');
    }

    const account: DerivAccount = {
      loginId: auth.loginid,
      currency: typeof auth.currency === 'string' ? auth.currency : 'USD',
      balance: typeof auth.balance === 'number' ? auth.balance : 0,
      isVirtual:
        auth.is_virtual === 1 || auth.loginid.toUpperCase().startsWith('VR'),
      fullName: typeof auth.fullname === 'string' ? auth.fullname : undefined,
    };

    this.activeToken = trimmed;
    this.currentAccount = account;

    // Subscribe to live balance updates for the authorized session
    try {
      if (this.activeBalanceSubId) {
        await this.send({ forget: this.activeBalanceSubId });
        this.activeBalanceSubId = null;
      }
      const balRes = await this.send({ balance: 1, subscribe: 1 });
      if (balRes.subscription && typeof balRes.subscription === 'object') {
        const sub = balRes.subscription as { id?: string };
        if (typeof sub.id === 'string') {
          this.activeBalanceSubId = sub.id;
        }
      }
    } catch {
      // Balance returned by authorize is still valid even if live subscription fails
    }

    return account;
  }

  async logoutAccount(): Promise<void> {
    this.activeToken = null;
    this.currentAccount = null;

    if (this.activeBalanceSubId && this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        await this.send({ forget: this.activeBalanceSubId });
      } catch {
        // Ignore forget failure
      }
      this.activeBalanceSubId = null;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        await this.send({ logout: 1 });
      } catch {
        // Ignore logout failure on public socket
      }
    }
  }

  async getProposal(params: {
    symbol: string;
    contractType: DerivDigitContractType;
    amount: number;
    duration: number;
    barrier?: number;
    currency?: string;
  }): Promise<DerivProposalResult> {
    const cleanSymbol = params.symbol.trim().toUpperCase();
    const cleanAmount = Number(params.amount);
    const cleanDuration = Math.max(1, Math.min(10, Math.floor(params.duration)));

    if (!cleanSymbol || !Number.isFinite(cleanAmount) || cleanAmount < 0.35) {
      throw new Error('Stake must be at least 0.35.');
    }

    const request: Record<string, unknown> = {
      proposal: 1,
      amount: cleanAmount,
      basis: 'stake',
      contract_type: params.contractType,
      currency: params.currency || this.currentAccount?.currency || 'USD',
      duration: cleanDuration,
      duration_unit: 't',
      symbol: cleanSymbol,
    };

    if (params.contractType === 'DIGITOVER' || params.contractType === 'DIGITUNDER') {
      const safeBarrier = Math.min(9, Math.max(0, Math.floor(params.barrier ?? 4)));
      request.barrier = String(safeBarrier);
    }

    const res = await this.send(request);
    const proposal = res.proposal as
      | {
          id?: string;
          ask_price?: number;
          payout?: number;
          spot?: number;
          display_value?: string;
          longcode?: string;
        }
      | undefined;

    if (!proposal || typeof proposal.id !== 'string') {
      throw new Error('Could not retrieve a contract quote from Deriv.');
    }

    return {
      id: proposal.id,
      askPrice: typeof proposal.ask_price === 'number' ? proposal.ask_price : cleanAmount,
      payout: typeof proposal.payout === 'number' ? proposal.payout : 0,
      spot: typeof proposal.spot === 'number' ? proposal.spot : 0,
      displayValue:
        typeof proposal.display_value === 'string'
          ? proposal.display_value
          : cleanAmount.toFixed(2),
      longcode: typeof proposal.longcode === 'string' ? proposal.longcode : '',
    };
  }

  async buyContract(params: {
    proposalId: string;
    maxPrice: number;
  }): Promise<DerivBuyResult> {
    if (!this.currentAccount) {
      throw new Error('Authorize a Deriv account before placing a trade.');
    }
    if (!params.proposalId) {
      throw new Error('Missing contract proposal ID.');
    }

    const res = await this.send({
      buy: params.proposalId,
      price: params.maxPrice,
    });

    const buy = res.buy as
      | {
          contract_id?: number;
          buy_price?: number;
          payout?: number;
          longcode?: string;
          transaction_id?: number;
          balance_after?: number;
        }
      | undefined;

    if (!buy || typeof buy.contract_id !== 'number') {
      throw new Error('Deriv did not return a confirmed contract ID.');
    }

    if (typeof buy.balance_after === 'number' && this.currentAccount) {
      this.currentAccount = {
        ...this.currentAccount,
        balance: buy.balance_after,
      };
      this.balanceListeners.forEach((listener) =>
        listener(buy.balance_after!, this.currentAccount!.currency)
      );
    }

    return {
      contractId: buy.contract_id,
      buyPrice: typeof buy.buy_price === 'number' ? buy.buy_price : params.maxPrice,
      payout: typeof buy.payout === 'number' ? buy.payout : 0,
      longcode: typeof buy.longcode === 'string' ? buy.longcode : '',
      transactionId:
        typeof buy.transaction_id === 'number' ? buy.transaction_id : undefined,
      balanceAfter:
        typeof buy.balance_after === 'number' ? buy.balance_after : undefined,
    };
  }

  async watchContract(contractId: number): Promise<void> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      const res = await this.send({
        proposal_open_contract: 1,
        contract_id: contractId,
        subscribe: 1,
      });
      if (res.subscription && typeof res.subscription === 'object') {
        const sub = res.subscription as { id?: string };
        if (typeof sub.id === 'string') {
          this.contractSubIds.set(contractId, sub.id);
        }
      }
    } catch {
      // Safe to ignore if subscription fails after contract expires
    }
  }

  disconnect(): void {
    this.intentionalClose = true;
    this.clearReconnect();
    this.stopPing();
    this.activeTickSubId = null;
    this.activeBalanceSubId = null;
    this.contractSubIds.clear();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.rejectAllPending('Disconnected by user.');
    this.setStatus('disconnected');
  }
}

export const derivApi = new DerivApiService();
