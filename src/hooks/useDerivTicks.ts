import { useCallback, useEffect, useMemo, useState } from 'react';
import { derivApi } from '../services/derivApi';
import {
  DerivConnectionStatus,
  DerivTick,
  TickDirection,
} from '../types/trading';

const MAX_HISTORY = 100;

export interface UseDerivTicksResult {
  symbol: string;
  setSymbol: (nextSymbol: string) => void;
  wsStatus: DerivConnectionStatus;
  currentTick: DerivTick | null;
  previousTick: DerivTick | null;
  direction: TickDirection;
  lastDigit: number | null;
  history: DerivTick[];
  digitCounts: number[];
  digitPercentages: number[];
}

export function useDerivTicks(defaultSymbol = 'R_100'): UseDerivTicksResult {
  const [symbol, setSymbolState] = useState(defaultSymbol);
  const [wsStatus, setWsStatus] = useState<DerivConnectionStatus>(derivApi.getStatus());
  const [history, setHistory] = useState<DerivTick[]>([]);

  const setSymbol = useCallback((nextSymbol: string) => {
    const clean = nextSymbol.trim().toUpperCase() || 'R_100';
    setSymbolState((prev) => {
      if (prev === clean) return prev;
      setHistory([]);
      return clean;
    });
  }, []);

  useEffect(() => {
    const unsubscribeStatus = derivApi.onStatusChange((status) => {
      setWsStatus(status);
    });

    const unsubscribeHistory = derivApi.onTickHistory((histSymbol, incoming) => {
      if (histSymbol !== symbol || incoming.length === 0) return;
      setHistory((prev) => {
        const lastIncoming = incoming[incoming.length - 1];
        const newerLive = prev.filter(
          (t) =>
            t.symbol === symbol &&
            (t.timestamp > lastIncoming.timestamp ||
              (t.timestamp === lastIncoming.timestamp && t.price !== lastIncoming.price))
        );
        const merged = [...incoming, ...newerLive];
        return merged.length > MAX_HISTORY
          ? merged.slice(merged.length - MAX_HISTORY)
          : merged;
      });
    });

    const unsubscribeTicks = derivApi.onTick((tick) => {
      if (tick.symbol !== symbol) return;
      setHistory((prev) => {
        const last = prev.length > 0 ? prev[prev.length - 1] : null;
        if (last && last.timestamp === tick.timestamp && last.price === tick.price) {
          return prev;
        }
        const next = [...prev, tick];
        return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
      });
    });

    void derivApi.subscribeTicks(symbol).catch(() => {
      // Status listener handles error state
    });

    return () => {
      unsubscribeStatus();
      unsubscribeHistory();
      unsubscribeTicks();
    };
  }, [symbol]);

  const currentTick = history.length > 0 ? history[history.length - 1] : null;
  const previousTick = history.length > 1 ? history[history.length - 2] : null;

  const direction: TickDirection = useMemo(() => {
    if (!currentTick || !previousTick) return 'flat';
    if (currentTick.price > previousTick.price) return 'up';
    if (currentTick.price < previousTick.price) return 'down';
    return 'flat';
  }, [currentTick, previousTick]);

  const { digitCounts, digitPercentages } = useMemo(() => {
    const counts = new Array<number>(10).fill(0);
    for (const tick of history) {
      if (tick.lastDigit >= 0 && tick.lastDigit <= 9) {
        counts[tick.lastDigit] += 1;
      }
    }
    const total = history.length;
    const percentages = counts.map((count) =>
      total > 0 ? (count / total) * 100 : 0
    );
    return { digitCounts: counts, digitPercentages: percentages };
  }, [history]);

  return {
    symbol,
    setSymbol,
    wsStatus,
    currentTick,
    previousTick,
    direction,
    lastDigit: currentTick ? currentTick.lastDigit : null,
    history,
    digitCounts,
    digitPercentages,
  };
}
