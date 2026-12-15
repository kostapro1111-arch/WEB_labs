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
