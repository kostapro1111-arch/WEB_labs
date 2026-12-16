import { Global, Module } from '@nestjs/common';
import {
  STORE_CONFIG,
  StoreConfigProvider,
} from './config/app-config.provider.js';
import {
  FEE_CALCULATOR,
  FeeCalculatorProvider,
} from './config/fee-calculator.provider.js';
import { RequestIdService } from './request-id.service.js';
import { SlugService } from './slug/slug.service.js';

/**
 * Спільний модуль. @Global() робить конфігурацію магазину доступною
 * у всьому застосунку, але feature-модулі все одно імпортують його явно —
 * так видно залежності модуля.
 */
@Global()
@Module({
  providers: [
    SlugService,
    StoreConfigProvider,
    FeeCalculatorProvider,
    RequestIdService,
  ],
  exports: [
    SlugService,
    STORE_CONFIG,
    FEE_CALCULATOR,
    RequestIdService,
  ],
})
export class SharedModule {}
