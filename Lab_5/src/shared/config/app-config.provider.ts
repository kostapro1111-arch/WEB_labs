import type { Provider } from '@nestjs/common';

/** Токен ін'єкції конфігурації магазину. */
export const STORE_CONFIG = 'STORE_CONFIG';

export interface StoreConfig {
  storeName: string;
  defaultCurrency: string;
  taxPercent: number;
}

/** Custom provider за стратегією useValue: готовий статичний об'єкт. */
export const StoreConfigProvider: Provider = {
  provide: STORE_CONFIG,
  useValue: {
    storeName: 'Online Courses Store',
    defaultCurrency: 'UAH',
    taxPercent: 20,
  } satisfies StoreConfig,
};
