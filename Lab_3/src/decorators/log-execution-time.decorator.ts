/**
 * Фабрика декоратора методу: вимірює час виконання та виводить
 * [BENCHMARK] Метод <MethodName> виконано за <Time> ms.
 *
 * Підтримує і синхронні, і асинхронні (Promise) методи.
 */
export function LogExecutionTime() {
  return function (
    _target: object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor
  ): PropertyDescriptor {
    // 1. Зберігаємо посилання на оригінальний метод до його підміни
    const originalMethod = descriptor.value as (...args: unknown[]) => unknown;

    const report = (start: number): void => {
      const duration = (performance.now() - start).toFixed(2);
      console.log(`[BENCHMARK] Метод ${String(propertyKey)} виконано за ${duration} ms.`);
    };

    // 2. Підміняємо descriptor.value обгорткою
    descriptor.value = function (this: unknown, ...args: unknown[]): unknown {
      const start = performance.now();
      // 3. Викликаємо оригінал зі збереженням контексту this та аргументів
      const result = originalMethod.apply(this, args);

      if (result instanceof Promise) {
        return result.finally(() => report(start));
      }

      report(start);
      // 4. Повертаємо результат без змін
      return result;
    };

    return descriptor;
  };
}
