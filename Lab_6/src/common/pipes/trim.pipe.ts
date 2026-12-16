import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';

/**
 * Санітизація: видаляє пробіли на початку й у кінці всіх рядків.
 * Рядок -> .trim(); об'єкт і масив обходяться рекурсивно.
 * Не мутує вхідні дані — повертає очищену копію.
 */
@Injectable()
export class TrimPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    // Власні декоратори параметрів (custom) не чіпаємо
    if (metadata.type === 'custom') {
      return value;
    }
    return this.sanitize(value);
  }

  private sanitize(value: unknown): unknown {
    if (typeof value === 'string') {
      return value.trim();
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.sanitize(item));
    }
    if (this.isPlainObject(value)) {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, this.sanitize(item)]),
      );
    }
    return value; // числа, boolean, null, Date тощо — без змін
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const proto = Object.getPrototypeOf(value) as unknown;
    return proto === Object.prototype || proto === null;
  }
}
