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
