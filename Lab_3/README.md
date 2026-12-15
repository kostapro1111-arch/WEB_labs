# Практична робота № 3

## Тема: Узагальнення, декоратори та утиліти типів TypeScript

| | |
|---|---|
| **Студент** | Кочмар Константин |
| **Група** | КН41 |
| **Варіант** | 9 — Онлайн-курси та підписки |
| **Сутність** | `CourseEntity` |
| **Ключові поля** | `title`, `price`, `durationHours`, `difficultyLevel` |
| **Виконано рівні** | 1 (базовий), 2 (утилітарні типи та DTO), 3 (декоратори, barrel files) |

---

## Мета роботи

Опанувати generics, утилітарні типи (`Partial`, `Required`, `Pick`, `Omit`, `Record`) та декоратори TypeScript; спроєктувати патерн Generic Repository та універсальну обгортку `ApiResponse<T>`; організувати модульну структуру через barrel files.

## Опис проєкту

Модуль універсального сервісного шару та репозиторію в оперативній пам'яті (In-Memory Generic Repository & Service Layer) для предметної області **«Онлайн-курси та підписки»**.

Що реалізовано:

- **Рівень 1.** Базові generic-типи `BaseEntity`, `ApiResponse<TData>`, контракт `IRepository<T extends BaseEntity>` та клас `InMemoryRepository<T extends BaseEntity>` (зберігання у `Map<string, T>`).
- **Рівень 2.** Enum `EntityStatus`, поле `status` у сутності, типи `CreateDto<T>` (`Omit`), `UpdateDto<T>` (`Partial` + `Omit`), `EntitySummary<T>` (`Pick`), `EntityAnalytics<T>` (`Record`), метод `update(id, patch)`, що зберігає `id` і оновлює `updatedAt`.
- **Рівень 3.** Декоратор методу `@LogExecutionTime()`, декоратор класу `@FrozenEntity()`, предметний репозиторій `CourseRepository`, barrel files (`index.ts` у кожному підкаталозі) та інтеграційна демонстрація в `src/index.ts`.

## Структура проєкту

```text
practical-3/
├── docs/screenshots/          # скриншоти для звіту
├── src/
│   ├── decorators/
│   │   ├── frozen-entity.decorator.ts
│   │   ├── log-execution-time.decorator.ts
│   │   └── index.ts           # barrel file
│   ├── repositories/
│   │   ├── course.repository.ts
│   │   ├── in-memory.repository.ts
│   │   ├── repository.interface.ts
│   │   └── index.ts           # barrel file
│   ├── types/
│   │   ├── api-response.ts
│   │   ├── base.entity.ts
│   │   ├── course.entity.ts
│   │   ├── dto.ts
│   │   ├── entity-status.ts
│   │   └── index.ts           # barrel file
│   └── index.ts               # точка входу (демонстрація)
├── package.json
├── tsconfig.json
└── README.md
```

![Структура проєкту](docs/screenshots/01-project-structure.png)

## Інструкція запуску

Потрібні Node.js 18+ та npm.

```bash
# 1. Клонувати репозиторій і перейти в папку практичної
git clone <URL-вашого-репозиторію>
cd <папка-репозиторію>/practical-3

# 2. Встановити залежності (typescript, tsx, @types/node)
npm install

# 3. Перевірити типи (має завершитись без помилок)
npm run typecheck

# 4. Запустити програму
npm start

# (опційно) зібрати в JavaScript у каталог dist/
npm run build
```

Проєкт було ініціалізовано так:

```bash
npm init -y
npm install --save-dev typescript tsx @types/node
```

## Конфігурація компілятора

У `tsconfig.json` увімкнено суворий режим та прапорці метапрограмування:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "NodeNext",
    "types": ["node"],
    "rootDir": "src",
    "outDir": "dist",

    "strict": true,
    "noImplicitAny": true,
    "noImplicitOverride": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "esModuleInterop": true,
    "skipLibCheck": true,

    "experimentalDecorators": true,
    "emitDecoratorMetadata": true
  },
  "include": ["src/**/*.ts"]
}
```

> Прапорець `emitDecoratorMetadata` увімкнено згідно з вимогами завдання. Запускач `tsx` (esbuild) не генерує метадані декораторів, а ось `tsc` генерує; для цієї роботи метадані не використовуються.

---

## Реалізація

### Рівень 1. Generic-типи та Generic In-Memory Repository

**`src/types/base.entity.ts`**

```typescript
/**
 * Базовий контракт для всіх сутностей предметної області.
 * Системні поля (id, createdAt, updatedAt) керуються сервером, а не клієнтом.
 */
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}
```

**`src/types/api-response.ts`**

```typescript
/**
 * Універсальна обгортка відповіді API.
 * TData — тип корисного навантаження (data).
 */
export interface ApiResponse<TData> {
  success: boolean;
  data: TData;
  timestamp: Date;
  meta?: Record<string, unknown>;
}

/** Фабрика успішної відповіді: виводить TData з переданих даних. */
export function createApiResponse<TData>(
  data: TData,
  meta?: Record<string, unknown>
): ApiResponse<TData> {
  return {
    success: true,
    data,
    timestamp: new Date(),
    ...(meta !== undefined && { meta }),
  };
}
```

**`src/repositories/repository.interface.ts`**

```typescript
import { BaseEntity, UpdateDto } from "../types";

/** Контракт універсального репозиторію. */
export interface IRepository<T extends BaseEntity> {
  create(item: T): T;
  findById(id: string): T | null;
  findAll(): T[];
  update(id: string, patch: UpdateDto<T>): T | null;
  deleteById(id: string): boolean;
}
```

**`src/repositories/in-memory.repository.ts`**

```typescript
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
```


Ключові рішення:

- `InMemoryRepository<T extends BaseEntity>` працює з будь-якою сутністю, що має `id`, `createdAt`, `updatedAt` — це і є обмеження типу (`extends`).
- Сховище — `Map<string, T>`: пошук, вставка й видалення за `id` працюють за O(1).
- `create` кидає помилку при дублюванні `id`, `findById` повертає `null`, якщо сутності немає.

### Рівень 2. Utility Types та DTO

**`src/types/entity-status.ts`**

```typescript
/** Статус життєвого циклу сутності. */
export enum EntityStatus {
  Active = "ACTIVE",
  Archived = "ARCHIVED",
  Draft = "DRAFT",
}
```

**`src/types/dto.ts`**

```typescript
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
```

**`src/types/course.entity.ts`**

```typescript
import { randomUUID } from "crypto";
import { FrozenEntity } from "../decorators";
import { BaseEntity } from "./base.entity";
import { CreateDto, Sellable, WithStatus } from "./dto";
import { EntityStatus } from "./entity-status";

/** Рівень складності курсу. */
export enum DifficultyLevel {
  Beginner = "BEGINNER",
  Intermediate = "INTERMEDIATE",
  Advanced = "ADVANCED",
}

/**
 * Сутність варіанта 9: «Онлайн-курси та підписки».
 * Клас «заморожується» декоратором @FrozenEntity() — після оголошення
 * до нього неможливо додати або підмінити методи під час виконання.
 */
@FrozenEntity()
export class CourseEntity implements BaseEntity, Sellable, WithStatus {
  readonly id: string;
  readonly createdAt: Date;
  updatedAt: Date;

  title: string;
  price: number;
  durationHours: number;
  difficultyLevel: DifficultyLevel;
  status: EntityStatus;

  constructor(dto: CreateDto<CourseEntity>) {
    const now = new Date();
    this.id = randomUUID();
    this.createdAt = now;
    this.updatedAt = now;

    this.title = dto.title;
    this.price = dto.price;
    this.durationHours = dto.durationHours;
    this.difficultyLevel = dto.difficultyLevel;
    this.status = dto.status;
  }
}
```


Перетворення типів для `CourseEntity`:

| Тип | Утиліта | Результат для `CourseEntity` |
|---|---|---|
| `CreateDto<CourseEntity>` | `Omit<T, "id" \| "createdAt" \| "updatedAt">` | `title`, `price`, `durationHours`, `difficultyLevel`, `status` |
| `UpdateDto<CourseEntity>` | `Partial<CreateDto<T>>` | ті самі поля, але всі необов'язкові |
| `EntitySummary<CourseEntity>` | `Pick<T, "id" \| "title" \| "price">` | `id`, `title`, `price` |
| `EntityAnalytics<CourseEntity>` | `Record<T["status"], number>` | `{ ACTIVE: number; ARCHIVED: number; DRAFT: number }` |

Метод `update(id, patch)` у `InMemoryRepository`:

- ігнорує поля зі значенням `undefined` (часткове оновлення не затирає дані);
- гарантує незмінність `id` та `createdAt` навіть при спробі обійти типи;
- встановлює `updatedAt = new Date()`;
- повертає `null`, якщо сутність не знайдено;
- створює нову копію зі збереженням прототипу, тому об'єкт лишається екземпляром `CourseEntity`.

### Рівень 3. Декоратори, предметний репозиторій, barrel files

**`src/decorators/log-execution-time.decorator.ts`**

```typescript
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
```

**`src/decorators/frozen-entity.decorator.ts`**

```typescript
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
```

**`src/repositories/course.repository.ts`**

```typescript
import { LogExecutionTime } from "../decorators";
import {
  CourseEntity,
  CreateDto,
  EntityAnalytics,
  EntityStatus,
  EntitySummary,
  UpdateDto,
} from "../types";
import { InMemoryRepository } from "./in-memory.repository";

/**
 * Предметний репозиторій курсів (варіант 9).
 * Методи create, update, findAll профілюються декоратором @LogExecutionTime().
 */
export class CourseRepository extends InMemoryRepository<CourseEntity> {
  @LogExecutionTime()
  override create(item: CourseEntity): CourseEntity {
    return super.create(item);
  }

  @LogExecutionTime()
  override update(id: string, patch: UpdateDto<CourseEntity>): CourseEntity | null {
    return super.update(id, patch);
  }

  @LogExecutionTime()
  override findAll(): CourseEntity[] {
    return super.findAll();
  }

  /** Створення курсу з DTO: id та дати формує сам CourseEntity. */
  createFromDto(dto: CreateDto<CourseEntity>): CourseEntity {
    return this.create(new CourseEntity(dto));
  }

  /** Лічильник курсів за статусами (Record<EntityStatus, number>). */
  countByStatus(): EntityAnalytics<CourseEntity> {
    const counters: EntityAnalytics<CourseEntity> = {
      [EntityStatus.Active]: 0,
      [EntityStatus.Archived]: 0,
      [EntityStatus.Draft]: 0,
    };
    for (const course of this.items.values()) {
      counters[course.status] += 1;
    }
    return counters;
  }

  /** Легковажні витяги курсів (Pick: id, title, price). */
  findAllSummaries(): EntitySummary<CourseEntity>[] {
    return Array.from(this.items.values(), ({ id, title, price }) => ({ id, title, price }));
  }
}
```


Як це працює:

- `@LogExecutionTime()` — фабрика декоратора методу. Зберігає `descriptor.value` (оригінал), підміняє його обгорткою, що вимірює час через `performance.now()`, викликає оригінал через `apply(this, args)`, виводить `[BENCHMARK] Метод <name> виконано за <time> ms.` і повертає результат. Додатково підтримано `Promise`-методи.
- `@FrozenEntity()` — фабрика декоратора класу. Викликає `Object.freeze()` на конструкторі та `prototype`, тому під час виконання неможливо додати або підмінити метод класу.
- `CourseRepository` успадковує `InMemoryRepository<CourseEntity>`, а методи `create`, `update`, `findAll` позначені `@LogExecutionTime()`. Метод `createFromDto(dto)` будує `CourseEntity` із `CreateDto`, тож `id` та дати формує сутність, а не клієнт.

**Barrel files:**

```typescript
// src/types/index.ts
export * from "./base.entity";
export * from "./api-response";
export * from "./entity-status";
export * from "./dto";
export * from "./course.entity";

// src/repositories/index.ts
export * from "./repository.interface";
export * from "./in-memory.repository";
export * from "./course.repository";

// src/decorators/index.ts
export * from "./log-execution-time.decorator";
export * from "./frozen-entity.decorator";
```

**Точка входу `src/index.ts`:**

**`src/index.ts`**

```typescript
import { CourseRepository } from "./repositories";
import {
  ApiResponse,
  CourseEntity,
  CreateDto,
  DifficultyLevel,
  EntityStatus,
  UpdateDto,
  createApiResponse,
} from "./types";

console.log("=== ІНІЦІАЛІЗАЦІЯ GENERIC SERVICE LAYER ===\n");

const repository = new CourseRepository();

// --- 1. Створення сутностей через CreateDto<CourseEntity> ---
const newCourses: CreateDto<CourseEntity>[] = [
  {
    title: "TypeScript з нуля до NestJS",
    price: 1999,
    durationHours: 40,
    difficultyLevel: DifficultyLevel.Beginner,
    status: EntityStatus.Active,
  },
  {
    title: "Node.js: просунуті патерни",
    price: 2999,
    durationHours: 32,
    difficultyLevel: DifficultyLevel.Advanced,
    status: EntityStatus.Active,
  },
  {
    title: "Основи Git та GitHub",
    price: 499,
    durationHours: 8,
    difficultyLevel: DifficultyLevel.Beginner,
    status: EntityStatus.Archived,
  },
];

const created: CourseEntity[] = [];
for (const dto of newCourses) {
  const course = repository.createFromDto(dto);
  created.push(course);
  console.log(
    `- Створено сутність ID: ${course.id} | Статус: ${course.status} | Назва: ${course.title}\n`
  );
}

// --- 2. Часткове оновлення через UpdateDto<CourseEntity> ---
const target = created[0];
const patch: UpdateDto<CourseEntity> = { price: 1499 };
const updated = repository.update(target.id, patch);
if (updated) {
  console.log(
    `- Оновлено сутність ID: ${updated.id} | Актуалізовано ціну (${target.price} -> ${updated.price}) та updatedAt.\n`
  );
}

// Перевірка надійності: id не можна змінити навіть примусово (обхід типів)
const hacked = repository.update(target.id, {
  id: "hacked-id",
  price: 1499,
} as unknown as UpdateDto<CourseEntity>);
console.log(
  `- Спроба підміни id через update: id ${hacked?.id === target.id ? "залишився незмінним" : "ЗМІНЕНО (помилка!)"}\n`
);

// Оновлення неіснуючої сутності повертає null
console.log(`- Оновлення неіснуючого id повертає: ${repository.update("no-such-id", { price: 1 })}\n`);

// --- 3. Отримання всіх сутностей ---
const all = repository.findAll();
console.log(`Отримано сутностей у репозиторії: ${all.length}\n`);

// --- 4. Статистика статусів (Record<EntityStatus, number>) ---
console.log("=== СТАТИСТИКА СТАТУСІВ (RECORD) ===");
console.log(JSON.stringify(repository.countByStatus(), null, 2));

// --- 5. Легковажні витяги (Pick<T, 'id' | 'title' | 'price'>) ---
console.log("\n=== КОРОТКІ ВИТЯГИ (PICK: id, title, price) ===");
console.log(JSON.stringify(repository.findAllSummaries(), null, 2));

// --- 6. Захист від модифікації (@FrozenEntity) ---
console.log("\n=== ЗАХИСТ КЛАСУ (@FrozenEntity) ===");
try {
  (CourseEntity.prototype as unknown as Record<string, unknown>).hack = () => "hacked";
  console.log("ПОМИЛКА: прототип вдалося змінити!");
} catch (error) {
  console.log(`Спробу додати метод у прототип заблоковано: ${(error as Error).constructor.name}`);
}
console.log(`Object.isFrozen(CourseEntity): ${Object.isFrozen(CourseEntity)}`);
console.log(`Object.isFrozen(CourseEntity.prototype): ${Object.isFrozen(CourseEntity.prototype)}`);

// --- 7. Стандартизована відповідь API (ApiResponse<CourseEntity>) ---
const finalCourse = repository.findById(target.id);
const response: ApiResponse<CourseEntity | null> = createApiResponse(finalCourse, {
  totalCount: all.length,
  version: "1.0.0",
});

console.log("\n=== СТАНДАРТИЗОВАНА ВІДПОВІДЬ API (GENERIC API RESPONSE) ===");
console.log(JSON.stringify(response, null, 2));
```


---

## Результат роботи

### Перевірка компіляції (відсутність помилок)

```bash
npm run typecheck
```

![Компіляція без помилок](docs/screenshots/02-typecheck-no-errors.png)

### Запуск програми

```bash
npm start
```

![Створення, оновлення, пошук](docs/screenshots/03-run-crud.png)

![Record та Pick](docs/screenshots/04-run-record-pick.png)

![FrozenEntity та ApiResponse](docs/screenshots/05-run-frozen-api-response.png)

Повний текстовий вивід програми:

```text
=== ІНІЦІАЛІЗАЦІЯ GENERIC SERVICE LAYER ===

[BENCHMARK] Метод create виконано за 0.05 ms.
- Створено сутність ID: 9770e3f8-ac25-4808-b186-f358883985fe | Статус: ACTIVE | Назва: TypeScript з нуля до NestJS

[BENCHMARK] Метод create виконано за 0.00 ms.
- Створено сутність ID: 5ef05db6-c591-4715-b681-55eaabccc787 | Статус: ACTIVE | Назва: Node.js: просунуті патерни

[BENCHMARK] Метод create виконано за 0.00 ms.
- Створено сутність ID: 8af96100-4fbd-4d97-bc67-704cb20d033b | Статус: ARCHIVED | Назва: Основи Git та GitHub

[BENCHMARK] Метод update виконано за 0.10 ms.
- Оновлено сутність ID: 9770e3f8-ac25-4808-b186-f358883985fe | Актуалізовано ціну (1999 -> 1499) та updatedAt.

[BENCHMARK] Метод update виконано за 0.02 ms.
- Спроба підміни id через update: id залишився незмінним

[BENCHMARK] Метод update виконано за 0.00 ms.
- Оновлення неіснуючого id повертає: null

[BENCHMARK] Метод findAll виконано за 0.03 ms.
Отримано сутностей у репозиторії: 3

=== СТАТИСТИКА СТАТУСІВ (RECORD) ===
{
  "ACTIVE": 2,
  "ARCHIVED": 1,
  "DRAFT": 0
}

=== КОРОТКІ ВИТЯГИ (PICK: id, title, price) ===
[
  {
    "id": "9770e3f8-ac25-4808-b186-f358883985fe",
    "title": "TypeScript з нуля до NestJS",
    "price": 1499
  },
  {
    "id": "5ef05db6-c591-4715-b681-55eaabccc787",
    "title": "Node.js: просунуті патерни",
    "price": 2999
  },
  {
    "id": "8af96100-4fbd-4d97-bc67-704cb20d033b",
    "title": "Основи Git та GitHub",
    "price": 499
  }
]

=== ЗАХИСТ КЛАСУ (@FrozenEntity) ===
Спробу додати метод у прототип заблоковано: TypeError
Object.isFrozen(CourseEntity): true
Object.isFrozen(CourseEntity.prototype): true

=== СТАНДАРТИЗОВАНА ВІДПОВІДЬ API (GENERIC API RESPONSE) ===
{
  "success": true,
  "data": {
    "id": "9770e3f8-ac25-4808-b186-f358883985fe",
    "createdAt": "2026-12-15T17:18:40.040Z",
    "updatedAt": "2026-12-15T17:18:40.042Z",
    "title": "TypeScript з нуля до NestJS",
    "price": 1499,
    "durationHours": 40,
    "difficultyLevel": "BEGINNER",
    "status": "ACTIVE"
  },
  "timestamp": "2026-12-15T17:18:40.042Z",
  "meta": {
    "totalCount": 3,
    "version": "1.0.0"
  }
}
```

---

## Відповіді на контрольні питання

**1. Що таке параметри типу (generics) у TypeScript? Яку проблему вони вирішують порівняно з `any` або `unknown`?**

Generics — це параметризовані типи: функція, інтерфейс або клас оголошується з «заглушкою» `T`, яка конкретизується при використанні (`Array<number>`, `ApiResponse<CourseEntity>`). `any` вимикає перевірку типів, а `unknown` змушує щоразу звужувати тип вручну. Generics зберігають зв'язок між типом входу та виходу: `findById` у `InMemoryRepository<CourseEntity>` повертає саме `CourseEntity | null`, а не `any`, тож компілятор знає про всі поля, а помилки ловляться на етапі компіляції.

**2. Як працює обмеження узагальнень (type constraints) за допомогою `extends`? Приклад.**

`T extends X` обмежує допустимі типи: підставити можна лише тип, сумісний з `X`. Тоді всередині generic-коду доступні члени `X`. Приклад із роботи: `class InMemoryRepository<T extends BaseEntity>` — завдяки обмеженню в коді можна безпечно звертатися до `item.id`. Спроба створити `InMemoryRepository<string>` не скомпілюється, бо `string` не має полів `BaseEntity`.

**3. Різниця між `Omit<T, K>` та `Pick<T, K>`. Практичні сценарії.**

`Pick<T, K>` залишає тільки перелічені ключі, `Omit<T, K>` видаляє перелічені й залишає решту. Використовувати `Omit` зручно, коли треба «все, крім кількох полів» — наприклад, `CreateDto` без `id`, `createdAt`, `updatedAt`. `Pick` зручний, коли потрібно «тільки кілька полів» — наприклад, `EntitySummary` (`id`, `title`, `price`) для списків, де не потрібні повні дані. Перевага `Omit`: нові поля сутності автоматично потрапляють у DTO; `Pick` — навпаки, залишається стабільним.

**4. Для чого `Partial<T>`? Чому він фундаментальний для DTO оновлення (PATCH)?**

`Partial<T>` робить усі властивості необов'язковими. У PATCH-запиті клієнт надсилає лише ті поля, які змінюються, тому `UpdateDto = Partial<CreateDto<T>>` дозволяє передати довільну підмножину полів (наприклад, лише `{ price: 1499 }`), не дублюючи опис типу вручну. Разом із `Omit` це гарантує, що системні поля змінити через DTO неможливо.

**5. Як працює `Record<K, V>`? Які типи можна передавати як `K`?**

`Record<K, V>` будує тип об'єкта, ключі якого належать `K`, а значення — `V` (`{ [P in K]: V }`). Як `K` допустимі типи, що є підтипами `string | number | symbol`: `string`, `number`, `symbol`, літеральні типи та їх об'єднання (union), а також enum-типи. Якщо `K` — скінченний union (як `EntityStatus`), компілятор вимагатиме наявності всіх ключів, тому `Record<EntityStatus, number>` не дозволить забути жоден статус.

**6. Що таке декоратор у TypeScript? Які параметри `tsconfig.json` потрібні для експериментальних декораторів?**

Декоратор — це функція, що додає метадані або змінює поведінку класу, методу, властивості чи параметра (у NestJS: `@Controller()`, `@Injectable()`, `@Get()`). Для класичних (експериментальних) декораторів у `compilerOptions` потрібно ввімкнути `"experimentalDecorators": true`, а для емісії метаданих типів (потрібно NestJS для dependency injection) — `"emitDecoratorMetadata": true`.

**7. Що таке `PropertyDescriptor` у декораторі методу? Як через `descriptor.value` підмінити виконання методу?**

`PropertyDescriptor` — об'єкт, що описує властивість (`value`, `writable`, `enumerable`, `configurable`). Для методу `descriptor.value` містить саму функцію. Щоб перехопити виклик, декоратор зберігає оригінал (`const originalMethod = descriptor.value`), записує в `descriptor.value` нову функцію-обгортку, яка виконує додаткову логіку (наприклад, вимір часу), викликає `originalMethod.apply(this, args)` і повертає результат. Саме так працює `@LogExecutionTime()`.

**8. Що таке Barrel File? Які переваги при масштабуванні?**

Barrel file — це `index.ts` у каталозі, що реекспортує публічні елементи модуля (`export * from "./..."`). Переваги: короткі імпорти (`import { CourseRepository } from "./repositories"` замість шляху до конкретного файлу); внутрішню структуру каталогу можна змінювати, не чіпаючи клієнтський код; чітко видно публічний API модуля, а імпорти не розростаються при додаванні нових файлів.

---

## Висновки

У межах роботи було реалізовано типізований Generic Repository для сутності `CourseEntity` (варіант 9) із повним набором операцій CRUD, DTO-типи на основі `Omit`/`Partial`/`Pick`/`Record`, універсальну обгортку `ApiResponse<T>`, декоратори `@LogExecutionTime()` та `@FrozenEntity()` і модульну структуру на barrel files. Проєкт компілюється в суворому режимі без помилок, а програма демонструє створення, часткове оновлення, підрахунок статистики за статусами та формування стандартизованої API-відповіді. Виконано всі три рівні завдання.
