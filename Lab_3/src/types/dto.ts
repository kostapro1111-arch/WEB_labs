import { BaseEntity } from "./base.entity";
import { EntityStatus } from "./entity-status";

/** Системні поля, які формує сервер/БД і які клієнт передавати не повинен. */
type SystemFields = "id" | "createdAt" | "updatedAt";

/** Мінімальний контракт для сутностей, що можна показати в короткому вигляді. */
export interface Sellable extends BaseEntity {
  title: string;
  price: number;
}

/** Мінімальний контракт для сутностей зі статусом. */
export interface WithStatus {
  status: EntityStatus;
}

/** DTO створення: сутність без системних полів (Omit). */
export type CreateDto<T extends BaseEntity> = Omit<T, SystemFields>;

/** DTO оновлення: будь-яка підмножина змінюваних полів (Partial + Omit). */
export type UpdateDto<T extends BaseEntity> = Partial<CreateDto<T>>;

/** Легковажний витяг сутності: тільки id, title, price (Pick). */
export type EntitySummary<T extends Sellable> = Pick<T, "id" | "title" | "price">;

/** Словник аналітики: кількість сутностей за статусами (Record). */
export type EntityAnalytics<T extends WithStatus> = Record<T["status"], number>;
