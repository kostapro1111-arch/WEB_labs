/**
 * Базовий контракт для всіх сутностей предметної області.
 * Системні поля (id, createdAt, updatedAt) керуються сервером, а не клієнтом.
 */
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}
