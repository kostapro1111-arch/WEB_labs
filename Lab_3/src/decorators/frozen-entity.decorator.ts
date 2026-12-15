/**
 * Фабрика декоратора класу: заморожує конструктор і прототип,
 * унеможливлюючи додавання/підміну методів під час виконання
 * (runtime tamper protection).
 */
export function FrozenEntity() {
  // any[] у конструкторі потрібен, щоб підходили класи з будь-якими параметрами
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function <T extends new (...args: any[]) => object>(constructor: T): void {
    Object.freeze(constructor);
    Object.freeze(constructor.prototype);
  };
}
