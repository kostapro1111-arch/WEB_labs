import type { Provider } from '@nestjs/common';
import { STORE_CONFIG } from './app-config.provider.js';
import type { StoreConfig } from './app-config.provider.js';

/** Токен ін'єкції калькулятора податку/комісії. */
export const FEE_CALCULATOR = 'FEE_CALCULATOR';

export interface FeeCalculator {
  calculateTax(amount: number): number;
}

/**
 * Custom provider за стратегією useFactory.
 * Фабрика отримує STORE_CONFIG з IoC-контейнера через масив inject
 * і повертає об'єкт із методом calculateTax().
 */
export const FeeCalculatorProvider: Provider = {
  provide: FEE_CALCULATOR,
  useFactory: (config: StoreConfig): FeeCalculator => ({
    // округлення до копійок (2 знаки після коми)
    calculateTax: (amount: number): number =>
      Math.round(amount * (config.taxPercent / 100) * 100) / 100,
  }),
  inject: [STORE_CONFIG],
};
