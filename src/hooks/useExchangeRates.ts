import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchLiveExchangeRates,
  getCurrencySymbol,
} from '../services/exchangeRates';
import { localWorklogStorage } from '../services/storage';
import type { CachedExchangeRates } from '../types/worklog';

const STALE_AFTER_MS = 6 * 60 * 60 * 1000; // 6 hours

export interface ConversionTarget {
  code: string;
  symbol: string;
  rate: number | undefined;
}

export function useExchangeRates(
  baseCurrency: string,
  secondaryCurrencies: string[],
  showConversions: boolean,
  useManualRates: boolean,
  manualRates: Record<string, number>
) {
  const normalizedBase = (baseCurrency || 'CZK').trim().toUpperCase();

  const [cache, setCache] = useState<CachedExchangeRates | null>(() =>
    localWorklogStorage.loadFxCache()
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const fresh = await fetchLiveExchangeRates(normalizedBase);
      setCache(fresh);
      localWorklogStorage.saveFxCache(fresh);
      return true;
    } catch {
      setError('Не вдалося оновити курс.');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [normalizedBase]);

  useEffect(() => {
    if (!showConversions || useManualRates) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    const isSameBase = cache?.base === normalizedBase;
    const isFresh =
      isSameBase && cache ? Date.now() - cache.updatedAt < STALE_AFTER_MS : false;

    if (!isFresh) {
      void refresh();
    }
    // Intentionally trigger only on base/mode changes to avoid repeat polling
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalizedBase, showConversions, useManualRates]);

  const effectiveTargets: ConversionTarget[] = useMemo(() => {
    const uniqueCodes = Array.from(
      new Set(
        secondaryCurrencies
          .map((c) => c.trim().toUpperCase())
          .filter((c) => c && c !== normalizedBase)
      )
    );

    const liveRates = cache?.base === normalizedBase ? cache.rates : undefined;

    return uniqueCodes.map((code) => ({
      code,
      symbol: getCurrencySymbol(code),
      rate: useManualRates ? manualRates[code] : liveRates?.[code],
    }));
  }, [secondaryCurrencies, normalizedBase, cache, useManualRates, manualRates]);

  const hasAnyRate = effectiveTargets.some(
    (t) => typeof t.rate === 'number' && t.rate > 0
  );

  const updatedAt = cache?.base === normalizedBase ? cache.updatedAt : null;

  return {
    targets: effectiveTargets,
    liveRates: cache?.base === normalizedBase ? cache.rates : undefined,
    hasAnyRate,
    updatedAt,
    isLoading,
    error,
    refresh,
  };
}
