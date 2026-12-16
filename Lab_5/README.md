# Практична робота № 5

## Тема: Модульна архітектура та ін'єкція залежностей у NestJS

| | |
|---|---|
| **Студент** | Кочмар Константин |
| **Група** | КН41 |
| **Варіант** | 9 — Онлайн-курси та підписки |
| **Feature Module** | `CoursesModule` (`CourseEntity`, `CoursesService`) |
| **Виконано рівні** | 1 (feature + shared модулі), 2 (міжмодульна взаємодія, custom providers), 3 (lifecycle hooks, scope, тестування) |

---

## Мета роботи

Опанувати модульну архітектуру NestJS (feature та shared модулі), обмін сервісами між модулями через `imports`/`exports`, кастомні провайдери (`useValue`, `useFactory`, токени та `@Inject()`), хук життєвого циклу `OnModuleInit` і області видимості провайдерів (scope).

## Опис проєкту

Проєкт із практичної № 4 реорганізовано з одного кореневого модуля в **три ізольовані модулі**:

| Модуль | Призначення | Що експортує |
|---|---|---|
| `CoursesModule` | каталог курсів (CRUD з практичної № 4, тепер зі `slug`) | `CoursesService` |
| `OrdersModule` | створення замовлень; перевіряє наявність курсу та бере його ціну з каталогу | — |
| `SharedModule` | спільні утиліти й конфігурація | `SlugService`, `STORE_CONFIG`, `FEE_CALCULATOR`, `RequestIdService` |

Кореневий `AppModule` тепер містить лише `imports: [CoursesModule, SharedModule, OrdersModule]`.

Граф залежностей:

```mermaid
graph TD
    App[AppModule] --> Courses[CoursesModule]
    App --> Orders[OrdersModule]
    App --> Shared[SharedModule]
    Courses -->|imports| Shared
    Orders -->|imports| Courses
    Orders -->|imports| Shared
    Shared -.exports.-> Slug[SlugService]
    Shared -.exports.-> Cfg["STORE_CONFIG (useValue)"]
    Shared -.exports.-> Fee["FEE_CALCULATOR (useFactory)"]
    Shared -.exports.-> Req["RequestIdService (Scope.REQUEST)"]
    Courses -.exports.-> CS[CoursesService]
```

Ендпоінти:

| Метод | Маршрут | Опис |
|---|---|---|
| `GET` | `/courses?search=&limit=` | список курсів (із практичної № 4) |
| `GET` | `/courses/:id` | один курс |
| `POST` | `/courses` | створення курсу; `slug` генерується автоматично |
| `PATCH` | `/courses/:id` | часткове оновлення (при зміні `title` оновлюється `slug`) |
| `DELETE` | `/courses/:id` | видалення |
| `POST` | `/orders` | створення замовлення (`productId`, `quantity`, `customerEmail`) |
| `GET` | `/orders` | список оформлених замовлень |

## Технічне забезпечення

- Node.js **20.11+** (актуальний NestJS 12 не підтримує Node 18) та npm
- NestJS 12, TypeScript, ESM-модулі (тому імпорти мають суфікс `.js`)
- VS Code + розширення **REST Client** (`requests.http`) або `curl`/Postman
- Git

## Структура проєкту

```text
Lab_5/
├── src/
│   ├── courses/
│   │   ├── dto/
│   │   │   ├── create-course.dto.ts
│   │   │   └── update-course.dto.ts
│   │   ├── entities/
│   │   │   └── course.entity.ts
│   │   ├── courses.controller.ts
│   │   ├── courses.module.ts
│   │   └── courses.service.ts
│   ├── orders/
│   │   ├── dto/
│   │   │   └── create-order.dto.ts
│   │   ├── entities/
│   │   │   └── order.entity.ts
│   │   ├── orders.controller.ts
│   │   ├── orders.module.ts
│   │   ├── orders.service.ts
│   │   └── orders.service.spec.ts
│   ├── shared/
│   │   ├── config/
│   │   │   ├── app-config.provider.ts
│   │   │   └── fee-calculator.provider.ts
│   │   ├── slug/
│   │   │   ├── slug.service.ts
│   │   │   └── slug.service.spec.ts
│   │   ├── request-id.service.ts
│   │   └── shared.module.ts
│   ├── app.module.ts
│   └── main.ts
├── test/
│   └── modules.e2e-spec.ts
├── requests.http
├── package.json
└── README.md
```

## Інструкція запуску

```bash
# 1. Клонувати репозиторій і перейти в папку практичної
git clone <URL-вашого-репозиторію>
cd <папка-репозиторію>/Lab_5

# 2. Встановити залежності
npm install

# 3. Запустити сервер (з автоперезапуском)
npm run start:dev
# сервер доступний за адресою http://localhost:3000

# 4. У VS Code відкрити requests.http і натискати "Send Request"

# Додатково
npm run build      # компіляція в dist/
npm test           # unit-тести
npm run test:e2e   # наскрізні тести взаємодії модулів
npm run lint       # лінтер
```

## Хід виконання (команди CLI)

```bash
# Рівень 1: модулі та спільний сервіс
npx @nestjs/cli g mo courses
npx @nestjs/cli g mo shared
npx @nestjs/cli g s shared/slug --no-spec

# Рівень 2: модуль замовлень
npx @nestjs/cli g mo orders
npx @nestjs/cli g s orders --no-spec
npx @nestjs/cli g co orders --no-spec
```

CLI автоматично зареєстрував згенеровані класи у відповідних модулях. Далі `CoursesController` і `CoursesService` перенесено з `AppModule` у `CoursesModule`.

---

## Реалізація

### Кореневий модуль

**`src/app.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { CoursesModule } from './courses/courses.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { SharedModule } from './shared/shared.module.js';

/** Кореневий модуль містить лише імпорти feature- та shared-модулів. */
@Module({
  imports: [CoursesModule, SharedModule, OrdersModule],
})
export class AppModule {}
```


### Shared Module (Рівні 1–3)

**`src/shared/shared.module.ts`**

```typescript
import { Global, Module } from '@nestjs/common';
import {
  STORE_CONFIG,
  StoreConfigProvider,
} from './config/app-config.provider.js';
import {
  FEE_CALCULATOR,
  FeeCalculatorProvider,
} from './config/fee-calculator.provider.js';
import { RequestIdService } from './request-id.service.js';
import { SlugService } from './slug/slug.service.js';

/**
 * Спільний модуль. @Global() робить конфігурацію магазину доступною
 * у всьому застосунку, але feature-модулі все одно імпортують його явно —
 * так видно залежності модуля.
 */
@Global()
@Module({
  providers: [
    SlugService,
    StoreConfigProvider,
    FeeCalculatorProvider,
    RequestIdService,
  ],
  exports: [
    SlugService,
    STORE_CONFIG,
    FEE_CALCULATOR,
    RequestIdService,
  ],
})
export class SharedModule {}
```

**`src/shared/slug/slug.service.ts`**

```typescript
import { Injectable } from '@nestjs/common';

/** Транслітерація українського алфавіту (спрощено за правилами КМУ 2010). */
const UA_TO_LATIN: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh',
  з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia',
  // літери, поширені в російських назвах
  ё: 'e', ы: 'y', э: 'e', ъ: '',
};

@Injectable()
export class SlugService {
  /**
   * "Pro Laptop 16" -> "pro-laptop-16"
   * "Основи Git та GitHub" -> "osnovy-git-ta-github"
   */
  generateSlug(title: string): string {
    // кожна кирилична літера замінюється на латинський відповідник
    const transliterated = title
      .toLowerCase()
      .replace(/[\u0400-\u04FF]/g, (char) => UA_TO_LATIN[char] ?? '');

    return transliterated
      .replace(/[ʼ’'`]/g, '') // апострофи видаляються
      .replace(/[^a-z0-9]+/g, '-') // усе, крім латиниці й цифр -> дефіс
      .replace(/^-+|-+$/g, ''); // обрізаємо дефіси по краях
  }
}
```

**`src/shared/config/app-config.provider.ts`**

```typescript
import type { Provider } from '@nestjs/common';

/** Токен ін'єкції конфігурації магазину. */
export const STORE_CONFIG = 'STORE_CONFIG';

export interface StoreConfig {
  storeName: string;
  defaultCurrency: string;
  taxPercent: number;
}

/** Custom provider за стратегією useValue: готовий статичний об'єкт. */
export const StoreConfigProvider: Provider = {
  provide: STORE_CONFIG,
  useValue: {
    storeName: 'Online Courses Store',
    defaultCurrency: 'UAH',
    taxPercent: 20,
  } satisfies StoreConfig,
};
```

**`src/shared/config/fee-calculator.provider.ts`**

```typescript
import type { Provider } from '@nestjs/common';
import { STORE_CONFIG } from './app-config.provider.js';
import type { StoreConfig } from './app-config.provider.js';

/** Токен ін'єкції калькулятора податку/комісії. */
export const FEE_CALCULATOR = 'FEE_CALCULATOR';

export interface FeeCalculator {
  calculateTax(amount: number): number;
}

/**
 * Custom provider за стратегією useFactory.
 * Фабрика отримує STORE_CONFIG з IoC-контейнера через масив inject
 * і повертає об'єкт із методом calculateTax().
 */
export const FeeCalculatorProvider: Provider = {
  provide: FEE_CALCULATOR,
  useFactory: (config: StoreConfig): FeeCalculator => ({
    // округлення до копійок (2 знаки після коми)
    calculateTax: (amount: number): number =>
      Math.round(amount * (config.taxPercent / 100) * 100) / 100,
  }),
  inject: [STORE_CONFIG],
};
```

**`src/shared/request-id.service.ts`**

```typescript
import { Injectable, Logger, Scope } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

/**
 * Експериментальний провайдер зі Scope.REQUEST:
 * для кожного HTTP-запиту контейнер створює НОВИЙ екземпляр.
 */
@Injectable({ scope: Scope.REQUEST })
export class RequestIdService {
  /** Скільки екземплярів створено з моменту старту застосунку. */
  private static instancesCreated = 0;

  private readonly logger = new Logger(RequestIdService.name);

  readonly requestId: string = randomUUID().slice(0, 8);
  readonly instanceNumber: number = ++RequestIdService.instancesCreated;

  constructor() {
    this.logger.log(
      `Створено екземпляр #${this.instanceNumber} (requestId=${this.requestId})`,
    );
  }
}
```


Ключові рішення:

- `SlugService.generateSlug()` транслітерує кирилицю, замінює все, крім латиниці й цифр, на дефіс, переводить у нижній регістр і обрізає дефіси по краях: `"Pro Laptop 16"` → `"pro-laptop-16"`, `"Основи Git та GitHub"` → `"osnovy-git-ta-github"`.
- `STORE_CONFIG` — провайдер за стратегією **`useValue`** (готовий об'єкт конфігурації під рядковим токеном).
- `FEE_CALCULATOR` — провайдер за стратегією **`useFactory`**: фабрика через `inject: [STORE_CONFIG]` отримує конфігурацію та повертає об'єкт із методом `calculateTax()`. Податок округлюється до копійок.
- У `exports` вказано токени `STORE_CONFIG` і `FEE_CALCULATOR`; без цього інші модулі не змогли б їх отримати (інкапсуляція провайдерів).
- `@Global()` робить конфігурацію доступною в усьому застосунку, але feature-модулі все одно імпортують `SharedModule` явно — так залежності модуля видно в коді.

### Courses Module (Feature Module)

**`src/courses/courses.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { SharedModule } from '../shared/shared.module.js';
import { CoursesController } from './courses.controller.js';
import { CoursesService } from './courses.service.js';

@Module({
  imports: [SharedModule], // потрібен SlugService
  controllers: [CoursesController],
  providers: [CoursesService],
  exports: [CoursesService], // OrdersModule отримає доступ до каталогу
})
export class CoursesModule {}
```

**`src/courses/entities/course.entity.ts`**

```typescript
/** Рівень складності курсу. */
export enum DifficultyLevel {
  Beginner = 'beginner',
  Intermediate = 'intermediate',
  Advanced = 'advanced',
}

/** Сутність варіанта 9: онлайн-курс. */
export class CourseEntity {
  id: string;
  /** Автоматично генерується SlugService із title. */
  slug: string;
  title: string;
  price: number;
  durationHours: number;
  difficultyLevel: DifficultyLevel;
  instructor: string;
}
```

**`src/courses/dto/create-course.dto.ts`**

```typescript
import { DifficultyLevel } from '../entities/course.entity.js';

/** Контракт створення курсу: усі поля обов'язкові. */
export class CreateCourseDto {
  readonly title: string;
  readonly price: number;
  readonly durationHours: number;
  readonly difficultyLevel: DifficultyLevel;
  readonly instructor: string;
}
```

**`src/courses/dto/update-course.dto.ts`**

```typescript
import { DifficultyLevel } from '../entities/course.entity.js';

/** Контракт часткового оновлення курсу: усі поля необов'язкові. */
export class UpdateCourseDto {
  readonly title?: string;
  readonly price?: number;
  readonly durationHours?: number;
  readonly difficultyLevel?: DifficultyLevel;
  readonly instructor?: string;
}
```

**`src/courses/courses.service.ts`**

```typescript
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { SlugService } from '../shared/slug/slug.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CourseEntity, DifficultyLevel } from './entities/course.entity.js';

/** Поля, які дозволено змінювати через PATCH (id та slug напряму не змінюються). */
const UPDATABLE_FIELDS = [
  'title',
  'price',
  'durationHours',
  'difficultyLevel',
  'instructor',
] as const;

/** Початкові тестові дані, що завантажуються в onModuleInit(). */
const SEED_COURSES: Array<Omit<CourseEntity, 'slug'>> = [
  {
    id: 'course-1',
    title: 'TypeScript з нуля до NestJS',
    price: 1999,
    durationHours: 40,
    difficultyLevel: DifficultyLevel.Beginner,
    instructor: 'Олена Коваленко',
  },
  {
    id: 'course-2',
    title: 'Node.js: просунуті патерни',
    price: 2999,
    durationHours: 32,
    difficultyLevel: DifficultyLevel.Advanced,
    instructor: 'Андрій Шевченко',
  },
];

@Injectable()
export class CoursesService implements OnModuleInit {
  private readonly logger = new Logger(CoursesService.name);

  /** In-memory сховище; наповнюється в onModuleInit(). */
  private items: CourseEntity[] = [];

  // Constructor injection: SlugService надходить із SharedModule
  constructor(private readonly slugService: SlugService) {}

  /** Lifecycle hook: викликається, коли залежності модуля розв'язано. */
  onModuleInit(): void {
    for (const seed of SEED_COURSES) {
      this.items.push({
        ...seed,
        slug: this.slugService.generateSlug(seed.title),
      });
    }
    this.logger.log(
      'Ініціалізація модуля завершена. Завантажено початкові тестові дані.',
    );
  }

  /** Усі курси з необов'язковим пошуком за назвою та обмеженням кількості. */
  findAll(search?: string, limit?: string): CourseEntity[] {
    let result = this.items;

    if (search) {
      const needle = search.toLowerCase();
      result = result.filter((c) => c.title.toLowerCase().includes(needle));
    }

    if (limit !== undefined) {
      const max = Number(limit);
      if (!Number.isInteger(max) || max < 0) {
        throw new BadRequestException(
          'Параметр limit має бути невід’ємним цілим числом',
        );
      }
      result = result.slice(0, max);
    }

    return result;
  }

  /** Використовується також OrdersService (міжмодульна взаємодія). */
  findOne(id: string): CourseEntity {
    const course = this.items.find((c) => c.id === id);
    if (!course) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return course;
  }

  create(dto: CreateCourseDto): CourseEntity {
    this.assertCreatePayload(dto);

    const course: CourseEntity = {
      id: randomUUID(),
      slug: this.slugService.generateSlug(dto.title),
      title: dto.title,
      price: dto.price,
      durationHours: dto.durationHours,
      difficultyLevel: dto.difficultyLevel,
      instructor: dto.instructor,
    };
    this.items.push(course);
    return course;
  }

  update(id: string, dto: UpdateCourseDto): CourseEntity {
    const course = this.findOne(id);

    // Оновлюємо лише передані поля з білого списку (id змінити неможливо)
    const patch: Partial<CourseEntity> = {};
    for (const field of UPDATABLE_FIELDS) {
      if (dto[field] !== undefined) {
        Object.assign(patch, { [field]: dto[field] });
      }
    }
    this.assertValidFields(patch);

    Object.assign(course, patch);
    // Slug залежить від назви, тож при зміні title перегенеровуємо його
    if (patch.title !== undefined) {
      course.slug = this.slugService.generateSlug(course.title);
    }
    return course;
  }

  remove(id: string): void {
    const course = this.findOne(id); // кине 404, якщо немає
    this.items = this.items.filter((c) => c.id !== course.id);
  }

  /** Усі п'ять полів обов'язкові при створенні. */
  private assertCreatePayload(dto: CreateCourseDto): void {
    const missing = UPDATABLE_FIELDS.filter(
      (field) => dto?.[field] === undefined || dto[field] === null,
    );
    if (missing.length > 0) {
      throw new BadRequestException(
        `Відсутні обов’язкові поля: ${missing.join(', ')}`,
      );
    }
    this.assertValidFields(dto);
  }

  /** Перевірка типів і діапазонів тих полів, що передані. */
  private assertValidFields(data: Partial<CourseEntity>): void {
    const errors: string[] = [];

    if (data.title !== undefined && !this.isNonEmptyString(data.title)) {
      errors.push('title має бути непорожнім рядком');
    } else if (
      data.title !== undefined &&
      this.slugService.generateSlug(data.title) === ''
    ) {
      errors.push('title має містити хоча б одну літеру або цифру');
    }
    if (data.instructor !== undefined && !this.isNonEmptyString(data.instructor)) {
      errors.push('instructor має бути непорожнім рядком');
    }
    if (
      data.price !== undefined &&
      !(typeof data.price === 'number' && Number.isFinite(data.price) && data.price >= 0)
    ) {
      errors.push('price має бути невід’ємним числом');
    }
    if (
      data.durationHours !== undefined &&
      !(
        typeof data.durationHours === 'number' &&
        Number.isFinite(data.durationHours) &&
        data.durationHours > 0
      )
    ) {
      errors.push('durationHours має бути додатним числом');
    }
    if (
      data.difficultyLevel !== undefined &&
      !Object.values(DifficultyLevel).includes(data.difficultyLevel)
    ) {
      errors.push(
        `difficultyLevel має бути одним зі значень: ${Object.values(DifficultyLevel).join(', ')}`,
      );
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
  }

  private isNonEmptyString(value: unknown): boolean {
    return typeof value === 'string' && value.trim().length > 0;
  }
}
```

**`src/courses/courses.controller.ts`**

```typescript
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { RequestIdService } from '../shared/request-id.service.js';
import { CoursesService } from './courses.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CourseEntity } from './entities/course.entity.js';

@Controller('courses')
export class CoursesController {
  private readonly logger = new Logger(CoursesController.name);

  constructor(
    private readonly coursesService: CoursesService,
    // Scope.REQUEST: контролер також стає request-scoped (новий екземпляр на запит)
    private readonly requestIdService: RequestIdService,
  ) {}

  @Get()
  @Header('X-API-Version', '1.0')
  @Header('X-Service-Status', 'operational')
  findAll(
    @Res({ passthrough: true }) res: Response,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ): CourseEntity[] {
    this.markRequest(res, 'GET /courses');
    return this.coursesService.findAll(search, limit);
  }

  @Get(':id')
  findOne(
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
  ): CourseEntity {
    this.markRequest(res, `GET /courses/${id}`);
    return this.coursesService.findOne(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Res({ passthrough: true }) res: Response,
    @Body() createCourseDto: CreateCourseDto,
  ): CourseEntity {
    this.markRequest(res, 'POST /courses');
    return this.coursesService.create(createCourseDto);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCourseDto: UpdateCourseDto,
  ): CourseEntity {
    return this.coursesService.update(id, updateCourseDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): void {
    this.coursesService.remove(id);
  }

  /** Фіксуємо id запиту в логах та у заголовку відповіді X-Request-Id. */
  private markRequest(res: Response, action: string): void {
    res.setHeader('X-Request-Id', this.requestIdService.requestId);
    this.logger.log(
      `${action} -> requestId=${this.requestIdService.requestId}, екземпляр #${this.requestIdService.instanceNumber}`,
    );
  }
}
```


Ключові рішення:

- `imports: [SharedModule]` — щоб `CoursesService` міг отримати `SlugService`; `exports: [CoursesService]` — щоб каталогом міг користуватися `OrdersModule`.
- `CoursesService` отримує `SlugService` через конструктор і при створенні курсу зберігає поле `slug`.
- `onModuleInit()` виводить повідомлення через `Logger` і додає два початкові курси (`course-1`, `course-2`) із згенерованим `slug`.
- Валідація, пошук, `limit`, заголовки `X-API-Version` / `X-Service-Status` збережені з практичної № 4.

### Orders Module (Feature Module)

**`src/orders/orders.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { SharedModule } from '../shared/shared.module.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  // CoursesModule експортує CoursesService, SharedModule — STORE_CONFIG та FEE_CALCULATOR
  imports: [CoursesModule, SharedModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
```

**`src/orders/dto/create-order.dto.ts`**

```typescript
/** Контракт створення замовлення. */
export class CreateOrderDto {
  readonly productId: string;
  readonly quantity: number;
  readonly customerEmail: string;
}
```

**`src/orders/entities/order.entity.ts`**

```typescript
export type OrderStatus = 'confirmed' | 'cancelled';

export class OrderEntity {
  orderId: string;
  customerEmail: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  currency: string;
  status: OrderStatus;
  createdAt: Date;
}
```

**`src/orders/orders.service.ts`**

```typescript
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CoursesService } from '../courses/courses.service.js';
import { STORE_CONFIG } from '../shared/config/app-config.provider.js';
import type { StoreConfig } from '../shared/config/app-config.provider.js';
import { FEE_CALCULATOR } from '../shared/config/fee-calculator.provider.js';
import type { FeeCalculator } from '../shared/config/fee-calculator.provider.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrderEntity } from './entities/order.entity.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class OrdersService implements OnModuleInit {
  private readonly logger = new Logger(OrdersService.name);

  /** In-memory список оформлених замовлень. */
  private readonly orders: OrderEntity[] = [];

  constructor(
    // сервіс іншого feature-модуля (доступний завдяки exports у CoursesModule)
    private readonly coursesService: CoursesService,
    // custom provider useValue — ін'єкція за рядковим токеном
    @Inject(STORE_CONFIG) private readonly config: StoreConfig,
    // custom provider useFactory — ін'єкція за рядковим токеном
    @Inject(FEE_CALCULATOR) private readonly feeCalculator: FeeCalculator,
  ) {}

  onModuleInit(): void {
    this.logger.log(
      'Сервіс замовлень успішно підключено до білінгу та каталогу.',
    );
  }

  createOrder(dto: CreateOrderDto): OrderEntity {
    this.assertValid(dto);

    // Якщо товару немає, findOne кидає NotFoundException (404)
    const product = this.coursesService.findOne(dto.productId);

    const subtotal = this.round(product.price * dto.quantity);
    const taxAmount = this.feeCalculator.calculateTax(subtotal);

    const order: OrderEntity = {
      orderId: `ord-${randomUUID()}`,
      customerEmail: dto.customerEmail,
      productId: product.id,
      productTitle: product.title,
      productSlug: product.slug,
      unitPrice: product.price,
      quantity: dto.quantity,
      subtotal,
      taxAmount,
      total: this.round(subtotal + taxAmount),
      currency: this.config.defaultCurrency,
      status: 'confirmed',
      createdAt: new Date(),
    };

    this.orders.push(order);
    return order;
  }

  findAll(): OrderEntity[] {
    return this.orders;
  }

  private assertValid(dto: CreateOrderDto): void {
    const errors: string[] = [];

    if (typeof dto?.productId !== 'string' || dto.productId.trim() === '') {
      errors.push('productId має бути непорожнім рядком');
    }
    if (!Number.isInteger(dto?.quantity) || dto.quantity < 1) {
      errors.push('quantity має бути цілим числом не менше 1');
    }
    if (
      typeof dto?.customerEmail !== 'string' ||
      !EMAIL_PATTERN.test(dto.customerEmail)
    ) {
      errors.push('customerEmail має бути коректною email-адресою');
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
  }

  /** Округлення грошових сум до копійок. */
  private round(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
```

**`src/orders/orders.controller.ts`**

```typescript
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { RequestIdService } from '../shared/request-id.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrderEntity } from './entities/order.entity.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
export class OrdersController {
  private readonly logger = new Logger(OrdersController.name);

  constructor(
    private readonly ordersService: OrdersService,
    // Scope.REQUEST: на кожен запит створюється новий екземпляр
    private readonly requestIdService: RequestIdService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Res({ passthrough: true }) res: Response,
    @Body() createOrderDto: CreateOrderDto,
  ): OrderEntity {
    this.markRequest(res, 'POST /orders');
    return this.ordersService.createOrder(createOrderDto);
  }

  @Get()
  findAll(@Res({ passthrough: true }) res: Response): OrderEntity[] {
    this.markRequest(res, 'GET /orders');
    return this.ordersService.findAll();
  }

  private markRequest(res: Response, action: string): void {
    res.setHeader('X-Request-Id', this.requestIdService.requestId);
    this.logger.log(
      `${action} -> requestId=${this.requestIdService.requestId}, екземпляр #${this.requestIdService.instanceNumber}`,
    );
  }
}
```


Ключові рішення:

- `OrdersModule` імпортує `CoursesModule` (отримує `CoursesService`) та `SharedModule` (отримує токени `STORE_CONFIG` і `FEE_CALCULATOR`).
- `createOrder()` викликає `coursesService.findOne(productId)`: якщо курсу немає, виникає `NotFoundException` (404). Далі рахується `subtotal = price × quantity`, `taxAmount` обчислює `FEE_CALCULATOR`, `total = subtotal + taxAmount`, валюта береться з `STORE_CONFIG`.
- Кастомні провайдери ін'єктуються за рядковими токенами через `@Inject(STORE_CONFIG)` та `@Inject(FEE_CALCULATOR)`.
- `OrdersService` також реалізує `OnModuleInit` і виводить повідомлення про готовність.

### Дослідження Scope (Рівень 3)

`RequestIdService` оголошено з `Scope.REQUEST`, а ін'єктовано його в `CoursesController` та `OrdersController`. Кожен запит дає новий екземпляр сервісу з власним `requestId`; цей id повертається в заголовку `X-Request-Id` та пишеться в лог (див. «Результати тестування»).

Чому не в сервіси: область видимості «спливає вгору» по ланцюжку залежностей. Якщо ін'єктувати `Scope.REQUEST`-провайдер у `OrdersService`/`CoursesService`, самі сервіси стануть request-scoped, і це зламає застосунок: (1) in-memory масиви `orders` та `items` створювалися б заново на кожен запит і дані зникали б; (2) для request-scoped провайдерів **не викликаються** хуки `onModuleInit`, тож початкові дані не завантажилися б. Тому в роботі залежність від request-scoped сервісу мають лише контролери (вони без стану), а сервіси лишаються singleton. Підтвердження: замовлення, створене одним запитом, видно в наступних запитах, хоча контролер щоразу новий.

### Файл `requests.http` для REST Client

**`requests.http`**

```http
@baseUrl = http://localhost:3000

### 1. Створити курс — перевірка автоматичної генерації slug (транслітерація)
POST {{baseUrl}}/courses
Content-Type: application/json

{
  "title": "Основи Docker для початківців",
  "price": 1299,
  "durationHours": 16,
  "difficultyLevel": "beginner",
  "instructor": "Іван Мельник"
}

### 2. Створити курс із латинською назвою — "Pro Laptop 16" -> "pro-laptop-16"
POST {{baseUrl}}/courses
Content-Type: application/json

{
  "title": "Pro Laptop 16",
  "price": 100,
  "durationHours": 2,
  "difficultyLevel": "intermediate",
  "instructor": "Тест Тестович"
}

### 3. Список курсів (включно з 2 курсами, доданими в onModuleInit)
GET {{baseUrl}}/courses

### 4. Створити замовлення з дійсним productId (перевірка subtotal, taxAmount, total)
POST {{baseUrl}}/orders
Content-Type: application/json

{
  "productId": "course-1",
  "quantity": 2,
  "customerEmail": "student@college.edu"
}

### 5. Замовлення з неіснуючим productId -> 404 Not Found
POST {{baseUrl}}/orders
Content-Type: application/json

{
  "productId": "no-such-course",
  "quantity": 1,
  "customerEmail": "student@college.edu"
}

### 6. Некоректне тіло замовлення -> 400 Bad Request
POST {{baseUrl}}/orders
Content-Type: application/json

{
  "productId": "course-1",
  "quantity": 0,
  "customerEmail": "not-an-email"
}

### 7. Список замовлень (дивіться заголовок X-Request-Id)
GET {{baseUrl}}/orders

### 8. Повторний запит — інший X-Request-Id (новий екземпляр RequestIdService)
GET {{baseUrl}}/orders

### 9. Зміна назви курсу перегенеровує slug
PATCH {{baseUrl}}/courses/course-2
Content-Type: application/json

{
  "title": "Node.js: архітектура та патерни"
}
```


### Автоматичні тести

**`src/shared/slug/slug.service.spec.ts`**

```typescript
import { SlugService } from './slug.service.js';

describe('SlugService', () => {
  const service = new SlugService();

  it('замінює пробіли дефісами та переводить у нижній регістр', () => {
    expect(service.generateSlug('Pro Laptop 16')).toBe('pro-laptop-16');
  });

  it('транслітерує українську назву', () => {
    expect(service.generateSlug('Основи Git та GitHub')).toBe(
      'osnovy-git-ta-github',
    );
    expect(service.generateSlug('Їжак щедрий')).toBe('izhak-shchedryi');
  });

  it('прибирає спецсимволи та зайві дефіси', () => {
    expect(service.generateSlug('  Node.js: просунуті патерни!  ')).toBe(
      'node-js-prosunuti-paterny',
    );
  });

  it('повертає порожній рядок, якщо немає літер і цифр', () => {
    expect(service.generateSlug('!!!')).toBe('');
  });
});
```

**`src/orders/orders.service.spec.ts`**

```typescript
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CoursesService } from '../courses/courses.service.js';
import { SlugService } from '../shared/slug/slug.service.js';
import { OrdersService } from './orders.service.js';

describe('OrdersService', () => {
  let orders: OrdersService;

  beforeEach(() => {
    const courses = new CoursesService(new SlugService());
    courses.onModuleInit(); // завантажуємо початкові дані (course-1, course-2)

    orders = new OrdersService(
      courses,
      { storeName: 'Test', defaultCurrency: 'UAH', taxPercent: 20 },
      { calculateTax: (amount: number) => Math.round(amount * 20) / 100 },
    );
  });

  it('рахує підсумок: subtotal + податок', () => {
    const order = orders.createOrder({
      productId: 'course-1',
      quantity: 2,
      customerEmail: 'student@college.edu',
    });

    expect(order.subtotal).toBe(3998);
    expect(order.taxAmount).toBe(799.6);
    expect(order.total).toBe(4797.6);
    expect(order.currency).toBe('UAH');
    expect(order.status).toBe('confirmed');
    expect(orders.findAll()).toHaveLength(1);
  });

  it('кидає NotFoundException для неіснуючого товару', () => {
    expect(() =>
      orders.createOrder({
        productId: 'no-such-course',
        quantity: 1,
        customerEmail: 'student@college.edu',
      }),
    ).toThrow(NotFoundException);
  });

  it('кидає BadRequestException для некоректної кількості', () => {
    expect(() =>
      orders.createOrder({
        productId: 'course-1',
        quantity: 0,
        customerEmail: 'student@college.edu',
      }),
    ).toThrow(BadRequestException);
  });
});
```

**`test/modules.e2e-spec.ts`**

```typescript
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('Взаємодія модулів (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init(); // тут спрацьовують хуки onModuleInit
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /courses містить 2 курси, додані в onModuleInit, зі slug', async () => {
    const res = await request(app.getHttpServer()).get('/courses').expect(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].slug).toBe('typescript-z-nulia-do-nestjs');
  });

  it('POST /courses автоматично генерує slug', async () => {
    const res = await request(app.getHttpServer())
      .post('/courses')
      .send({
        title: 'Pro Laptop 16',
        price: 100,
        durationHours: 1,
        difficultyLevel: 'beginner',
        instructor: 'Тест',
      })
      .expect(201);
    expect(res.body.slug).toBe('pro-laptop-16');
  });

  it('POST /orders рахує вартість і податок через каталог та FEE_CALCULATOR', async () => {
    const res = await request(app.getHttpServer())
      .post('/orders')
      .send({
        productId: 'course-2',
        quantity: 1,
        customerEmail: 'student@college.edu',
      })
      .expect(201);
    expect(res.body.subtotal).toBe(2999);
    expect(res.body.taxAmount).toBe(599.8);
    expect(res.body.total).toBe(3598.8);
    expect(res.body.productSlug).toBe('node-js-prosunuti-paterny');
  });

  it('POST /orders з неіснуючим productId повертає 404', async () => {
    await request(app.getHttpServer())
      .post('/orders')
      .send({ productId: 'nope', quantity: 1, customerEmail: 'a@b.ua' })
      .expect(404);
  });

  it('кожен запит отримує власний X-Request-Id (Scope.REQUEST)', async () => {
    const first = await request(app.getHttpServer()).get('/orders');
    const second = await request(app.getHttpServer()).get('/orders');
    expect(first.headers['x-request-id']).toBeDefined();
    expect(first.headers['x-request-id']).not.toBe(
      second.headers['x-request-id'],
    );
  });
});
```


---

## Результати тестування

Нижче наведено реальний вивід. Сервер стартував зі свіжим in-memory станом.

### Запуск застосунку

```text
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [NestFactory] Starting Nest application...
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [InstanceLoader] AppModule dependencies initialized +11ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [InstanceLoader] SharedModule dependencies initialized +0ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [InstanceLoader] CoursesModule dependencies initialized +1ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [InstanceLoader] OrdersModule dependencies initialized +0ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RoutesResolver] CoursesController {/courses}: +4ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RouterExplorer] Mapped {/courses, GET} route +2ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RouterExplorer] Mapped {/courses/:id, GET} route +0ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RouterExplorer] Mapped {/courses, POST} route +1ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RouterExplorer] Mapped {/courses/:id, PATCH} route +0ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RouterExplorer] Mapped {/courses/:id, DELETE} route +1ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RoutesResolver] OrdersController {/orders}: +0ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RouterExplorer] Mapped {/orders, POST} route +0ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RouterExplorer] Mapped {/orders, GET} route +0ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [CoursesService] Ініціалізація модуля завершена. Завантажено початкові тестові дані.
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [OrdersService] Сервіс замовлень успішно підключено до білінгу та каталогу.
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [NestApplication] Nest application successfully started +1ms
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RequestIdService] Створено екземпляр #1 (requestId=8952e2a2)
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [CoursesController] POST /courses -> requestId=8952e2a2, екземпляр #1
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RequestIdService] Створено екземпляр #2 (requestId=a0544e8b)
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [CoursesController] POST /courses -> requestId=a0544e8b, екземпляр #2
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RequestIdService] Створено екземпляр #3 (requestId=01af9fd7)
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [CoursesController] GET /courses -> requestId=01af9fd7, екземпляр #3
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RequestIdService] Створено екземпляр #4 (requestId=42370b58)
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [OrdersController] POST /orders -> requestId=42370b58, екземпляр #4
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RequestIdService] Створено екземпляр #5 (requestId=a66dc4d6)
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [OrdersController] POST /orders -> requestId=a66dc4d6, екземпляр #5
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RequestIdService] Створено екземпляр #6 (requestId=c7ccf270)
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [OrdersController] POST /orders -> requestId=c7ccf270, екземпляр #6
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RequestIdService] Створено екземпляр #7 (requestId=043ac4f4)
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [OrdersController] GET /orders -> requestId=043ac4f4, екземпляр #7
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RequestIdService] Створено екземпляр #8 (requestId=ff7e6086)
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [OrdersController] GET /orders -> requestId=ff7e6086, екземпляр #8
[Nest] 914  - 12/15/2026, 10:30:20 PM     LOG [RequestIdService] Створено екземпляр #9 (requestId=66279835)
```

Що видно в логах:

- модулі ініціалізуються в порядку залежностей: `SharedModule` → `CoursesModule` → `OrdersModule`;
- хуки `OnModuleInit` спрацювали до повного старту: `CoursesService` завантажив початкові дані, `OrdersService` повідомив про готовність;
- після старту кожен HTTP-запит породжує новий екземпляр `RequestIdService` (`#1`, `#2`, `#3` …). Запит `PATCH` також створює екземпляр (`#9`), бо новим стає весь request-scoped контролер, хоча в `PATCH` немає виклику `markRequest()`.

### Перевірка збірки, тестів і лінтера

```text
$ npm run build     -> без помилок
$ npm test          -> Test Files 2 passed (2), Tests 7 passed (7)
$ npm run test:e2e  -> Test Files 1 passed (1), Tests 5 passed (5)
$ npm run lint      -> Found 0 warnings and 0 errors.
```

### Наскрізне тестування взаємодії модулів

Символи `>` позначають запит, `<` — відповідь сервера.

#### 1. Створення курсу — автоматична генерація `slug` (транслітерація)

```http
> POST /courses HTTP/1.1
> Content-Type: application/json
{
  "title": "Основи Docker для початківців",
  "price": 1299,
  "durationHours": 16,
  "difficultyLevel": "beginner",
  "instructor": "Іван Мельник"
}
< HTTP/1.1 201 Created
< X-Request-Id: 8952e2a2
< Content-Type: application/json; charset=utf-8
{
  "id": "2a8727be-17cb-4b40-8a4a-fd8de1a88e34",
  "slug": "osnovy-docker-dlia-pochatkivtsiv",
  "title": "Основи Docker для початківців",
  "price": 1299,
  "durationHours": 16,
  "difficultyLevel": "beginner",
  "instructor": "Іван Мельник"
}
```

#### 2. Створення курсу з латинською назвою (`Pro Laptop 16` → `pro-laptop-16`)

```http
> POST /courses HTTP/1.1
> Content-Type: application/json
{
  "title": "Pro Laptop 16",
  "price": 100,
  "durationHours": 2,
  "difficultyLevel": "intermediate",
  "instructor": "Тест Тестович"
}
< HTTP/1.1 201 Created
< X-Request-Id: a0544e8b
< Content-Type: application/json; charset=utf-8
{
  "id": "f1355fb1-a9c2-423c-976b-d82096165817",
  "slug": "pro-laptop-16",
  "title": "Pro Laptop 16",
  "price": 100,
  "durationHours": 2,
  "difficultyLevel": "intermediate",
  "instructor": "Тест Тестович"
}
```

#### 3. Список курсів: два курси з `onModuleInit` (`course-1`, `course-2`) + два створені

```http
> GET /courses HTTP/1.1
< HTTP/1.1 200 OK
< X-Service-Status: operational
< X-API-Version: 1.0
< X-Request-Id: 01af9fd7
< Content-Type: application/json; charset=utf-8
[
  {
    "id": "course-1",
    "title": "TypeScript з нуля до NestJS",
    "price": 1999,
    "durationHours": 40,
    "difficultyLevel": "beginner",
    "instructor": "Олена Коваленко",
    "slug": "typescript-z-nulia-do-nestjs"
  },
  {
    "id": "course-2",
    "title": "Node.js: просунуті патерни",
    "price": 2999,
    "durationHours": 32,
    "difficultyLevel": "advanced",
    "instructor": "Андрій Шевченко",
    "slug": "node-js-prosunuti-paterny"
  },
  {
    "id": "2a8727be-17cb-4b40-8a4a-fd8de1a88e34",
    "slug": "osnovy-docker-dlia-pochatkivtsiv",
    "title": "Основи Docker для початківців",
    "price": 1299,
    "durationHours": 16,
    "difficultyLevel": "beginner",
    "instructor": "Іван Мельник"
  },
  {
    "id": "f1355fb1-a9c2-423c-976b-d82096165817",
    "slug": "pro-laptop-16",
    "title": "Pro Laptop 16",
    "price": 100,
    "durationHours": 2,
    "difficultyLevel": "intermediate",
    "instructor": "Тест Тестович"
  }
]
```

#### 4. Замовлення з дійсним `productId`: перевірка `subtotal`, `taxAmount`, `total`

```http
> POST /orders HTTP/1.1
> Content-Type: application/json
{
  "productId": "course-1",
  "quantity": 2,
  "customerEmail": "student@college.edu"
}
< HTTP/1.1 201 Created
< X-Request-Id: 42370b58
< Content-Type: application/json; charset=utf-8
{
  "orderId": "ord-e4714614-014d-4206-a5f3-c9f8b1e8e1a9",
  "customerEmail": "student@college.edu",
  "productId": "course-1",
  "productTitle": "TypeScript з нуля до NestJS",
  "productSlug": "typescript-z-nulia-do-nestjs",
  "unitPrice": 1999,
  "quantity": 2,
  "subtotal": 3998,
  "taxAmount": 799.6,
  "total": 4797.6,
  "currency": "UAH",
  "status": "confirmed",
  "createdAt": "2026-12-15T22:30:20.897Z"
}
```

#### 5. Замовлення з неіснуючим `productId` — `404 Not Found`

```http
> POST /orders HTTP/1.1
> Content-Type: application/json
{
  "productId": "no-such-course",
  "quantity": 1,
  "customerEmail": "student@college.edu"
}
< HTTP/1.1 404 Not Found
< X-Request-Id: a66dc4d6
< Content-Type: application/json; charset=utf-8
{
  "message": "Сутність з ID no-such-course не знайдена",
  "error": "Not Found",
  "statusCode": 404
}
```

#### 6. Некоректне тіло замовлення — `400 Bad Request`

```http
> POST /orders HTTP/1.1
> Content-Type: application/json
{
  "productId": "course-1",
  "quantity": 0,
  "customerEmail": "not-an-email"
}
< HTTP/1.1 400 Bad Request
< X-Request-Id: c7ccf270
< Content-Type: application/json; charset=utf-8
{
  "message": [
    "quantity має бути цілим числом не менше 1",
    "customerEmail має бути коректною email-адресою"
  ],
  "error": "Bad Request",
  "statusCode": 400
}
```

#### 7. Список замовлень (`GET /orders`)

```http
> GET /orders HTTP/1.1
< HTTP/1.1 200 OK
< X-Request-Id: 043ac4f4
< Content-Type: application/json; charset=utf-8
[
  {
    "orderId": "ord-e4714614-014d-4206-a5f3-c9f8b1e8e1a9",
    "customerEmail": "student@college.edu",
    "productId": "course-1",
    "productTitle": "TypeScript з нуля до NestJS",
    "productSlug": "typescript-z-nulia-do-nestjs",
    "unitPrice": 1999,
    "quantity": 2,
    "subtotal": 3998,
    "taxAmount": 799.6,
    "total": 4797.6,
    "currency": "UAH",
    "status": "confirmed",
    "createdAt": "2026-12-15T22:30:20.897Z"
  }
]
```

#### 8. Повторний `GET /orders` — інший `X-Request-Id`, але ті самі дані

```http
> GET /orders HTTP/1.1
< HTTP/1.1 200 OK
< X-Request-Id: ff7e6086
< Content-Type: application/json; charset=utf-8
[
  {
    "orderId": "ord-e4714614-014d-4206-a5f3-c9f8b1e8e1a9",
    "customerEmail": "student@college.edu",
    "productId": "course-1",
    "productTitle": "TypeScript з нуля до NestJS",
    "productSlug": "typescript-z-nulia-do-nestjs",
    "unitPrice": 1999,
    "quantity": 2,
    "subtotal": 3998,
    "taxAmount": 799.6,
    "total": 4797.6,
    "currency": "UAH",
    "status": "confirmed",
    "createdAt": "2026-12-15T22:30:20.897Z"
  }
]
```

#### 9. Зміна назви курсу перегенеровує `slug`

```http
> PATCH /courses/course-2 HTTP/1.1
> Content-Type: application/json
{
  "title": "Node.js: архітектура та патерни"
}
< HTTP/1.1 200 OK
< Content-Type: application/json; charset=utf-8
{
  "id": "course-2",
  "title": "Node.js: архітектура та патерни",
  "price": 2999,
  "durationHours": 32,
  "difficultyLevel": "advanced",
  "instructor": "Андрій Шевченко",
  "slug": "node-js-arkhitektura-ta-paterny"
}
```

Перевірка розрахунку для сценарію 4: `1999 × 2 = 3998` (subtotal); податок 20 % = `799.6`; `total = 3998 + 799.6 = 4797.6` UAH.

---

## Відповіді на контрольні питання

**1. Що таке Feature Module та Shared Module? Які задачі вирішує кожен?**

Feature Module інкапсулює один функціональний блок предметної області (у роботі — `CoursesModule` для каталогу та `OrdersModule` для замовлень): його контролери, сервіси та DTO. Це дозволяє розвивати й тестувати блоки незалежно. Shared Module містить те, що потрібне багатьом модулям: утиліти, конфігурацію, спільні провайдери (`SlugService`, `STORE_CONFIG`). Він експортує їх, а feature-модулі імпортують — так уникається дублювання коду.

**2. Як працює інкапсуляція провайдерів? Що буде, якщо використати сервіс іншого модуля без `exports`?**

Провайдер за замовчуванням видимий лише у своєму модулі. Щоб його могли використовувати інші, власник має вказати його в `exports`, а споживач — імпортувати цей модуль. Якщо спробувати ін'єктувати сервіс без `exports`, Nest не зможе розв'язати залежність і при старті кине помилку на кшталт `Nest can't resolve dependencies of the OrdersService (?)... Please make sure that the argument CoursesService at index [0] is available in the OrdersModule context`. Застосунок не запуститься.

**3. Різниця між `useClass`, `useValue`, `useFactory`.**

- `useClass` — стандартний варіант: контейнер сам створює екземпляр класу (`providers: [UsersService]` — скорочений запис). Можна підмінити реалізацію під токеном.
- `useValue` — готове значення (об'єкт конфігурації, мок), яке не створюється контейнером; зручно для констант і тестових підмін. У роботі: `STORE_CONFIG`.
- `useFactory` — значення будується функцією під час ініціалізації; вона може отримувати інші залежності через `inject` і виконувати логіку (навіть асинхронну). У роботі: `FEE_CALCULATOR`.

**4. Для чого `@Inject()`? Коли ін'єкція за типом неможлива?**

`@Inject(token)` явно вказує токен залежності. Автоматична ін'єкція за типом працює лише коли типом параметра є клас (він є токеном і існує в рантаймі). Якщо токен — рядок або символ (`'STORE_CONFIG'`), а тип параметра — інтерфейс чи простий тип, TypeScript не залишає інформації про тип у JavaScript, тому потрібен `@Inject()`. Також він потрібен для ін'єкції значень `useValue`/`useFactory` і для циклічних залежностей із `forwardRef`.

**5. Як працює масив `inject` у `useFactory`?**

`inject` перелічує токени провайдерів, які контейнер розв'язує й передає у фабричну функцію як аргументи в тому самому порядку. У роботі `inject: [STORE_CONFIG]` означає, що перший параметр фабрики `(config: StoreConfig) => ...` отримає об'єкт конфігурації. Контейнер також гарантує, що ці залежності створено до виклику фабрики.

**6. Що таке життєвий цикл компонента? Коли спрацьовує `OnModuleInit`?**

Життєвий цикл — послідовність фаз від створення провайдерів до завершення застосунку: ініціалізація модуля (`OnModuleInit`), повний старт (`OnApplicationBootstrap`), завершення (`OnModuleDestroy`, `OnApplicationShutdown`). `onModuleInit()` викликається, коли залежності модуля розв'язано, але до того, як застосунок почне приймати запити. Рекомендовано виконувати в ньому ініціалізацію ресурсів: наповнення початковими даними (seeding), прогрів кешу, перевірку конфігурації. У роботі так завантажуються 2 початкові курси.

**7. Різниця між `Scope.DEFAULT`, `Scope.REQUEST` і `Scope.TRANSIENT`.**

- `DEFAULT` (singleton) — один екземпляр на весь застосунок; створюється на старті; найкраща продуктивність.
- `REQUEST` — новий екземпляр на кожен HTTP-запит, який знищується разом із ним; корисний для даних поточного запиту. Скоуп «спливає вгору»: усі залежні від нього класи теж стають request-scoped; для таких класів не викликаються хуки `OnModuleInit`.
- `TRANSIENT` — окремий екземпляр для кожного класу, що його ін'єктує; не створюється на кожен запит і на залежні класи не поширюється.

**8. Що таке циклічна залежність між модулями? Як її розв'язує `forwardRef()`?**

Циклічна залежність — коли два модулі (або провайдери) залежать один від одного: `A` імпортує `B`, а `B` імпортує `A`. Через це на момент створення одного з них інший ще не визначений, і Nest видає помилку. `forwardRef(() => ModuleB)` відкладає розв'язання посилання до моменту, коли обидва класи вже оголошено: у модулі `imports: [forwardRef(() => ModuleB)]`, у провайдера `@Inject(forwardRef(() => ServiceB))`. Краще рефакторингом прибрати цикл (винести спільну логіку в третій модуль, як `SharedModule`).

---

## Висновки

Застосунок із практичної № 4 перероблено на модульну архітектуру з трьох модулів: `CoursesModule`, `OrdersModule` і `SharedModule`. Налаштовано міжмодульну взаємодію через `imports`/`exports` (`OrdersService` використовує `CoursesService`), реалізовано кастомні провайдери `STORE_CONFIG` (`useValue`) та `FEE_CALCULATOR` (`useFactory`) з ін'єкцією через `@Inject()`, а також генерацію `slug` у `SlugService`. Хуки `OnModuleInit` автоматично завантажують початкові дані й повідомляють про готовність сервісів. Досліджено `Scope.REQUEST`: кожен запит отримує новий екземпляр, а request-scoped залежність обмежена контролерами, щоб не втратити стан і хуки сервісів. Збірка, лінтер, 7 unit- та 5 e2e-тестів проходять, усі сценарії `requests.http` перевірені на запущеному сервері. Виконано всі три рівні завдання.
