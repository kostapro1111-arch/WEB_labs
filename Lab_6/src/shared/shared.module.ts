import { Global, Module } from '@nestjs/common';
import {
  STORE_CONFIG,
  StoreConfigProvider,
} from './config/app-config.provider.js';
import {
  FEE_CALCULATOR,
  FeeCalculatorProvider,
} from './config/fee-calculator.provider.js';
import { SlugService } from './slug/slug.service.js';

/**
 * Спільний модуль. @Global() робить конфігурацію магазину доступною
 * у всьому застосунку, але feature-модулі все одно імпортують його явно.
 */
@Global()
@Module({
  providers: [SlugService, StoreConfigProvider, FeeCalculatorProvider],
  exports: [SlugService, STORE_CONFIG, FEE_CALCULATOR],
})
export class SharedModule {}
