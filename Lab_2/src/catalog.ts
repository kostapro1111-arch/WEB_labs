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
