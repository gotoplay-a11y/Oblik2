import type { CachedExchangeRates } from '../types/worklog';

const PRIMARY_FX_URL = (base: string) =>
  `https://open.er-api.com/v6/latest/${encodeURIComponent(base.toUpperCase())}`;

const FALLBACK_FX_URL = (base: string) =>
  `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${encodeURIComponent(
    base.toLowerCase()
  )}.json`;

export async function fetchLiveExchangeRates(
  baseCurrency: string
): Promise<CachedExchangeRates> {
  const base = baseCurrency.trim().toUpperCase() || 'CZK';

  // Primary: open.er-api.com (includes UAH, USD, EUR, CZK, PLN with CORS)
  try {
    const res = await fetch(PRIMARY_FX_URL(base));
    if (res.ok) {
      const data = (await res.json()) as {
        result?: string;
        rates?: Record<string, number>;
      };
      if (data && data.result === 'success' && data.rates) {
        const normalized: Record<string, number> = {};
        for (const [k, v] of Object.entries(data.rates)) {
          if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
            normalized[k.toUpperCase()] = v;
          }
        }
        if (Object.keys(normalized).length > 0) {
          return {
            base,
            rates: normalized,
            updatedAt: Date.now(),
          };
        }
      }
    }
  } catch {
    // Fall through to secondary endpoint
  }

  // Fallback: jsDelivr community currency API
  const res = await fetch(FALLBACK_FX_URL(base));
  if (!res.ok) {
    throw new Error('Не вдалося завантажити курси валют.');
  }
  const data = (await res.json()) as Record<string, unknown>;
  const rawRates = data[base.toLowerCase()];
  if (!rawRates || typeof rawRates !== 'object') {
    throw new Error('Некоректна відповідь сервісу курсів валют.');
  }

  const normalized: Record<string, number> = {};
  for (const [k, v] of Object.entries(rawRates as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      normalized[k.toUpperCase()] = v;
    }
  }

  if (Object.keys(normalized).length === 0) {
    throw new Error('Не вдалося розпізнати курси валют.');
  }

  return {
    base,
    rates: normalized,
    updatedAt: Date.now(),
  };
}

export function getCurrencySymbol(code: string): string {
  const upper = code.toUpperCase();
  if (upper === 'CZK') return 'Kč';
  if (upper === 'UAH') return '₴';
  if (upper === 'USD') return '$';
  if (upper === 'EUR') return '€';
  if (upper === 'PLN') return 'zł';
  return upper;
}

export function convertAmount(
  amount: number,
  rate: number | undefined
): number | null {
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
    return null;
  }
  return Math.round(amount * rate * 100) / 100;
}

export function formatConvertedLine(
  amount: number,
  targets: { code: string; symbol: string; rate: number | undefined }[]
): { code: string; text: string }[] {
  const results: { code: string; text: string }[] = [];
  for (const t of targets) {
    const converted = convertAmount(amount, t.rate);
    if (converted === null) continue;
    const formatted = new Intl.NumberFormat('uk-UA', {
      minimumFractionDigits: converted < 100 && converted % 1 !== 0 ? 2 : 0,
      maximumFractionDigits: converted < 100 ? 2 : 0,
    }).format(converted);
    results.push({ code: t.code, text: `${formatted} ${t.symbol}` });
  }
  return results;
}
