import { BaseEntity, UpdateDto } from "../types";
import { IRepository } from "./repository.interface";

/**
 * Універсальний репозиторій в оперативній пам'яті.
 * Працює з будь-якою сутністю, що розширює BaseEntity.
 */
export class InMemoryRepository<T extends BaseEntity> implements IRepository<T> {
  protected items: Map<string, T> = new Map();

  create(item: T): T {
    if (this.items.has(item.id)) {
      throw new Error(`Сутність з id "${item.id}" вже існує`);
    }
    this.items.set(item.id, item);
    return item;
  }

  findById(id: string): T | null {
    return this.items.get(id) ?? null;
  }

  findAll(): T[] {
    return Array.from(this.items.values());
  }

  update(id: string, patch: UpdateDto<T>): T | null {
    const existing = this.items.get(id);
    if (!existing) {
      return null;
    }

    // Ігноруємо undefined-значення, щоб часткове оновлення не затирало поля
    const definedPatch = Object.fromEntries(
      Object.entries(patch).filter(([, value]) => value !== undefined)
    );

    // Створюємо копію зі збереженням прототипу (екземпляр лишається екземпляром класу)
    const updated = Object.assign(
      Object.create(Object.getPrototypeOf(existing) as object) as T,
      existing,
      definedPatch,
      {
        id: existing.id, // первинний ключ незмінний
        createdAt: existing.createdAt, // дата створення незмінна
        updatedAt: new Date(), // актуалізуємо час оновлення
      }
    );

    this.items.set(id, updated);
    return updated;
  }

  deleteById(id: string): boolean {
    return this.items.delete(id);
  }
}
