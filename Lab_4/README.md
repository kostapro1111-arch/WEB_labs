# Практична робота № 4

## Тема: Розроблення REST-ендпоінтів засобами NestJS

| | |
|---|---|
| **Студент** | Кочмар Константин |
| **Група** | КН41 |
| **Варіант** | 9 — Онлайн-курси та підписки |
| **Ресурс** | `/courses` |
| **Поля `CreateDto`** | `title`, `price`, `durationHours`, `difficultyLevel`, `instructor` |
| **Виконано рівні** | 1 (базовий), 2 (повний CRUD + сервіс), 3 (query-фільтрація, заголовки, API-тестування) |

---

## Мета роботи

Опанувати модульну архітектуру NestJS, інверсію керування (IoC) та Dependency Injection; навчитися створювати проєкт через `@nestjs/cli`; розробляти REST-контролери з декораторами `@Get`, `@Post`, `@Patch`, `@Delete`; витягувати дані із запитів через `@Param`, `@Query`, `@Body`; описувати контракти через DTO; інкапсулювати бізнес-логіку в сервісі з in-memory сховищем; налаштовувати HTTP-статуси, заголовки та виключення.

## Опис проєкту

REST API для керування курсами інтернет-магазину онлайн-освіти (варіант 9). Реалізовано повний CRUD для ресурсу `/courses`:

| Метод | Маршрут | Дія | Успішний статус |
|---|---|---|---|
| `GET` | `/courses?search=&limit=` | список із пошуком за назвою та обмеженням кількості | `200 OK` |
| `GET` | `/courses/:id` | один курс за `id` | `200 OK` |
| `POST` | `/courses` | створення курсу | `201 Created` |
| `PATCH` | `/courses/:id` | часткове оновлення | `200 OK` |
| `DELETE` | `/courses/:id` | видалення | `204 No Content` |

Помилки: `404 Not Found` (курс не знайдено) та `400 Bad Request` (некоректні або відсутні поля, некоректний `limit`). На `GET /courses` додаються заголовки `X-API-Version: 1.0` та `X-Service-Status: operational`.

## Технічне забезпечення

- Node.js **20.11+** (актуальний NestJS 12 не підтримує Node 18) та npm
- NestJS 12 (`@nestjs/cli`), TypeScript, ESM-модулі
- VS Code + розширення **REST Client** (файл `requests.http`) або `curl`/Postman
- Git

## Структура проєкту

```text
Lab_4/
├── src/
│   ├── courses/
│   │   ├── dto/
│   │   │   ├── create-course.dto.ts
│   │   │   └── update-course.dto.ts
│   │   ├── entities/
│   │   │   └── course.entity.ts
│   │   ├── courses.controller.ts
│   │   └── courses.service.ts
│   ├── app.controller.ts
│   ├── app.controller.spec.ts
│   ├── app.module.ts
│   ├── app.service.ts
│   └── main.ts
├── test/
│   └── app.e2e-spec.ts
├── requests.http              # набір тестових запитів для REST Client
├── nest-cli.json
├── package.json
├── tsconfig.json
├── tsconfig.build.json
└── README.md
```

## Інструкція запуску

```bash
# 1. Клонувати репозиторій і перейти в папку практичної
git clone <URL-вашого-репозиторію>
cd <папка-репозиторію>/Lab_4

# 2. Встановити залежності
npm install

# 3. Запустити сервер у режимі розробки (з автоперезапуском)
npm run start:dev
# сервер доступний за адресою http://localhost:3000

# 4. У VS Code відкрити requests.http і натискати "Send Request"
#    (або виконати запити через curl / Postman)

# Додатково
npm run build      # компіляція в dist/
npm run start:prod # запуск зібраної версії
npm test           # unit-тести
npm run lint       # лінтер
```

## Хід виконання (команди CLI)

```bash
# Рівень 1: створення проєкту
npx @nestjs/cli new online-store --strict --package-manager npm

# Генерація контролера та сервісу ресурсу (--no-spec: без файлів тестів)
npx @nestjs/cli g co courses --no-spec
npx @nestjs/cli g s courses --no-spec
```

Після генерації CLI автоматично зареєстрував `CoursesController` у масиві `controllers`, а `CoursesService` — у масиві `providers` кореневого `AppModule`.

> Примітка: проєкт створено актуальною версією CLI, тому імпорти у файлах мають суфікс `.js` (`./courses.service.js`). Це вимога ESM-режиму `nodenext`, а не помилка.

---

## Реалізація

### Кореневий модуль і точка входу

**`src/app.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { CoursesController } from './courses/courses.controller.js';
import { CoursesService } from './courses/courses.service.js';

@Module({
  imports: [],
  controllers: [AppController, CoursesController],
  providers: [AppService, CoursesService],
})
export class AppModule {}
```

**`src/main.ts`**

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
```


`main.ts` створює застосунок через `NestFactory.create(AppModule)` та запускає HTTP-сервер на порту 3000. `AppModule` об'єднує контролери й провайдери — це корінь графа залежностей для IoC-контейнера.

### Сутність та DTO-контракти (Рівень 1)

**`src/courses/entities/course.entity.ts`**

```typescript
/** Рівень складності курсу. */
export enum DifficultyLevel {
  Beginner = 'beginner',
  Intermediate = 'intermediate',
  Advanced = 'advanced',
}

/** Сутність варіанта 9: онлайн-курс. */
export class Course {
  id: string;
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


DTO оголошені як **класи**, а не інтерфейси: класи існують у JavaScript після компіляції, тому їх можна використати для рантайм-валідації та як токени метаданих. `UpdateCourseDto` має всі поля необов'язковими (`?`), бо `PATCH` змінює лише передані поля.

### Сервіс з in-memory сховищем (Рівень 2)

**`src/courses/courses.service.ts`**

```typescript
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { Course, DifficultyLevel } from './entities/course.entity.js';

/** Поля, які дозволено змінювати через PATCH (id змінити не можна). */
const UPDATABLE_FIELDS = [
  'title',
  'price',
  'durationHours',
  'difficultyLevel',
  'instructor',
] as const;

@Injectable()
export class CoursesService {
  /** In-memory сховище з початковими тестовими записами. */
  private items: Course[] = [
    {
      id: '1',
      title: 'TypeScript з нуля до NestJS',
      price: 1999,
      durationHours: 40,
      difficultyLevel: DifficultyLevel.Beginner,
      instructor: 'Олена Коваленко',
    },
    {
      id: '2',
      title: 'Node.js: просунуті патерни',
      price: 2999,
      durationHours: 32,
      difficultyLevel: DifficultyLevel.Advanced,
      instructor: 'Андрій Шевченко',
    },
    {
      id: '3',
      title: 'Основи Git та GitHub',
      price: 499,
      durationHours: 8,
      difficultyLevel: DifficultyLevel.Beginner,
      instructor: 'Марія Бондаренко',
    },
  ];

  /** Усі курси з необов'язковим пошуком за назвою та обмеженням кількості. */
  findAll(search?: string, limit?: string): Course[] {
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

  findOne(id: string): Course {
    const course = this.items.find((c) => c.id === id);
    if (!course) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return course;
  }

  create(dto: CreateCourseDto): Course {
    this.assertCreatePayload(dto);

    const course: Course = {
      id: randomUUID(),
      title: dto.title,
      price: dto.price,
      durationHours: dto.durationHours,
      difficultyLevel: dto.difficultyLevel,
      instructor: dto.instructor,
    };
    this.items.push(course);
    return course;
  }

  update(id: string, dto: UpdateCourseDto): Course {
    const course = this.findOne(id);

    // Оновлюємо лише передані поля з білого списку (id змінити неможливо)
    const patch: Partial<Course> = {};
    for (const field of UPDATABLE_FIELDS) {
      if (dto[field] !== undefined) {
        Object.assign(patch, { [field]: dto[field] });
      }
    }
    this.assertValidFields(patch);

    Object.assign(course, patch);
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
  private assertValidFields(data: Partial<Course>): void {
    const errors: string[] = [];

    if (data.title !== undefined && !this.isNonEmptyString(data.title)) {
      errors.push('title має бути непорожнім рядком');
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


Ключові рішення:

- Сховище — приватний масив `items` із трьома початковими курсами (`id` = `"1"`, `"2"`, `"3"`).
- `findOne` кидає `NotFoundException`, тому `update` і `remove` отримують перевірку існування «безкоштовно».
- `create` генерує унікальний `id` через `randomUUID()` і перевіряє наявність та коректність усіх п'яти полів (`400 Bad Request` при помилці).
- `update` змінює лише передані поля з білого списку `UPDATABLE_FIELDS`, тому поле `id` змінити через тіло запиту неможливо.
- `findAll` фільтрує за підрядком у `title` через `toLowerCase()` (без урахування регістру) та обмежує видачу параметром `limit` (Рівень 3).

### Контролер (Рівні 1–3)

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
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CoursesService } from './courses.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { Course } from './entities/course.entity.js';

@Controller('courses')
export class CoursesController {
  // Dependency Injection: екземпляр сервісу надає IoC-контейнер NestJS
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @Header('X-API-Version', '1.0')
  @Header('X-Service-Status', 'operational')
  findAll(
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ): Course[] {
    return this.coursesService.findAll(search, limit);
  }

  @Get(':id')
  findOne(@Param('id') id: string): Course {
    return this.coursesService.findOne(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createCourseDto: CreateCourseDto): Course {
    return this.coursesService.create(createCourseDto);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCourseDto: UpdateCourseDto,
  ): Course {
    return this.coursesService.update(id, updateCourseDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): void {
    this.coursesService.remove(id);
  }
}
```


Ключові рішення:

- `constructor(private readonly coursesService: CoursesService)` — constructor injection: екземпляр сервісу створює та передає IoC-контейнер NestJS.
- Контролер лише делегує виклики сервісу й не містить бізнес-логіки.
- `@HttpCode(HttpStatus.CREATED)` для `POST` та `@HttpCode(HttpStatus.NO_CONTENT)` для `DELETE` задають статуси явно.
- `@Header('X-API-Version', '1.0')` і `@Header('X-Service-Status', 'operational')` додають службові заголовки до відповіді `GET /courses`.

### Файл `requests.http` для REST Client

**`requests.http`**

```http
@baseUrl = http://localhost:3000

### 1. Отримати список усіх курсів (перевірка заголовків X-API-Version, X-Service-Status)
GET {{baseUrl}}/courses

### 2. Пошук за підрядком у назві (без урахування регістру)
GET {{baseUrl}}/courses?search=node

### 3. Пошук + обмеження кількості (повертається лише 1 запис)
GET {{baseUrl}}/courses?search=e&limit=1

### 4. Успішне отримання існуючого запису
GET {{baseUrl}}/courses/1

### 5. Неіснуючий запис -> 404 Not Found
GET {{baseUrl}}/courses/99999

### 6. Створення курсу -> 201 Created
POST {{baseUrl}}/courses
Content-Type: application/json

{
  "title": "React для початківців",
  "price": 1299,
  "durationHours": 24,
  "difficultyLevel": "beginner",
  "instructor": "Іван Мельник"
}

### 7. Створення з неповними даними -> 400 Bad Request
POST {{baseUrl}}/courses
Content-Type: application/json

{
  "title": "Курс без ціни"
}

### 8. Часткове оновлення (замініть 1 на id існуючого курсу)
PATCH {{baseUrl}}/courses/1
Content-Type: application/json

{
  "price": 1499
}

### 9. Видалення -> 204 No Content (замініть 3 на id існуючого курсу)
DELETE {{baseUrl}}/courses/3

### 10. Повторне видалення -> 404 Not Found
DELETE {{baseUrl}}/courses/3
```


---

## Результати тестування

Усі запити виконано до запущеного сервера; нижче наведено реальний вивід. Сервер перед тестом стартував зі свіжим in-memory сховищем (3 початкові курси).

### Запуск застосунку

```text
[Nest] 650  - 12/15/2026, 10:21:45 PM     LOG [NestFactory] Starting Nest application...
[Nest] 650  - 12/15/2026, 10:21:45 PM     LOG [InstanceLoader] AppModule dependencies initialized +6ms
[Nest] 650  - 12/15/2026, 10:21:45 PM     LOG [RoutesResolver] AppController {/}: +3ms
[Nest] 650  - 12/15/2026, 10:21:45 PM     LOG [RouterExplorer] Mapped {/, GET} route +1ms
[Nest] 650  - 12/15/2026, 10:21:45 PM     LOG [RoutesResolver] CoursesController {/courses}: +0ms
[Nest] 650  - 12/15/2026, 10:21:45 PM     LOG [RouterExplorer] Mapped {/courses, GET} route +1ms
[Nest] 650  - 12/15/2026, 10:21:45 PM     LOG [RouterExplorer] Mapped {/courses/:id, GET} route +0ms
[Nest] 650  - 12/15/2026, 10:21:45 PM     LOG [RouterExplorer] Mapped {/courses, POST} route +1ms
[Nest] 650  - 12/15/2026, 10:21:45 PM     LOG [RouterExplorer] Mapped {/courses/:id, PATCH} route +0ms
[Nest] 650  - 12/15/2026, 10:21:45 PM     LOG [RouterExplorer] Mapped {/courses/:id, DELETE} route +0ms
[Nest] 650  - 12/15/2026, 10:21:45 PM     LOG [NestApplication] Nest application successfully started +1ms
```

У логах видно, що `CoursesController` зареєстровано з усіма п'ятьма маршрутами: `GET /courses`, `GET /courses/:id`, `POST /courses`, `PATCH /courses/:id`, `DELETE /courses/:id`.

### Перевірка збірки, тестів і лінтера

```text
$ npm run build   -> без помилок
$ npm test        -> Test Files 1 passed (1), Tests 1 passed (1)
$ npm run lint    -> Found 0 warnings and 0 errors.
```

### Тестування ендпоінтів

Символи `>` позначають запит, `<` — відповідь сервера.

#### 1. Список усіх курсів (+ службові заголовки `X-API-Version`, `X-Service-Status`)

```http
> GET /courses HTTP/1.1
< HTTP/1.1 200 OK
< X-Service-Status: operational
< X-API-Version: 1.0
< Content-Type: application/json; charset=utf-8
< Content-Length: 489
[
  {
    "id": "1",
    "title": "TypeScript з нуля до NestJS",
    "price": 1999,
    "durationHours": 40,
    "difficultyLevel": "beginner",
    "instructor": "Олена Коваленко"
  },
  {
    "id": "2",
    "title": "Node.js: просунуті патерни",
    "price": 2999,
    "durationHours": 32,
    "difficultyLevel": "advanced",
    "instructor": "Андрій Шевченко"
  },
  {
    "id": "3",
    "title": "Основи Git та GitHub",
    "price": 499,
    "durationHours": 8,
    "difficultyLevel": "beginner",
    "instructor": "Марія Бондаренко"
  }
]
```

#### 2. Пошук за підрядком у назві (регістр не враховується)

```http
> GET /courses?search=NODE HTTP/1.1
< HTTP/1.1 200 OK
< X-Service-Status: operational
< X-API-Version: 1.0
< Content-Type: application/json; charset=utf-8
< Content-Length: 171
[
  {
    "id": "2",
    "title": "Node.js: просунуті патерни",
    "price": 2999,
    "durationHours": 32,
    "difficultyLevel": "advanced",
    "instructor": "Андрій Шевченко"
  }
]
```

#### 3. Пошук + `limit`

```http
> GET /courses?search=e&limit=1 HTTP/1.1
< HTTP/1.1 200 OK
< X-Service-Status: operational
< X-API-Version: 1.0
< Content-Type: application/json; charset=utf-8
< Content-Length: 163
[
  {
    "id": "1",
    "title": "TypeScript з нуля до NestJS",
    "price": 1999,
    "durationHours": 40,
    "difficultyLevel": "beginner",
    "instructor": "Олена Коваленко"
  }
]
```

#### 4. Успішне отримання існуючого запису

```http
> GET /courses/1 HTTP/1.1
< HTTP/1.1 200 OK
< Content-Type: application/json; charset=utf-8
< Content-Length: 161
{
  "id": "1",
  "title": "TypeScript з нуля до NestJS",
  "price": 1999,
  "durationHours": 40,
  "difficultyLevel": "beginner",
  "instructor": "Олена Коваленко"
}
```

#### 5. Неіснуючий запис — `404 Not Found`

```http
> GET /courses/99999 HTTP/1.1
< HTTP/1.1 404 Not Found
< Content-Type: application/json; charset=utf-8
< Content-Length: 101
{
  "message": "Сутність з ID 99999 не знайдена",
  "error": "Not Found",
  "statusCode": 404
}
```

#### 6. Створення курсу — `201 Created`

```http
> POST /courses HTTP/1.1
> Content-Type: application/json
{
  "title": "React для початківців",
  "price": 1299,
  "durationHours": 24,
  "difficultyLevel": "beginner",
  "instructor": "Іван Мельник"
}
< HTTP/1.1 201 Created
< Content-Type: application/json; charset=utf-8
< Content-Length: 191
{
  "id": "307be487-dfc4-4639-87a0-f6d91095cc85",
  "title": "React для початківців",
  "price": 1299,
  "durationHours": 24,
  "difficultyLevel": "beginner",
  "instructor": "Іван Мельник"
}
```

#### 7. Неповне тіло запиту — `400 Bad Request`

```http
> POST /courses HTTP/1.1
> Content-Type: application/json
{
  "title": "Курс без ціни"
}
< HTTP/1.1 400 Bad Request
< Content-Type: application/json; charset=utf-8
< Content-Length: 153
{
  "message": "Відсутні обов’язкові поля: price, durationHours, difficultyLevel, instructor",
  "error": "Bad Request",
  "statusCode": 400
}
```

#### 8. Некоректні значення полів — `400 Bad Request`

```http
> POST /courses HTTP/1.1
> Content-Type: application/json
{
  "title": "X",
  "price": -5,
  "durationHours": 10,
  "difficultyLevel": "expert",
  "instructor": "Y"
}
< HTTP/1.1 400 Bad Request
< Content-Type: application/json; charset=utf-8
< Content-Length: 212
{
  "message": [
    "price має бути невід’ємним числом",
    "difficultyLevel має бути одним зі значень: beginner, intermediate, advanced"
  ],
  "error": "Bad Request",
  "statusCode": 400
}
```

#### 9. Часткове оновлення (`PATCH`); спроба підмінити `id` ігнорується

```http
> PATCH /courses/1 HTTP/1.1
> Content-Type: application/json
{
  "price": 1499,
  "id": "hacked"
}
< HTTP/1.1 200 OK
< Content-Type: application/json; charset=utf-8
< Content-Length: 161
{
  "id": "1",
  "title": "TypeScript з нуля до NestJS",
  "price": 1499,
  "durationHours": 40,
  "difficultyLevel": "beginner",
  "instructor": "Олена Коваленко"
}
```

#### 10. Некоректний `limit` — `400 Bad Request`

```http
> GET /courses?limit=abc HTTP/1.1
< HTTP/1.1 400 Bad Request
< X-Service-Status: operational
< X-API-Version: 1.0
< Content-Type: application/json; charset=utf-8
< Content-Length: 139
{
  "message": "Параметр limit має бути невід’ємним цілим числом",
  "error": "Bad Request",
  "statusCode": 400
}
```

#### 11. Видалення — `204 No Content`

```http
> DELETE /courses/3 HTTP/1.1
< HTTP/1.1 204 No Content
```

#### 12. Повторне видалення — `404 Not Found`

```http
> DELETE /courses/3 HTTP/1.1
< HTTP/1.1 404 Not Found
< Content-Type: application/json; charset=utf-8
< Content-Length: 97
{
  "message": "Сутність з ID 3 не знайдена",
  "error": "Not Found",
  "statusCode": 404
}
```

---

## Відповіді на контрольні питання

**1. Що таке інверсія керування (IoC) та як Dependency Injection реалізований у NestJS?**

Інверсія керування — це принцип, за яким клас не створює свої залежності сам (`new CoursesService()`), а отримує їх ззовні; керування створенням об'єктів «інвертується» на користь фреймворку. У NestJS цю роль виконує IoC-контейнер. Клас позначається `@Injectable()` і реєструється як провайдер у модулі (`providers`). Контролер оголошує залежність у конструкторі (`constructor(private readonly coursesService: CoursesService)`), а Nest за метаданими типів сам створює єдиний екземпляр сервісу та передає його. Це спрощує тестування (залежність легко підмінити) і зменшує зв'язність коду.

**2. Різниця між модулем (`@Module`), контролером (`@Controller`) та провайдером (`@Injectable`).**

- **Модуль** — організаційна одиниця, що групує споріднені контролери та провайдери й описує, що експортується та імпортується (`AppModule`).
- **Контролер** — приймає HTTP-запит, виконує маршрутизацію, витягує дані з запиту й повертає відповідь; бізнес-логіки не містить.
- **Провайдер (сервіс)** — інкапсулює бізнес-логіку та роботу зі сховищем; впроваджується в інші класи через DI.

**3. Чому DTO створюють класами, а не інтерфейсами?**

Інтерфейси TypeScript існують лише на етапі компіляції й повністю зникають у JavaScript. Класи зберігаються в скомпільованому коді, тому: Nest може прочитати їхні метадані (`design:paramtypes`); до класів можна підключити рантайм-валідацію (`class-validator`, `ValidationPipe`) та перетворення; клас можна використати як токен. Інтерфейс не дає жодної перевірки під час виконання.

**4. Які декоратори витягують дані із запиту? Приклади.**

- `@Param('id')` — параметр маршруту: `GET /courses/:id` -> `findOne(@Param('id') id: string)`;
- `@Query('search')` — query-рядок: `GET /courses?search=node` -> `findAll(@Query('search') search?: string)`;
- `@Body()` — тіло запиту: `create(@Body() dto: CreateCourseDto)`;
- `@Headers('authorization')` — заголовок запиту.

**5. Який статус за замовчуванням повертають GET, POST, DELETE? Як його змінити?**

За замовчуванням `GET` повертає `200 OK`, `POST` — `201 Created`, `DELETE` — `200 OK`. Щоб змінити, додають `@HttpCode(...)` над методом, наприклад `@HttpCode(HttpStatus.NO_CONTENT)` для `DELETE` (тоді відповідь `204` без тіла). У роботі `POST` явно позначено `@HttpCode(HttpStatus.CREATED)`.

**6. Як працює вбудована обробка виключень? Що отримає клієнт при `NotFoundException`?**

Нехандлені виключення перехоплює вбудований глобальний exception filter. Виключення, успадковані від `HttpException`, він перетворює на HTTP-відповідь із відповідним статусом. Для `throw new NotFoundException('...')` клієнт отримає статус `404` і JSON `{ "message": "...", "error": "Not Found", "statusCode": 404 }` (див. сценарій 5). Невідомі помилки перетворюються на `500 Internal Server Error`.

**7. Як додати кастомний заголовок через `@Header()`?**

Декоратор ставлять над методом контролера: `@Header('X-API-Version', '1.0')`. Перший аргумент — назва заголовка, другий — значення. Декількох заголовків можна додати кілька декораторів поспіль. У роботі це зроблено для `GET /courses` (`X-API-Version` та `X-Service-Status`), що видно в усіх відповідях сценаріїв 1–3.

**8. Різниця між PUT та PATCH.**

`PUT` повністю замінює ресурс: клієнт надсилає повне представлення, а відсутні поля вважаються видаленими або скиданими; метод ідемпотентний. `PATCH` застосовує часткове оновлення: передаються лише ті поля, що змінюються, решта лишається без змін. Для оновлення окремих полів курсу (наприклад, лише `price`) використано `PATCH`.

---

## Висновки

Створено NestJS-проєкт через `@nestjs/cli` та реалізовано повний REST CRUD для ресурсу `/courses` (варіант 9): типізовані DTO-класи, сервіс з in-memory сховищем, ін'єкцію залежностей через конструктор, явні HTTP-статуси (`201`, `204`), виключення `NotFoundException` та `BadRequestException`, пошук і обмеження кількості через query-параметри, а також службові заголовки відповіді. Проєкт збирається без помилок, лінтер і тести проходять, усі сценарії з файлу `requests.http` перевірені на запущеному сервері. Виконано всі три рівні завдання.
