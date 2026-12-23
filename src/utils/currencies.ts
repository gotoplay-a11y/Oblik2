export interface CurrencyPreset {
  code: string;
  symbol: string;
  label: string;
}

export const CURRENCY_PRESETS: CurrencyPreset[] = [
  { code: 'CZK', symbol: 'Kč', label: 'Чеська крона' },
  { code: 'EUR', symbol: '€', label: 'Євро' },
  { code: 'USD', symbol: '$', label: 'Долар США' },
  { code: 'UAH', symbol: '₴', label: 'Українська гривня' },
  { code: 'PLN', symbol: 'zł', label: 'Польський злотий' },
];
