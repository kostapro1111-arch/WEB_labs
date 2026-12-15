# Практична робота № 2

## Тема: Базові засоби системи типів TypeScript

**Виконав:** студент, **варіант 9** — *Онлайн-курси та підписки*

---

## Мета роботи

- Опанувати синтаксис та базові інструменти типізації TypeScript, налаштувати проєкт із суворим режимом компіляції (`tsconfig.json`).
- Змоделювати предметну область за допомогою примітивів, кортежів, псевдонімів типів та інтерфейсів.
- Застосувати об'єднання (`union`) та перетин (`intersection`) типів.
- Використати звуження типів, розпізнавані об'єднання (`discriminated unions`), користувацькі захисники типу (`type guards`) та вичерпну перевірку через `never`.

## Варіант 9

| Категорія магазину | Специфічні характеристики товару | Варіанти доставки |
|---|---|---|
| Онлайн-курси та підписки | `durationHours: number`, `difficultyLevel: 'beginner' \| 'intermediate' \| 'advanced'` | `'instant_access' \| 'gift_voucher'` |

## Структура проєкту

```text
practical-2/
├── package.json
├── tsconfig.json
├── .gitignore
├── README.md
└── src/
    ├── types.ts      # усі типи та інтерфейси (рівні 1–3)
    ├── catalog.ts    # createProduct, calculateLineTotal
    ├── orders.ts     # updateOrderStatus, validateCustomerInput
    ├── payments.ts   # type guard, maskCardNumber, processPayment
    └── index.ts      # точка входу, демонстрація
```

## Інструкція запуску

```bash
npm install
npm run build   # перевірка типів (tsc --noEmit), має завершитись без помилок
npm start       # tsx src/index.ts
```

Потрібен Node.js 18+.

---

## Хід виконання

### Ініціалізація проєкту

```bash
npm init -y
npm i -D typescript tsx @types/node
npx tsc --init
```

У `tsconfig.json` увімкнено `strict`, `noImplicitAny`, `strictNullChecks`, `noUncheckedIndexedAccess`, `target: ES2022`, `module` та `moduleResolution: NodeNext`. У `package.json` додано `"start": "tsx src/index.ts"`.

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUncheckedIndexedAccess": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "types": ["node"]
  },
  "include": ["src/**/*.ts"]
}
```

### Рівень 1. Моделювання сутностей (`src/types.ts`, `src/catalog.ts`)

- `EntityId = string | number` — union-тип ідентифікатора.
- `BaseProduct` має `readonly id`, необов'язкове `description?`, масив `tags` та `inStock`.
- `Product extends BaseProduct` додає поля варіанта 9: `durationHours` і `difficultyLevel`.
- `createProduct` повертає `Product` і перевіряє назву, ціну та тривалість.
- `calculateLineTotal(price, quantity, discountPercent = 0)` використовує дефолтний параметр і кидає `Error` при від'ємних ціні чи кількості.

### Рівень 2. Union, intersection, unknown (`src/types.ts`, `src/orders.ts`)

- `OrderStatus` — літеральний union; `DeliveryMethod = 'instant_access' | 'gift_voucher'` — за варіантом.
- `Order` побудовано перетином `{...} & TimestampMetadata`, поле `createdAt` — `readonly`.
- `updateOrderStatus` — чиста функція: повертає новий об'єкт через spread, оновлює `updatedAt`, забороняє перехід зі статусів `cancelled` та `delivered`.
- `validateCustomerInput(input: unknown)` звужує тип через `typeof`, для не-рядка кидає `TypeError`, перевіряє наявність `@` і повертає очищений (`trim`) рядок.

### Рівень 3. Discriminated Unions, Type Guards, never (`src/types.ts`, `src/payments.ts`)

- Три типи оплати зі спільним дискримінатором `type`: `card`, `cash`, `online_service`; `PaymentDetails` — їх union.
- `isCreditCardPayment(payment): payment is CreditCardPayment` — користувацький захисник типу.
- `maskCardNumber` викликає захисник і для карток повертає `**** **** **** 1234`, для інших — «Не вимагає маскування».
- `processPayment` використовує `switch (payment.type)`, а в `default` — `const _exhaustiveCheck: never = payment`. Якщо додати новий варіант у `PaymentDetails` і не обробити його, збірка завершиться помилкою компіляції.

---

## Вихідний код

### `src/types.ts`

```ts
// ===== Рівень 1: базові типи =====

export type EntityId = string | number;

export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export interface BaseProduct {
  readonly id: EntityId;
  title: string;
  price: number;
  description?: string;
  tags: string[];
  inStock: boolean;
}

// Варіант 9: Онлайн-курси та підписки
export interface Product extends BaseProduct {
  durationHours: number;
  difficultyLevel: DifficultyLevel;
}

// ===== Рівень 2: життєвий цикл замовлення =====

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

// Варіант 9: способи доставки
export type DeliveryMethod = "instant_access" | "gift_voucher";

export interface CartItem {
  product: Product;
  quantity: number;
}

export type TimestampMetadata = {
  readonly createdAt: Date;
  updatedAt: Date;
};

export type Order = {
  readonly orderId: string;
  customerEmail: string;
  items: CartItem[];
  status: OrderStatus;
  delivery: DeliveryMethod;
} & TimestampMetadata;

// ===== Рівень 3: способи оплати (Discriminated Union) =====

export type CreditCardPayment = {
  type: "card";
  cardNumber: string;
  cardHolder: string;
  cvv: string;
};

export type CashOnDeliveryPayment = {
  type: "cash";
  cashAmountToPay: number;
};

export type OnlineServicePayment = {
  type: "online_service";
  serviceName: "ApplePay" | "GooglePay";
  transactionRef: string;
};

export type PaymentDetails =
  | CreditCardPayment
  | CashOnDeliveryPayment
  | OnlineServicePayment;
```

### `src/catalog.ts`

```ts
import type { BaseProduct, Product } from "./types.js";

export type ProductInput = Omit<Product, "id"> & Partial<Pick<BaseProduct, "id">>;

let nextId = 1;

/** Створює товар із суворою типізацією та валідацією. */
export function createProduct(productData: ProductInput): Product {
  if (productData.title.trim() === "") {
    throw new Error("Назва товару не може бути порожньою");
  }
  if (!Number.isFinite(productData.price) || productData.price < 0) {
    throw new Error("Ціна не може бути від'ємною");
  }
  if (!Number.isFinite(productData.durationHours) || productData.durationHours <= 0) {
    throw new Error("Тривалість курсу має бути додатним числом годин");
  }
  return { ...productData, id: productData.id ?? nextId++ };
}

/** Вартість позиції з урахуванням знижки (за замовчуванням 0%). */
export function calculateLineTotal(
  price: number,
  quantity: number,
  discountPercent: number = 0,
): number {
  if (!Number.isFinite(price) || price < 0) {
    throw new Error("Ціна не може бути від'ємною");
  }
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error("Кількість має бути невід'ємним цілим числом");
  }
  if (discountPercent < 0 || discountPercent > 100) {
    throw new Error("Знижка має бути в межах 0–100%");
  }
  return price * quantity * (1 - discountPercent / 100);
}
```

### `src/orders.ts`

```ts
import type { Order, OrderStatus } from "./types.js";

const FINAL_STATUSES: readonly OrderStatus[] = ["cancelled", "delivered"];

/** Чиста функція: повертає новий незмінний об'єкт замовлення. */
export function updateOrderStatus(
  order: Order,
  newStatus: OrderStatus,
  now: Date = new Date(),
): Order {
  if (FINAL_STATUSES.includes(order.status)) {
    throw new Error(
      `Заборонено змінювати статус із '${order.status}' на '${newStatus}'`,
    );
  }
  return { ...order, status: newStatus, updatedAt: now };
}

/** Безпечна обробка невідомого входу (unknown + typeof narrowing). */
export function validateCustomerInput(input: unknown): string {
  if (typeof input !== "string") {
    throw new TypeError(`Очікувався рядок, отримано: ${typeof input}`);
  }
  const cleaned = input.trim();
  if (cleaned === "") {
    throw new Error("Email не може бути порожнім");
  }
  if (!cleaned.includes("@")) {
    throw new Error("Email має містити символ '@'");
  }
  return cleaned;
}
```

### `src/payments.ts`

```ts
import type { CreditCardPayment, PaymentDetails } from "./types.js";

/** Custom type guard. */
export function isCreditCardPayment(
  payment: PaymentDetails,
): payment is CreditCardPayment {
  return payment.type === "card";
}

export function maskCardNumber(payment: PaymentDetails): string {
  if (isCreditCardPayment(payment)) {
    const digits = payment.cardNumber.replace(/\s+/g, "");
    return `**** **** **** ${digits.slice(-4)}`;
  }
  return "Не вимагає маскування";
}

export function processPayment(payment: PaymentDetails, amount: number): string {
  switch (payment.type) {
    case "card":
      return `Успішно списано ${amount} грн з картки платника ${payment.cardHolder}.`;
    case "cash":
      return payment.cashAmountToPay > amount
        ? `Підготуйте решту: ${payment.cashAmountToPay - amount} грн (з ${payment.cashAmountToPay} грн).`
        : `Готівка при отриманні: рівно ${amount} грн.`;
    case "online_service":
      return `Авторизацію через ${payment.serviceName} підтверджено (ref: ${payment.transactionRef}).`;
    default: {
      const _exhaustiveCheck: never = payment;
      throw new Error(`Невідомий спосіб оплати: ${JSON.stringify(_exhaustiveCheck)}`);
    }
  }
}
```

### `src/index.ts`

```ts
import { calculateLineTotal, createProduct } from "./catalog.js";
import { updateOrderStatus, validateCustomerInput } from "./orders.js";
import { maskCardNumber, processPayment } from "./payments.js";
import type { CartItem, Order, PaymentDetails } from "./types.js";

console.log("=== СИСТЕМА ОБРОБКИ ЗАМОВЛЕНЬ (E-COMMERCE CORE) ===\n");

// --- Каталог ---
console.log("[Каталог товарів]");
const course1 = createProduct({
  title: "TypeScript для бекенду",
  price: 2500,
  description: "Курс про сувору типізацію у NestJS",
  tags: ["typescript", "backend"],
  inStock: true,
  durationHours: 40,
  difficultyLevel: "intermediate",
});
const course2 = createProduct({
  title: "Основи Git та GitHub",
  price: 800,
  tags: ["git"],
  inStock: true,
  durationHours: 8,
  difficultyLevel: "beginner",
});
for (const p of [course1, course2]) {
  console.log(`- Створено товар #${p.id}: [${p.title}] - ${p.price} грн (В наявності: ${p.inStock ? "так" : "ні"})`);
  console.log(`  Специфікації: Тривалість: ${p.durationHours} год., Рівень: ${p.difficultyLevel}`);
}

// --- Кошик ---
console.log("\n[Формування кошика]");
const items: CartItem[] = [
  { product: course1, quantity: 1 },
  { product: course2, quantity: 2 },
];
let total = 0;
items.forEach((item, i) => {
  const line = calculateLineTotal(item.product.price, item.quantity);
  total += line;
  console.log(`${i + 1}. ${item.product.title} x ${item.quantity} = ${line} грн`);
});
console.log(`Загальна вартість замовлення: ${total} грн`);

// --- Замовлення ---
console.log("\n[Створення замовлення]");
const created = new Date("2026-09-09T18:30:00.000Z");
let order: Order = {
  orderId: "ord-98214-abc",
  customerEmail: validateCustomerInput("  student@example.com "),
  items,
  status: "pending",
  delivery: "instant_access",
  createdAt: created,
  updatedAt: created,
};
console.log(`Замовлення ID: ${order.orderId}`);
console.log(`Клієнт: ${order.customerEmail}`);
console.log(`Доставка: ${order.delivery}`);
console.log(`Початковий статус: ${order.status}`);
console.log(`Час створення: ${order.createdAt.toISOString()}`);

// --- Життєвий цикл ---
console.log("\n[Зміна життєвого циклу]");
const steps: Array<["processing" | "shipped" | "delivered", string]> = [
  ["processing", "2026-09-09T18:31:15.000Z"],
  ["shipped", "2026-09-09T18:35:40.000Z"],
  ["delivered", "2026-09-09T18:40:00.000Z"],
];
for (const [status, ts] of steps) {
  const prev = order.status;
  order = updateOrderStatus(order, status, new Date(ts));
  console.log(`Оновлення статусу: ${prev} -> ${order.status} (Оновлено: ${order.updatedAt.toISOString()})`);
}

// --- Захист від некоректних переходів та даних ---
console.log("\n[Перевірки помилок]");
const attempts: Array<[string, () => unknown]> = [
  ["Зміна статусу delivered -> pending", () => updateOrderStatus(order, "pending")],
  ["Від'ємна кількість", () => calculateLineTotal(100, -1)],
  ["Від'ємна ціна", () => calculateLineTotal(-5, 1)],
  ["Email без '@'", () => validateCustomerInput("not-an-email")],
  ["Email не рядок (число)", () => validateCustomerInput(42)],
];
for (const [label, fn] of attempts) {
  try {
    fn();
    console.log(`${label}: помилку не викинуто (!)`);
  } catch (e) {
    console.log(`${label}: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`);
  }
}

// --- Оплата ---
console.log("\n[Процесинг платежу]");
const payments: PaymentDetails[] = [
  { type: "card", cardNumber: "4111 1111 1111 8821", cardHolder: "John Doe", cvv: "123" },
  { type: "cash", cashAmountToPay: 50000 },
  { type: "online_service", serviceName: "ApplePay", transactionRef: "AP-7781-XZ" },
];
for (const pay of payments) {
  console.log(`Метод оплати: ${pay.type}`);
  console.log(`Маскування: ${maskCardNumber(pay)}`);
  console.log(`Результат: ${processPayment(pay, total)}\n`);
}
```

---

## Результат роботи програми

Перевірка типів `npm run build` завершилась без помилок. Вивід `npm start`:

```text
=== СИСТЕМА ОБРОБКИ ЗАМОВЛЕНЬ (E-COMMERCE CORE) ===

[Каталог товарів]
- Створено товар #1: [TypeScript для бекенду] - 2500 грн (В наявності: так)
  Специфікації: Тривалість: 40 год., Рівень: intermediate
- Створено товар #2: [Основи Git та GitHub] - 800 грн (В наявності: так)
  Специфікації: Тривалість: 8 год., Рівень: beginner

[Формування кошика]
1. TypeScript для бекенду x 1 = 2500 грн
2. Основи Git та GitHub x 2 = 1600 грн
Загальна вартість замовлення: 4100 грн

[Створення замовлення]
Замовлення ID: ord-98214-abc
Клієнт: student@example.com
Доставка: instant_access
Початковий статус: pending
Час створення: 2026-09-09T18:30:00.000Z

[Зміна життєвого циклу]
Оновлення статусу: pending -> processing (Оновлено: 2026-09-09T18:31:15.000Z)
Оновлення статусу: processing -> shipped (Оновлено: 2026-09-09T18:35:40.000Z)
Оновлення статусу: shipped -> delivered (Оновлено: 2026-09-09T18:40:00.000Z)

[Перевірки помилок]
Зміна статусу delivered -> pending: Error: Заборонено змінювати статус із 'delivered' на 'pending'
Від'ємна кількість: Error: Кількість має бути невід'ємним цілим числом
Від'ємна ціна: Error: Ціна не може бути від'ємною
Email без '@': Error: Email має містити символ '@'
Email не рядок (число): TypeError: Очікувався рядок, отримано: number

[Процесинг платежу]
Метод оплати: card
Маскування: **** **** **** 8821
Результат: Успішно списано 4100 грн з картки платника John Doe.

Метод оплати: cash
Маскування: Не вимагає маскування
Результат: Підготуйте решту: 45900 грн (з 50000 грн).

Метод оплати: online_service
Маскування: Не вимагає маскування
Результат: Авторизацію через ApplePay підтверджено (ref: AP-7781-XZ).
```

### Скриншоти

> Додайте власні скриншоти після запуску на своєму комп'ютері (папка `screenshots/`):
>
> 1. `npm run build` — компіляція без помилок.
> 2. `npm start` — повний вивід програми.
>
> `![Компіляція без помилок](screenshots/build.png)`
> `![Вивід програми](screenshots/start.png)`

---

## Відповіді на контрольні питання

1. **TypeScript vs JavaScript.** TypeScript — статично типізована надмножина JavaScript. Типи перевіряються на етапі компіляції, а під час транспіляції стираються (*type erasure*): у результуючому `.js` їх немає, тож у runtime вони не діють.
2. **`strict: true`.** Вмикає набір суворих перевірок. `noImplicitAny` забороняє змінні й параметри з неявним типом `any`; `strictNullChecks` робить `null` та `undefined` окремими типами, які не можна присвоїти іншим без явної перевірки.
3. **`any` vs `unknown`.** `any` вимикає перевірку типів і дозволяє будь-які операції. `unknown` приймає будь-яке значення, але перед використанням вимагає звуження (`typeof`, `in`, guard), тому безпечніший.
4. **Tuple vs `Array<T>`.** Кортеж має фіксовану довжину і власний тип на кожній позиції (`[lat: number, lng: number]`), масив — довільну довжину та однорідний тип елементів.
5. **Union vs intersection.** Union (`A | B`) — значення має один із типів (напр. `OrderStatus`). Intersection (`A & B`) — значення має всі властивості обох типів (напр. `Order = {...} & TimestampMetadata`).
6. **Discriminated union.** Union об'єктних типів зі спільним літеральним полем-дискримінатором (`type`), за значенням якого компілятор однозначно звужує тип у `switch`/`if`.
7. **Type guard.** Функція, що звужує тип у місці виклику. Синтаксис: `function isX(v: A): v is X { ... }`; якщо повертає `true`, компілятор вважає `v` типом `X`.
8. **`never` у `default`.** Присвоєння `const _exhaustiveCheck: never = payment` компілюється лише тоді, коли всі варіанти union оброблені. Після додавання нового варіанта без відповідного `case` виникає помилка компіляції, тож забутий кейс не потрапить у runtime.

---

## Висновки

У роботі створено типізоване ядро інтернет-магазину онлайн-курсів (варіант 9) у суворому режимі TypeScript без використання `any`. Застосовано union, intersection, кортежі в теорії та `unknown` для безпечної валідації входу, discriminated unions, користувацький type guard та вичерпну перевірку через `never`. Проєкт проходить `tsc --noEmit` без помилок і виконується командою `npm start`.
