import { Injectable, Logger, Scope } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

/**
 * Експериментальний провайдер зі Scope.REQUEST:
 * для кожного HTTP-запиту контейнер створює НОВИЙ екземпляр.
 */
@Injectable({ scope: Scope.REQUEST })
export class RequestIdService {
  /** Скільки екземплярів створено з моменту старту застосунку. */
  private static instancesCreated = 0;

  private readonly logger = new Logger(RequestIdService.name);

  readonly requestId: string = randomUUID().slice(0, 8);
  readonly instanceNumber: number = ++RequestIdService.instancesCreated;

  constructor() {
    this.logger.log(
      `Створено екземпляр #${this.instanceNumber} (requestId=${this.requestId})`,
    );
  }
}
