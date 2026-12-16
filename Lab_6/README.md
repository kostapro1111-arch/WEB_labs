# Практична робота № 6

## Тема: Валідація вхідних даних та обробка запитів у NestJS

| | |
|---|---|
| **Студент** | Кочмар Константин |
| **Група** | КН41 |
| **Варіант** | 9 — Онлайн-курси та підписки |
| **Ресурс** | `/courses` (`CourseEntity`) |
| **Правила валідації за варіантом** | `durationHours`: `@IsPositive()`; `difficultyLevel`: `@IsEnum(['BEGINNER', 'MIDDLE', 'ADVANCED'])` |
| **Виконано рівні** | 1 (class-validator, ValidationPipe), 2 (TrimPipe, Middleware), 3 (Exception Filter, Interceptor, тестування) |

---

## Мета роботи

Опанувати конвеєр обробки запитів NestJS (Middleware → Guards → Interceptors → Pipes → Handler → Exception Filters); реалізувати декларативну валідацію DTO за допомогою `class-validator` і `class-transformer`; налаштувати глобальний `ValidationPipe` із захисними опціями; створити власні `Pipe`, `Middleware`, `Exception Filter` та `Interceptor`.

## Опис проєкту

Проєкт із практичної № 5 (модулі `CoursesModule`, `OrdersModule`, `SharedModule`) доповнено повним Request Pipeline. Дані тепер перевіряються й очищаються до того, як потрапляють у бізнес-логіку, а всі помилки повертаються в єдиному форматі.

Що змінено порівняно з практичною № 5:

- підключено `class-validator` та `class-transformer`; DTO отримали валідаційні декоратори (за варіантом 9), для `GET /courses` додано `QueryCoursesDto`;
- ручні перевірки типів у `CoursesService` та `OrdersService` прибрано: їх замінив `ValidationPipe` (єдине джерело правил — DTO);
- значення `DifficultyLevel` змінено на `BEGINNER` / `MIDDLE` / `ADVANCED`, як вимагає варіант 9;
- експериментальний `RequestIdService` (`Scope.REQUEST`) із практичної № 5 прибрано, щоб він не засмічував логи конвеєра;
- додано каталог `src/common/` із чотирма компонентами конвеєра.

### Компоненти конвеєра

| Компонент | Файл | Призначення |
|---|---|---|
| `ValidationPipe` | `src/main.ts` | валідація DTO; `whitelist`, `forbidNonWhitelisted`, `transform` |
| `TrimPipe` | `src/common/pipes/trim.pipe.ts` | видаляє пробіли на краях усіх рядків (рекурсивно) |
| `HttpLoggingMiddleware` | `src/common/middleware/http-logger.middleware.ts` | логує метод, URL, статус, затримку, IP |
| `GlobalExceptionFilter` | `src/common/filters/http-exception.filter.ts` | уніфікований JSON помилок |
| `TimingInterceptor` | `src/common/interceptors/timing.interceptor.ts` | заголовок `X-Response-Time` + лог `[TIMING]` |

### Правила валідації

| Поле | Декоратори |
|---|---|
| `title` | `@IsString()`, `@IsNotEmpty()` |
| `price` | `@IsNumber({ maxDecimalPlaces: 2 })`, `@IsPositive()` |
| `durationHours` | `@IsNumber()`, **`@IsPositive()`** (варіант 9) |
| `difficultyLevel` | **`@IsEnum(DifficultyLevel)`** — `BEGINNER`, `MIDDLE`, `ADVANCED` (варіант 9) |
| `instructor` | `@IsString()`, `@IsNotEmpty()` |
| `limit` (query) | `@IsOptional()`, `@Type(() => Number)`, `@IsInt()`, `@Min(0)` |

Для `UpdateCourseDto` ті самі правила доповнено `@IsOptional()` на кожному полі. Для `CreateOrderDto`: `productId` (`@IsString`, `@IsNotEmpty`), `quantity` (`@IsInt`, `@Min(1)`), `customerEmail` (`@IsEmail`).

## Технічне забезпечення

- Node.js **20.11+** (актуальний NestJS 12 не підтримує Node 18) та npm
- NestJS 12, `class-validator`, `class-transformer`
- VS Code + розширення **REST Client** (`requests.http`) або `curl`/Postman
- Git

## Структура проєкту

```text
Lab_6/
├── src/
│   ├── common/
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts
│   │   ├── interceptors/
│   │   │   └── timing.interceptor.ts
│   │   ├── middleware/
│   │   │   └── http-logger.middleware.ts
│   │   └── pipes/
│   │       ├── trim.pipe.ts
│   │       └── trim.pipe.spec.ts
│   ├── courses/
│   │   ├── dto/
│   │   │   ├── create-course.dto.ts
│   │   │   ├── query-courses.dto.ts
│   │   │   └── update-course.dto.ts
│   │   ├── entities/course.entity.ts
│   │   ├── courses.controller.ts
│   │   ├── courses.module.ts
│   │   └── courses.service.ts
│   ├── orders/                  # як у практичній № 5; DTO отримав валідатори
│   ├── shared/                  # без змін (SlugService, STORE_CONFIG, FEE_CALCULATOR)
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
cd <папка-репозиторію>/Lab_6

# 2. Встановити залежності (включно з class-validator та class-transformer)
npm install

# 3. Запустити сервер
npm run start:dev
# сервер доступний за адресою http://localhost:3000

# 4. У VS Code відкрити requests.http і натискати "Send Request"

# Додатково
npm run build      # компіляція в dist/
npm test           # unit-тести
npm run test:e2e   # наскрізні тести конвеєра
npm run lint       # лінтер
```

Пакети для валідації встановлено командою:

```bash
npm i class-validator class-transformer
```

---

## Реалізація

### Рівень 1. Глобальний ValidationPipe і DTO

**`src/main.ts`**

```typescript
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter.js';
import { TimingInterceptor } from './common/interceptors/timing.interceptor.js';
import { TrimPipe } from './common/pipes/trim.pipe.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Пайпи виконуються в порядку реєстрації:
  // 1) TrimPipe очищає пробіли, 2) ValidationPipe валідує вже очищені дані
  app.useGlobalPipes(
    new TrimPipe(),
    new ValidationPipe({
      whitelist: true, // видаляє поля, яких немає в DTO
      forbidNonWhitelisted: true, // замість видалення — 400 на зайві поля
      transform: true, // приводить типи (рядок -> число) згідно з DTO
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new TimingInterceptor());

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
```

**`src/courses/dto/create-course.dto.ts`**

```typescript
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
} from 'class-validator';
import { DifficultyLevel } from '../entities/course.entity.js';

/** Контракт створення курсу: усі поля обов'язкові та валідуються. */
export class CreateCourseDto {
  @IsString()
  @IsNotEmpty()
  readonly title: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  readonly price: number;

  @IsNumber()
  @IsPositive()
  readonly durationHours: number;

  @IsEnum(DifficultyLevel)
  readonly difficultyLevel: DifficultyLevel;

  @IsString()
  @IsNotEmpty()
  readonly instructor: string;
}
```

**`src/courses/dto/update-course.dto.ts`**

```typescript
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import { DifficultyLevel } from '../entities/course.entity.js';

/** Контракт часткового оновлення: ті самі правила, але кожне поле необов'язкове. */
export class UpdateCourseDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  readonly title?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  readonly price?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  readonly durationHours?: number;

  @IsOptional()
  @IsEnum(DifficultyLevel)
  readonly difficultyLevel?: DifficultyLevel;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  readonly instructor?: string;
}
```

**`src/courses/dto/query-courses.dto.ts`**

```typescript
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

/**
 * Query-параметри GET /courses.
 * Завдяки transform: true та @Type(() => Number) рядок "5" з URL
 * автоматично стає числом 5.
 */
export class QueryCoursesDto {
  @IsOptional()
  @IsString()
  readonly search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  readonly limit?: number;
}
```

**`src/orders/dto/create-order.dto.ts`**

```typescript
import { IsEmail, IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

/** Контракт створення замовлення. */
export class CreateOrderDto {
  @IsString()
  @IsNotEmpty()
  readonly productId: string;

  @IsInt()
  @Min(1)
  readonly quantity: number;

  @IsEmail()
  readonly customerEmail: string;
}
```

**`src/courses/entities/course.entity.ts`**

```typescript
/** Рівень складності курсу (допустимі значення за варіантом 9). */
export enum DifficultyLevel {
  Beginner = 'BEGINNER',
  Middle = 'MIDDLE',
  Advanced = 'ADVANCED',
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


Ключові рішення:

- `whitelist: true` видаляє з тіла поля, яких немає в DTO; `forbidNonWhitelisted: true` замінює мовчазне видалення на відповідь `400` («property … should not exist»); `transform: true` перетворює «сирий» об'єкт на екземпляр DTO та приводить примітиви до типів DTO.
- `UpdateCourseDto` має ті самі правила, що й `CreateCourseDto`, але з `@IsOptional()` — для `PATCH` достатньо передати лише змінювані поля.
- Для `?limit=5` використано окремий `QueryCoursesDto`: декоратор `@Type(() => Number)` перетворює рядок `"5"` на число, а `@IsInt()` та `@Min(0)` відсікають `abc` і від'ємні значення.

### Рівень 2. TrimPipe та HttpLoggingMiddleware

**`src/common/pipes/trim.pipe.ts`**

```typescript
import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';

/**
 * Санітизація: видаляє пробіли на початку й у кінці всіх рядків.
 * Рядок -> .trim(); об'єкт і масив обходяться рекурсивно.
 * Не мутує вхідні дані — повертає очищену копію.
 */
@Injectable()
export class TrimPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    // Власні декоратори параметрів (custom) не чіпаємо
    if (metadata.type === 'custom') {
      return value;
    }
    return this.sanitize(value);
  }

  private sanitize(value: unknown): unknown {
    if (typeof value === 'string') {
      return value.trim();
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.sanitize(item));
    }
    if (this.isPlainObject(value)) {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, this.sanitize(item)]),
      );
    }
    return value; // числа, boolean, null, Date тощо — без змін
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const proto = Object.getPrototypeOf(value) as unknown;
    return proto === Object.prototype || proto === null;
  }
}
```

**`src/common/middleware/http-logger.middleware.ts`**

```typescript
import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/**
 * Наскрізне логування HTTP-трафіку:
 * [HTTP] <METHOD> <URL> <STATUS> +<LATENCY>ms [<IP>]
 */
@Injectable()
export class HttpLoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    const { method, originalUrl, ip } = req;
    const startedAt = performance.now();

    // 'finish' спрацьовує, коли відповідь повністю передано клієнту
    res.on('finish', () => {
      const latency = (performance.now() - startedAt).toFixed(1);
      this.logger.log(
        `${method} ${originalUrl} ${res.statusCode} +${latency}ms [${ip}]`,
      );
    });

    next(); // обов'язково передаємо керування далі
  }
}
```


Ключові рішення:

- `TrimPipe` реалізує `PipeTransform`: рядок — `.trim()`; масиви й прості об'єкти обходяться рекурсивно; числа, `boolean`, `null` не змінюються. Вхідний об'єкт не мутується — повертається очищена копія.
- Пайпи виконуються в порядку реєстрації, тому в `main.ts` `TrimPipe` стоїть **перед** `ValidationPipe`: валідація працює з уже очищеними даними (рядок із самих пробілів стане порожнім і не пройде `@IsNotEmpty()`).
- Middleware підписується на `res.on('finish')`, щоб порахувати затримку після повного відправлення відповіді, і обов'язково викликає `next()`.

**`src/app.module.ts`**

```typescript
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { HttpLoggingMiddleware } from './common/middleware/http-logger.middleware.js';
import { CoursesModule } from './courses/courses.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { SharedModule } from './shared/shared.module.js';

@Module({
  imports: [CoursesModule, SharedModule, OrdersModule],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Логування для всіх маршрутів
    consumer.apply(HttpLoggingMiddleware).forRoutes('*');
  }
}
```


### Рівень 3. GlobalExceptionFilter та TimingInterceptor

**`src/common/filters/http-exception.filter.ts`**

```typescript
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';

/** Тіло відповіді, яке повертає ValidationPipe та вбудовані виключення Nest. */
interface NestErrorBody {
  message?: string | string[];
  error?: string;
}

/** Уніфікований формат усіх HTTP-помилок застосунку. */
@Catch(HttpException)
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = exception.getStatus();
    const body = exception.getResponse();
    const details: NestErrorBody =
      typeof body === 'string' ? { message: body } : (body as NestErrorBody);

    response.status(status).json({
      success: false,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.originalUrl,
      method: request.method,
      error: details.error ?? STATUS_CODES[status] ?? 'Error',
      message: details.message ?? exception.message,
    });
  }
}
```

**`src/common/interceptors/timing.interceptor.ts`**

```typescript
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

/**
 * Вимірює час роботи маршруту, додає заголовок X-Response-Time
 * та пише запис у лог [TIMING].
 */
@Injectable()
export class TimingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('TIMING');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const startedAt = performance.now();

    const record = (): void => {
      const elapsed = `${(performance.now() - startedAt).toFixed(2)}ms`;
      if (!response.headersSent) {
        response.setHeader('X-Response-Time', elapsed);
      }
      this.logger.log(
        `Маршрут ${request.method} ${request.originalUrl} виконано за ${elapsed}`,
      );
    };

    // tap() виконує побічну дію й не змінює дані у потоці відповіді.
    // error-гілка потрібна, щоб заголовок був і у відповідях з помилками
    // (пайпи, зокрема ValidationPipe, виконуються всередині next.handle()).
    return next.handle().pipe(tap({ next: record, error: record }));
  }
}
```


Ключові рішення:

- `@Catch(HttpException)` перехоплює всі HTTP-виключення (`BadRequestException` від `ValidationPipe`, `NotFoundException` із сервісів, 404 для невідомих маршрутів) і повертає єдину структуру: `success`, `statusCode`, `timestamp`, `path`, `method`, `error`, `message`.
- `TimingInterceptor` вимірює час через `performance.now()`, а `tap()` виконує побічну дію (заголовок і лог), не змінюючи тіло відповіді.
- Пайпи виконуються всередині `next.handle()`, тому помилка валідації приходить у потік як `error`. Щоб заголовок `X-Response-Time` був і у відповідях `400`, як у прикладі до завдання, у `tap()` оброблено і `next`, і `error`.

### Зміни в сервісах і контролерах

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

  /**
   * Усі курси з необов'язковим пошуком за назвою та обмеженням кількості.
   * Типи й діапазони (limit — ціле число >= 0) гарантує ValidationPipe.
   */
  findAll(search?: string, limit?: number): CourseEntity[] {
    let result = this.items;

    if (search) {
      const needle = search.toLowerCase();
      result = result.filter((c) => c.title.toLowerCase().includes(needle));
    }

    if (limit !== undefined) {
      result = result.slice(0, limit);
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
    const course: CourseEntity = {
      id: randomUUID(),
      slug: this.buildSlug(dto.title),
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

    // Slug залежить від назви, тож при зміні title перегенеровуємо його
    const slug =
      patch.title !== undefined ? this.buildSlug(patch.title) : course.slug;

    Object.assign(course, patch, { slug });
    return course;
  }

  remove(id: string): void {
    const course = this.findOne(id); // кине 404, якщо немає
    this.items = this.items.filter((c) => c.id !== course.id);
  }

  /** Назва з одних лише символів на кшталт "!!!" не дає придатного slug. */
  private buildSlug(title: string): string {
    const slug = this.slugService.generateSlug(title);
    if (slug === '') {
      throw new BadRequestException(
        'title має містити хоча б одну літеру або цифру',
      );
    }
    return slug;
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
} from '@nestjs/common';
import { CoursesService } from './courses.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { QueryCoursesDto } from './dto/query-courses.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CourseEntity } from './entities/course.entity.js';

@Controller('courses')
export class CoursesController {
  private readonly logger = new Logger(CoursesController.name);

  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @Header('X-API-Version', '1.0')
  @Header('X-Service-Status', 'operational')
  findAll(@Query() query: QueryCoursesDto): CourseEntity[] {
    // typeof показує результат transform: true — рядок із URL став числом
    this.logger.log(
      `Query: search=${JSON.stringify(query.search)}, limit=${query.limit} (${typeof query.limit})`,
    );
    return this.coursesService.findAll(query.search, query.limit);
  }

  @Get(':id')
  findOne(@Param('id') id: string): CourseEntity {
    return this.coursesService.findOne(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createCourseDto: CreateCourseDto): CourseEntity {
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
}
```

**`src/orders/orders.service.ts`**

```typescript
import {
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

  /** Округлення грошових сум до копійок. */
  private round(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
```


Ручні перевірки типів і діапазонів у сервісах прибрано, бо їх виконує `ValidationPipe`. У `CoursesService` лишилася лише перевірка, що з `title` вдалося зробити непорожній `slug`, а `limit` тепер приходить у сервіс уже числом.

### Файл `requests.http`

**`requests.http`**

```http
@baseUrl = http://localhost:3000

### Тест 1 (валідний): пробіли в назві, 201 Created, заголовок X-Response-Time
POST {{baseUrl}}/courses
Content-Type: application/json

{
  "title": "   Курс NestJS з нуля   ",
  "price": 1299,
  "durationHours": 16,
  "difficultyLevel": "BEGINNER",
  "instructor": "  Іван Мельник  "
}

### Тест 2 (заборонені поля): hackerField -> 400, "property hackerField should not exist"
POST {{baseUrl}}/courses
Content-Type: application/json

{
  "title": "Курс з хакерським полем",
  "price": 1299,
  "durationHours": 16,
  "difficultyLevel": "BEGINNER",
  "instructor": "Іван Мельник",
  "hackerField": "malicious"
}

### Тест 3 (некоректні типи): рядок у числовому полі + від'ємна тривалість -> 400
POST {{baseUrl}}/courses
Content-Type: application/json

{
  "title": "Курс з помилками",
  "price": "дорого",
  "durationHours": -5,
  "difficultyLevel": "BEGINNER",
  "instructor": "Іван Мельник"
}

### Комбінований випадок: від'ємна ціна + невідоме поле + значення поза enum
POST {{baseUrl}}/courses
Content-Type: application/json

{
  "title": " Курс Pro 16 ",
  "price": -500,
  "durationHours": 10,
  "difficultyLevel": "EXPERT",
  "instructor": "Іван Мельник",
  "unknownPayload": "hack"
}

### Тест 4 (query-трансформація): ?limit=2 -> рядок стає числом (див. лог сервера)
GET {{baseUrl}}/courses?limit=2

### Некоректний limit -> 400
GET {{baseUrl}}/courses?limit=abc

### TrimPipe для query: " node " -> "node"
GET {{baseUrl}}/courses?search=%20node%20

### Неіснуючий курс -> 404 в уніфікованому форматі
GET {{baseUrl}}/courses/no-such-id

### PATCH: частковe валідне оновлення
PATCH {{baseUrl}}/courses/course-1
Content-Type: application/json

{
  "price": 1499.99
}

### PATCH: некоректне значення -> 400
PATCH {{baseUrl}}/courses/course-1
Content-Type: application/json

{
  "price": -1
}

### PATCH: спроба змінити id -> 400 (forbidNonWhitelisted)
PATCH {{baseUrl}}/courses/course-1
Content-Type: application/json

{
  "id": "hacked"
}

### Замовлення: валідне
POST {{baseUrl}}/orders
Content-Type: application/json

{
  "productId": "course-1",
  "quantity": 2,
  "customerEmail": "student@college.edu"
}

### Замовлення: некоректні дані -> 400
POST {{baseUrl}}/orders
Content-Type: application/json

{
  "productId": "course-1",
  "quantity": 0,
  "customerEmail": "not-an-email"
}
```


### Автоматичні тести

**`src/common/pipes/trim.pipe.spec.ts`**

```typescript
import { TrimPipe } from './trim.pipe.js';

describe('TrimPipe', () => {
  const pipe = new TrimPipe();
  const body = { type: 'body' } as const;

  it('обрізає пробіли в окремому рядку', () => {
    expect(pipe.transform('  привіт  ', body)).toBe('привіт');
  });

  it('обрізає рядкові поля об’єкта, інші типи не чіпає', () => {
    expect(
      pipe.transform({ title: '  Курс  ', price: 100, active: true }, body),
    ).toEqual({ title: 'Курс', price: 100, active: true });
  });

  it('рекурсивно обходить вкладені об’єкти та масиви', () => {
    expect(
      pipe.transform({ a: { b: '  x ' }, tags: [' one ', ' two'] }, body),
    ).toEqual({ a: { b: 'x' }, tags: ['one', 'two'] });
  });

  it('не мутує вхідний об’єкт', () => {
    const input = { title: '  Курс  ' };
    pipe.transform(input, body);
    expect(input.title).toBe('  Курс  ');
  });

  it('повертає null та undefined без змін', () => {
    expect(pipe.transform(null, body)).toBeNull();
    expect(pipe.transform(undefined, body)).toBeUndefined();
  });

  it('не обробляє custom-параметри', () => {
    expect(pipe.transform('  x  ', { type: 'custom' })).toBe('  x  ');
  });
});
```

**`test/modules.e2e-spec.ts`**

```typescript
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { GlobalExceptionFilter } from './../src/common/filters/http-exception.filter.js';
import { TimingInterceptor } from './../src/common/interceptors/timing.interceptor.js';
import { TrimPipe } from './../src/common/pipes/trim.pipe.js';

const validCourse = {
  title: 'Основи Docker',
  price: 1299,
  durationHours: 16,
  difficultyLevel: 'BEGINNER',
  instructor: 'Іван Мельник',
};

describe('Request Pipeline (e2e)', () => {
  let app: INestApplication<App>;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();

    // Налаштування дзеркально повторюють src/main.ts
    app.useGlobalPipes(
      new TrimPipe(),
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalInterceptors(new TimingInterceptor());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Тест 1: валідний запит', () => {
    it('201, TrimPipe очищає пробіли, є X-Response-Time і slug', async () => {
      const res = await http()
        .post('/courses')
        .send({ ...validCourse, title: '   Курс NestJS з нуля   ' })
        .expect(201);

      expect(res.body.title).toBe('Курс NestJS з нуля');
      expect(res.body.slug).toBe('kurs-nestjs-z-nulia');
      expect(res.headers['x-response-time']).toMatch(/^\d+\.\d+ms$/);
    });
  });

  describe('Тест 2: заборонені поля', () => {
    it('400 і "property hackerField should not exist"', async () => {
      const res = await http()
        .post('/courses')
        .send({ ...validCourse, hackerField: 'malicious' })
        .expect(400);

      expect(res.body.message).toContain('property hackerField should not exist');
    });
  });

  describe('Тест 3: некоректні типи + уніфікований формат помилки', () => {
    it('400 і єдина структура відповіді', async () => {
      const res = await http()
        .post('/courses')
        .send({ ...validCourse, price: 'дорого', durationHours: -5 })
        .expect(400);

      expect(res.body).toMatchObject({
        success: false,
        statusCode: 400,
        path: '/courses',
        method: 'POST',
        error: 'Bad Request',
      });
      expect(typeof res.body.timestamp).toBe('string');
      expect(Array.isArray(res.body.message)).toBe(true);
      expect(res.body.message).toContain(
        'price must be a number conforming to the specified constraints',
      );
      expect(res.body.message).toContain(
        'durationHours must be a positive number',
      );
      // заголовок часу є і у відповіді з помилкою
      expect(res.headers['x-response-time']).toBeDefined();
    });

    it('400 для значення поза enum', async () => {
      const res = await http()
        .post('/courses')
        .send({ ...validCourse, difficultyLevel: 'EXPERT' })
        .expect(400);
      expect(res.body.message[0]).toContain('difficultyLevel must be one of');
    });

    it('404 також має уніфікований формат', async () => {
      const res = await http().get('/courses/no-such-id').expect(404);
      expect(res.body).toMatchObject({
        success: false,
        statusCode: 404,
        error: 'Not Found',
        path: '/courses/no-such-id',
      });
    });
  });

  describe('Тест 4: query-трансформація', () => {
    it('?limit=1 приводиться до числа й обмежує видачу', async () => {
      const res = await http().get('/courses?limit=1').expect(200);
      expect(res.body).toHaveLength(1);
    });

    it('?limit=abc -> 400 (не ціле число)', async () => {
      const res = await http().get('/courses?limit=abc').expect(400);
      expect(res.body.message).toContain('limit must be an integer number');
    });

    it('TrimPipe очищає query: ?search=%20node%20', async () => {
      const res = await http().get('/courses?search=%20node%20').expect(200);
      expect(res.body.map((c: { id: string }) => c.id)).toContain('course-2');
    });
  });

  describe('PATCH та замовлення', () => {
    it('PATCH: частковий запит проходить, id змінити не можна', async () => {
      await http().patch('/courses/course-1').send({ price: 1500 }).expect(200);
      const res = await http()
        .patch('/courses/course-1')
        .send({ id: 'hacked' })
        .expect(400);
      expect(res.body.message).toContain('property id should not exist');
    });

    it('POST /orders: 201, а некоректні дані -> 400', async () => {
      const ok = await http()
        .post('/orders')
        .send({
          productId: 'course-2',
          quantity: 1,
          customerEmail: 'student@college.edu',
        })
        .expect(201);
      expect(ok.body.total).toBe(3598.8);

      const bad = await http()
        .post('/orders')
        .send({ productId: 'course-2', quantity: 0, customerEmail: 'oops' })
        .expect(400);
      expect(bad.body.message).toEqual(
        expect.arrayContaining([
          'quantity must not be less than 1',
          'customerEmail must be an email',
        ]),
      );
    });
  });
});
```


> E2E-тест створює застосунок без `main.ts`, тому глобальні пайпи, фільтр та інтерцептор у ньому реєструються повторно тими самими викликами (з коментарем у коді).

---

## Результати тестування

Нижче наведено реальний вивід. Замість скриншотів консолі подано текст логів сервера.

### Запуск застосунку

```text
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [NestFactory] Starting Nest application...
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [InstanceLoader] AppModule dependencies initialized +7ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [InstanceLoader] SharedModule dependencies initialized +0ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [InstanceLoader] CoursesModule dependencies initialized +1ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [InstanceLoader] OrdersModule dependencies initialized +0ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [RoutesResolver] CoursesController {/courses}: +6ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [RouterExplorer] Mapped {/courses, GET} route +1ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [RouterExplorer] Mapped {/courses/:id, GET} route +1ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [RouterExplorer] Mapped {/courses, POST} route +0ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [RouterExplorer] Mapped {/courses/:id, PATCH} route +1ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [RouterExplorer] Mapped {/courses/:id, DELETE} route +0ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [RoutesResolver] OrdersController {/orders}: +0ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [RouterExplorer] Mapped {/orders, POST} route +0ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [RouterExplorer] Mapped {/orders, GET} route +1ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [CoursesService] Ініціалізація модуля завершена. Завантажено початкові тестові дані.
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [OrdersService] Сервіс замовлень успішно підключено до білінгу та каталогу.
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [NestApplication] Nest application successfully started +1ms
```

### Логи HttpLoggingMiddleware та TimingInterceptor

Записи нижче з'явилися в консолі сервера під час виконання сценаріїв із розділу «Наскрізне тестування»:

```text
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [TIMING] Маршрут POST /courses виконано за 3.17ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [HTTP] POST /courses 201 +7.7ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [TIMING] Маршрут POST /courses виконано за 1.14ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [HTTP] POST /courses 400 +6.6ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [TIMING] Маршрут POST /courses виконано за 0.80ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [HTTP] POST /courses 400 +8.2ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [TIMING] Маршрут POST /courses виконано за 0.36ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [HTTP] POST /courses 400 +0.9ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [CoursesController] Query: search=undefined, limit=2 (number)
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [TIMING] Маршрут GET /courses?limit=2 виконано за 0.51ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [HTTP] GET /courses?limit=2 200 +1.3ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [TIMING] Маршрут GET /courses?limit=abc виконано за 0.54ms
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [HTTP] GET /courses?limit=abc 400 +4.7ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [CoursesController] Query: search="node", limit=undefined (undefined)
[Nest] 663  - 12/15/2026, 10:37:05 PM     LOG [TIMING] Маршрут GET /courses?search=%20node%20 виконано за 0.34ms
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [HTTP] GET /courses?search=%20node%20 200 +1.4ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [TIMING] Маршрут GET /courses/no-such-id виконано за 0.24ms
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [HTTP] GET /courses/no-such-id 404 +1.3ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [TIMING] Маршрут PATCH /courses/course-1 виконано за 0.42ms
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [HTTP] PATCH /courses/course-1 200 +2.4ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [TIMING] Маршрут PATCH /courses/course-1 виконано за 0.45ms
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [HTTP] PATCH /courses/course-1 400 +1.0ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [TIMING] Маршрут PATCH /courses/course-1 виконано за 0.29ms
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [HTTP] PATCH /courses/course-1 400 +0.8ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [TIMING] Маршрут POST /orders виконано за 1.26ms
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [HTTP] POST /orders 201 +1.8ms [127.0.0.1]
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [TIMING] Маршрут POST /orders виконано за 0.33ms
[Nest] 663  - 12/15/2026, 10:37:06 PM     LOG [HTTP] POST /orders 400 +0.9ms [127.0.0.1]
```

Що видно в логах:

- кожен запит породжує два записи: `[TIMING]` (час роботи маршруту, його вимірює інтерцептор) і `[HTTP]` (повний час від надходження до завершення відповіді, його вимірює middleware, тому воно трохи більше);
- запис `[TIMING]` з'являється раніше за `[HTTP]`, бо `finish` у middleware спрацьовує вже після відправлення відповіді;
- рядок `Query: search=undefined, limit=2 (number)` підтверджує, що `transform: true` та `@Type(() => Number)` перетворили рядок `"2"` на число;
- рядок `Query: search="node", limit=undefined` підтверджує, що `TrimPipe` обрізав пробіли в query-параметрі `%20node%20`.

### Перевірка збірки, тестів і лінтера

```text
$ npm run build     -> без помилок
$ npm test          -> Test Files 3 passed (3), Tests 12 passed (12)
$ npm run test:e2e  -> Test Files 1 passed (1), Tests 10 passed (10)
$ npm run lint      -> Found 0 warnings and 0 errors.
```

### Наскрізне тестування конвеєра

Символи `>` позначають запит, `<` — відповідь сервера.

#### Тест 1 (валідний): пробіли в назві та імені викладача, `201 Created`, `X-Response-Time`

```http
> POST /courses HTTP/1.1
> Content-Type: application/json
{
  "title": "   Курс NestJS з нуля   ",
  "price": 1299,
  "durationHours": 16,
  "difficultyLevel": "BEGINNER",
  "instructor": "  Іван Мельник  "
}
< HTTP/1.1 201 Created
< X-Response-Time: 3.17ms
< Content-Type: application/json; charset=utf-8
{
  "id": "90654526-0a81-45b8-9baf-78129a1d14d3",
  "slug": "kurs-nestjs-z-nulia",
  "title": "Курс NestJS з нуля",
  "price": 1299,
  "durationHours": 16,
  "difficultyLevel": "BEGINNER",
  "instructor": "Іван Мельник"
}
```

#### Тест 2 (заборонені поля): `hackerField` → `forbidNonWhitelisted`

```http
> POST /courses HTTP/1.1
> Content-Type: application/json
{
  "title": "Курс з хакерським полем",
  "price": 1299,
  "durationHours": 16,
  "difficultyLevel": "BEGINNER",
  "instructor": "Іван Мельник",
  "hackerField": "malicious"
}
< HTTP/1.1 400 Bad Request
< X-Response-Time: 1.14ms
< Content-Type: application/json; charset=utf-8
{
  "success": false,
  "statusCode": 400,
  "timestamp": "2026-12-15T22:37:05.927Z",
  "path": "/courses",
  "method": "POST",
  "error": "Bad Request",
  "message": [
    "property hackerField should not exist"
  ]
}
```

#### Тест 3 (некоректні типи): рядок у числовому полі та від'ємна тривалість

```http
> POST /courses HTTP/1.1
> Content-Type: application/json
{
  "title": "Курс з помилками",
  "price": "дорого",
  "durationHours": -5,
  "difficultyLevel": "BEGINNER",
  "instructor": "Іван Мельник"
}
< HTTP/1.1 400 Bad Request
< X-Response-Time: 0.80ms
< Content-Type: application/json; charset=utf-8
{
  "success": false,
  "statusCode": 400,
  "timestamp": "2026-12-15T22:37:05.937Z",
  "path": "/courses",
  "method": "POST",
  "error": "Bad Request",
  "message": [
    "price must be a positive number",
    "price must be a number conforming to the specified constraints",
    "durationHours must be a positive number"
  ]
}
```

#### Комбінований випадок: від'ємна ціна + невідоме поле + значення поза `enum`

```http
> POST /courses HTTP/1.1
> Content-Type: application/json
{
  "title": " Курс Pro 16 ",
  "price": -500,
  "durationHours": 10,
  "difficultyLevel": "EXPERT",
  "instructor": "Іван Мельник",
  "unknownPayload": "hack"
}
< HTTP/1.1 400 Bad Request
< X-Response-Time: 0.36ms
< Content-Type: application/json; charset=utf-8
{
  "success": false,
  "statusCode": 400,
  "timestamp": "2026-12-15T22:37:05.945Z",
  "path": "/courses",
  "method": "POST",
  "error": "Bad Request",
  "message": [
    "property unknownPayload should not exist",
    "price must be a positive number",
    "difficultyLevel must be one of the following values: BEGINNER, MIDDLE, ADVANCED"
  ]
}
```

#### Тест 4 (query-трансформація): `?limit=2` — рядок стає числом

```http
> GET /courses?limit=2 HTTP/1.1
< HTTP/1.1 200 OK
< X-Service-Status: operational
< X-API-Version: 1.0
< X-Response-Time: 0.51ms
< Content-Type: application/json; charset=utf-8
[
  {
    "id": "course-1",
    "title": "TypeScript з нуля до NestJS",
    "price": 1999,
    "durationHours": 40,
    "difficultyLevel": "BEGINNER",
    "instructor": "Олена Коваленко",
    "slug": "typescript-z-nulia-do-nestjs"
  },
  {
    "id": "course-2",
    "title": "Node.js: просунуті патерни",
    "price": 2999,
    "durationHours": 32,
    "difficultyLevel": "ADVANCED",
    "instructor": "Андрій Шевченко",
    "slug": "node-js-prosunuti-paterny"
  }
]
```

#### Некоректний `limit` (`?limit=abc`)

```http
> GET /courses?limit=abc HTTP/1.1
< HTTP/1.1 400 Bad Request
< X-Service-Status: operational
< X-API-Version: 1.0
< X-Response-Time: 0.54ms
< Content-Type: application/json; charset=utf-8
{
  "success": false,
  "statusCode": 400,
  "timestamp": "2026-12-15T22:37:05.991Z",
  "path": "/courses?limit=abc",
  "method": "GET",
  "error": "Bad Request",
  "message": [
    "limit must not be less than 0",
    "limit must be an integer number"
  ]
}
```

#### `TrimPipe` для query-параметра: `?search=%20node%20` → `node`

```http
> GET /courses?search=%20node%20 HTTP/1.1
< HTTP/1.1 200 OK
< X-Service-Status: operational
< X-API-Version: 1.0
< X-Response-Time: 0.34ms
< Content-Type: application/json; charset=utf-8
[
  {
    "id": "course-2",
    "title": "Node.js: просунуті патерни",
    "price": 2999,
    "durationHours": 32,
    "difficultyLevel": "ADVANCED",
    "instructor": "Андрій Шевченко",
    "slug": "node-js-prosunuti-paterny"
  }
]
```

#### Неіснуючий курс — `404` в уніфікованому форматі

```http
> GET /courses/no-such-id HTTP/1.1
< HTTP/1.1 404 Not Found
< X-Response-Time: 0.24ms
< Content-Type: application/json; charset=utf-8
{
  "success": false,
  "statusCode": 404,
  "timestamp": "2026-12-15T22:37:06.007Z",
  "path": "/courses/no-such-id",
  "method": "GET",
  "error": "Not Found",
  "message": "Сутність з ID no-such-id не знайдена"
}
```

#### `PATCH`: часткове валідне оновлення (`@IsOptional`)

```http
> PATCH /courses/course-1 HTTP/1.1
> Content-Type: application/json
{
  "price": 1499.99
}
< HTTP/1.1 200 OK
< X-Response-Time: 0.42ms
< Content-Type: application/json; charset=utf-8
{
  "id": "course-1",
  "title": "TypeScript з нуля до NestJS",
  "price": 1499.99,
  "durationHours": 40,
  "difficultyLevel": "BEGINNER",
  "instructor": "Олена Коваленко",
  "slug": "typescript-z-nulia-do-nestjs"
}
```

#### `PATCH`: некоректне значення поля

```http
> PATCH /courses/course-1 HTTP/1.1
> Content-Type: application/json
{
  "price": -1
}
< HTTP/1.1 400 Bad Request
< X-Response-Time: 0.45ms
< Content-Type: application/json; charset=utf-8
{
  "success": false,
  "statusCode": 400,
  "timestamp": "2026-12-15T22:37:06.025Z",
  "path": "/courses/course-1",
  "method": "PATCH",
  "error": "Bad Request",
  "message": [
    "price must be a positive number"
  ]
}
```

#### `PATCH`: спроба змінити `id`

```http
> PATCH /courses/course-1 HTTP/1.1
> Content-Type: application/json
{
  "id": "hacked"
}
< HTTP/1.1 400 Bad Request
< X-Response-Time: 0.29ms
< Content-Type: application/json; charset=utf-8
{
  "success": false,
  "statusCode": 400,
  "timestamp": "2026-12-15T22:37:06.033Z",
  "path": "/courses/course-1",
  "method": "PATCH",
  "error": "Bad Request",
  "message": [
    "property id should not exist"
  ]
}
```

#### `POST /orders`: валідне замовлення

```http
> POST /orders HTTP/1.1
> Content-Type: application/json
{
  "productId": "course-1",
  "quantity": 2,
  "customerEmail": "student@college.edu"
}
< HTTP/1.1 201 Created
< X-Response-Time: 1.26ms
< Content-Type: application/json; charset=utf-8
{
  "orderId": "ord-31c88385-a77c-444b-883b-49a88c8d3316",
  "customerEmail": "student@college.edu",
  "productId": "course-1",
  "productTitle": "TypeScript з нуля до NestJS",
  "productSlug": "typescript-z-nulia-do-nestjs",
  "unitPrice": 1499.99,
  "quantity": 2,
  "subtotal": 2999.98,
  "taxAmount": 600,
  "total": 3599.98,
  "currency": "UAH",
  "status": "confirmed",
  "createdAt": "2026-12-15T22:37:06.042Z"
}
```

#### `POST /orders`: некоректні дані

```http
> POST /orders HTTP/1.1
> Content-Type: application/json
{
  "productId": "course-1",
  "quantity": 0,
  "customerEmail": "not-an-email"
}
< HTTP/1.1 400 Bad Request
< X-Response-Time: 0.33ms
< Content-Type: application/json; charset=utf-8
{
  "success": false,
  "statusCode": 400,
  "timestamp": "2026-12-15T22:37:06.051Z",
  "path": "/orders",
  "method": "POST",
  "error": "Bad Request",
  "message": [
    "quantity must not be less than 1",
    "customerEmail must be an email"
  ]
}
```

Спостереження:

- у тесті 1 відповідь містить `"title": "Курс NestJS з нуля"` і `"instructor": "Іван Мельник"` без зайвих пробілів — це робота `TrimPipe`; `slug` згенеровано вже з очищеної назви;
- у тесті 3 для `price: "дорого"` одразу два повідомлення (`must be a positive number` і `must be a number conforming...`) — кожен декоратор перевіряє незалежно; порядок повідомлень у масиві не гарантований;
- у всіх відповідях (навіть `400` і `404`) є заголовок `X-Response-Time`, а тіло помилки має однакову структуру незалежно від того, хто її спричинив: пайп чи сервіс.

---

## Відповіді на контрольні питання

**1. Черговість проходження запиту крізь Request Pipeline.**

Сокет приймає з'єднання, платформа (Express) розбирає HTTP-запит, і далі виконуються: (1) **Middleware** — глобальні, потім модульні; (2) **Guards** — перевірка доступу; (3) **Interceptors** (частина «до») — зокрема початок вимірювання часу; (4) **Pipes** — валідація й трансформація параметрів; (5) **Route Handler** — метод контролера та сервіси; (6) **Interceptors** (частина «після») — обробка потоку відповіді; потім відповідь надсилається клієнту. **Exception Filters** спрацьовують лише коли на будь-якому з етапів від guards до handler виникло виключення: фільтр перехоплює його й формує відповідь замість нормального завершення. У цій роботі це видно: помилка `ValidationPipe` потрапляє в `tap({ error })` інтерцептора, а потім її обробляє `GlobalExceptionFilter`.

**2. Опції `whitelist` та `forbidNonWhitelisted`. Від якої атаки захищають?**

`whitelist: true` автоматично видаляє з вхідного об'єкта властивості, які не позначені жодним декоратором у DTO. `forbidNonWhitelisted: true` замість мовчазного видалення повертає `400 Bad Request` із повідомленням `property … should not exist`. Разом вони захищають від **mass assignment / over-posting**: коли зловмисник додає до запиту поля на кшталт `id`, `isAdmin`, `role`, `price`, сподіваючись, що сервер запише їх у модель. У роботі це видно в тестах 2 і `PATCH` із полем `id`.

**3. Що робить `transform: true`? Чому без неї `@Query()` та `@Param()` залишаються рядками?**

Опція змушує `ValidationPipe` повертати не «сирий» об'єкт, а екземпляр класу DTO (через `plainToInstance`), а для примітивних параметрів — приводити значення до типу, оголошеного в сигнатурі методу. Значення з URL (query та route params) за протоколом HTTP завжди текстові, тому без трансформації в обробник потрапляє рядок `"5"`, а не число `5`. У роботі `?limit=2` після трансформації дає `number`, що підтверджує лог `(number)`.

**4. Різниця між Middleware та Interceptor. Коли що обирати?**

Middleware — це функція рівня Express, яка виконується до маршрутизації; має доступ лише до `req`, `res`, `next`, але не знає, який обробник буде викликано. Interceptor — клас Nest із доступом до `ExecutionContext` (клас, метод, метадані) і до RxJS-потоку відповіді, тож може виконувати код і до, і після обробника, змінювати відповідь, кешувати, застосовувати таймаут. Middleware обирають для наскрізних низькорівневих задач (логування HTTP-трафіку, CORS, парсинг, request-id). Interceptor — коли потрібні контекст обробника або перетворення результату (метрики за маршрутами, серіалізація, кеш, `X-Response-Time`).

**5. Призначення `PipeTransform`. Аргументи `transform(value, metadata)`.**

`PipeTransform` — контракт для пайпів: клас має метод `transform`, що отримує значення та повертає перетворене значення або кидає виключення. Аргументи: `value` — вхідні дані параметра; `metadata: ArgumentMetadata` — опис параметра: `type` (`'body'`, `'query'`, `'param'` або `'custom'`), `metatype` (клас DTO або тип параметра) і `data` (рядок із декоратора, наприклад `'id'`). У `TrimPipe` за `metadata.type` пропускаються `custom`-параметри.

**6. Як працює `@Catch(HttpException)`? Як отримати об'єкти Express через `host.switchToHttp()`?**

Декоратор `@Catch(...)` вказує, які типи виключень обробляє фільтр; для інших фільтр не викликається (можна передати кілька типів, а `@Catch()` без аргументів ловить усе). Метод `catch(exception, host)` отримує виключення та `ArgumentsHost`, що абстрагує транспорт. `host.switchToHttp()` перемикає контекст у HTTP-режим, після чого `getRequest<Request>()` і `getResponse<Response>()` повертають платформні об'єкти Express, з яких фільтр бере `url`, `method` та викликає `response.status(...).json(...)`.

**7. Як пов'язати `ValidationPipe` з `class-transformer` для вкладених об'єктів (`@ValidateNested()`)?**

Для вкладеного об'єкта потрібні два декоратори: `@ValidateNested()` (class-validator: «перевір внутрішній об'єкт») і `@Type(() => ChildDto)` (class-transformer: «створи з вкладеного JSON екземпляр `ChildDto`»). Без `@Type` вкладений об'єкт лишиться звичайним об'єктом без метаданих валідації і правила не спрацюють. `ValidationPipe` із `transform: true` використовує `class-transformer` для створення екземпляра DTO, а потім передає його в `class-validator`. Приклад:

```typescript
class LessonDto {
  @IsString() title: string;
  @IsPositive() minutes: number;
}

class CreateCourseWithLessonsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LessonDto)
  lessons: LessonDto[];
}
```

**8. Як `tap()` в інтерцепторі виконує дію над потоком відповіді, не змінюючи тіло?**

`next.handle()` повертає `Observable` з результатом обробника. Оператор `tap()` підписується на цей потік і виконує побічну дію (запис у лог, встановлення заголовка) для кожного значення, а значення без змін передає далі в потік. На відміну від `map()`, він нічого не перетворює, тому тіло відповіді не змінюється. У `TimingInterceptor` `tap()` рахує час і ставить `X-Response-Time`; через `error`-гілку те саме відбувається, коли потік завершується помилкою.

---

## Висновки

До проєкту каталогу курсів інтегровано повний Request Pipeline: декларативну валідацію DTO за правилами варіанта 9 (`@IsPositive()` для `durationHours`, `@IsEnum` для `difficultyLevel`), глобальний `ValidationPipe` із `whitelist`, `forbidNonWhitelisted` і `transform`, власний `TrimPipe`, `HttpLoggingMiddleware`, `GlobalExceptionFilter` та `TimingInterceptor`. Усі помилки тепер мають єдину структуру, зайві поля блокуються, дані очищаються від пробілів, а кожен запит залишає слід у логах із затримкою. Збірка, лінтер, 12 unit- та 10 e2e-тестів проходять, усі сценарії `requests.http` перевірені на запущеному сервері. Виконано всі три рівні завдання.

Обмеження, про які варто знати: фільтр за завданням ловить лише `HttpException`, тому непередбачені помилки (`500`) обробляє стандартний обробник Nest в іншому форматі; їх можна покрити додатковим фільтром `@Catch()`.
