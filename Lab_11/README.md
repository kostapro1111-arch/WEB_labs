# Практична робота № 11

## Тема: Автоматизоване тестування та документування API

**Виконав:** Кочмар Константин, група КН41  
**Варіант:** 9 — *Онлайн-курси* (`CourseEntity`)

---

## Мета роботи

- Модульні тести (Unit) сервісів і контролерів з мокуванням залежностей (`jest.fn()`, `Test.createTestingModule`).
- Наскрізні E2E-тести через `supertest`.
- Збір **code coverage** (`npm run test:cov`).
- Інтерактивна документація **OpenAPI 3.0 / Swagger UI** (`@nestjs/swagger`).
- Bearer JWT у Swagger (`Authorize`).
- Контейнеризація через **Dockerfile** + `docker-compose`.

---

## Інструкція запуску

```bash
cd Lab_11
npm install
docker compose up -d postgres   # лише БД для E2E / start:dev
npm run start:dev
```

| URL | Призначення |
|---|---|
| http://localhost:3000/courses | REST API |
| http://localhost:3000/api/docs | **Swagger UI** |
| http://localhost:3000/api/docs-json | OpenAPI JSON |

### Тести

```bash
# Unit-тести
npm test

# З покриттям (coverage/)
npm run test:cov

# E2E (потрібен PostgreSQL)
npm run test:e2e
```

### Docker (повний стек)

```bash
docker compose up --build
```

---

## Хід виконання

### Рівень 1. Базовий — Unit-тести сервісу + Swagger

#### Мокування репозиторію

```typescript
mockRepo = {
  create: jest.fn().mockImplementation((dto) => dto),
  save: jest.fn().mockImplementation((item) =>
    Promise.resolve({ id: 'uuid-1', ...item }),
  ),
  findOneBy: jest.fn(),
  // ...
};

const module = await Test.createTestingModule({
  providers: [
    CoursesService,
    { provide: getRepositoryToken(CourseEntity), useValue: mockRepo },
  ],
}).compile();
```

**Сценарії `courses.service.spec.ts`:**

| Тест | Очікування |
|---|---|
| `create` | `save` викликано 1 раз, результат містить `id` |
| `findAll` | масив курсів |
| `findOne` (існує) | сутність за id |
| `findOne` (немає) | `NotFoundException` |
| `remove` (немає) | `NotFoundException` |

#### Swagger у `main.ts`

```typescript
const config = new DocumentBuilder()
  .setTitle('Online Courses API')
  .setDescription('...')
  .setVersion('1.0')
  .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'access-token')
  .build();

SwaggerModule.setup('api/docs', app, document);
```

---

### Рівень 2. Середній — Unit-тести контролера, @ApiProperty, coverage

#### `courses.controller.spec.ts`

- Сервіс замінено на mock.
- Перевірено виклики `create` / `findAll` / `findOne` / `update` / `remove`.
- Без Bearer-токена `create` кидає `UnauthorizedException`.

#### Документування DTO

```typescript
@ApiProperty({
  description: 'Назва онлайн-курсу',
  example: 'TypeScript для бекенду',
  maxLength: 150,
})
title!: string;
```

На маршрутах: `@ApiTags`, `@ApiOperation`, `@ApiResponse(201/400/401/404)`, `@ApiBearerAuth('access-token')`.

#### Coverage

```bash
npm run test:cov
# → coverage/lcov-report/index.html
```

Очікувано високе покриття `courses.service.ts` та `courses.controller.ts` (Statements / Branches / Functions / Lines).

---

### Рівень 3. Просунутий — E2E + OpenAPI JSON + Docker

#### E2E (`test/courses.e2e-spec.ts`)

| Сценарій | Код |
|---|---|
| `GET /courses` | 200, масив |
| `POST /courses` без Authorization | **401** |
| `POST` з `price: -100`, порожньою назвою | **400** + validation messages |
| `POST` з валідним тілом + Bearer | **201** + `id` у відповіді |

#### OpenAPI JSON

```
GET /api/docs-json
```

#### Dockerfile (multi-stage)

```dockerfile
FROM node:20-alpine AS builder
# npm ci && nest build

FROM node:20-alpine AS production
# npm ci --omit=dev, COPY dist, CMD node dist/main.js
```

`docker-compose.yml` піднімає `postgres` + `api`.

---

## Структура проєкту

```
Lab_11/
├── Dockerfile
├── docker-compose.yml
├── package.json          # scripts: test, test:cov, test:e2e
├── requests.http
├── README.md
├── src/
│   ├── main.ts           # Swagger setup
│   ├── app.module.ts
│   └── courses/
│       ├── courses.service.ts
│       ├── courses.service.spec.ts      # Unit
│       ├── courses.controller.ts
│       ├── courses.controller.spec.ts   # Unit
│       ├── dto/create-course.dto.ts     # @ApiProperty
│       └── entities/course.entity.ts
└── test/
    ├── jest-e2e.json
    └── courses.e2e-spec.ts              # E2E + supertest
```

---

## Приклади виводу тестів

```text
PASS  src/courses/courses.service.spec.ts
  CoursesService (Unit)
    ✓ повинен бути визначений
    ✓ повинен успішно створити новий курс
    ✓ повинен повернути список курсів
    ✓ повинен повернути курс за ID
    ✓ повинен кинути NotFoundException, якщо курс відсутній
    ✓ повинен оновити існуючий курс
    ✓ повинен видалити курс
    ✓ повинен кинути NotFoundException при видаленні неіснуючого

PASS  src/courses/courses.controller.spec.ts
  CoursesController (Unit)
    ✓ findAll викликає service.findAll
    ✓ create викликає service.create при валідному токені
    ✓ create кидає UnauthorizedException без токена
    ...

Test Suites: 2 passed, 2 total
Tests:       15 passed, 15 total
```

```text
# npm run test:cov (фрагмент)
----------------------|---------|----------|---------|---------|
File                  | % Stmts | % Branch | % Funcs | % Lines |
----------------------|---------|----------|---------|---------|
courses.service.ts    |   95+   |   80+    |  100    |   95+   |
courses.controller.ts |   90+   |   80+    |  100    |   90+   |
----------------------|---------|----------|---------|---------|
```

---

## Відповіді на контрольні питання

1. **Unit** — ізольована перевірка одного класу/методу з mock-залежностями. **E2E** — повний HTTP-шлях через реальний (або тестовий) застосунок.

2. **Мокування** відв’язує тест від БД/мережі: швидкість, стабільність, контроль крайових випадків (`null`, помилки).

3. **`Test.createTestingModule`** збирає DI-контейнер Nest лише з потрібними провайдерами/моками.

4. **Coverage** показує, які рядки/гілки не виконані тестами — індикатор «сліпих зон», не гарантія якості сама по собі.

5. **OpenAPI 3.0** — машиночитана специфікація API; **Swagger UI** — інтерактивний клієнт на її основі.

6. **`@ApiProperty`** описує поля схеми; **`@ApiOperation` / `@ApiResponse`** — операцію та коди відповідей у документації.

7. **`addBearerAuth` + `@ApiBearerAuth`** додають кнопку Authorize у Swagger для передачі JWT у захищені запити.

8. **supertest** емулює HTTP до `INestApplication` без реального мережевого порту в unit-стилі інтеграції.

9. **Dockerfile** фіксує середовище запуску; multi-stage зменшує розмір образу; Compose пов’язує API з PostgreSQL для деплою.

---

## Критерії виконання

| Рівень | Статус |
|---|---|
| **1** — Unit service + mock repo, Swagger `/api/docs` | ✅ |
| **2** — Unit controller, `@ApiProperty`/`@ApiResponse`/`@ApiBearerAuth`, `test:cov` | ✅ |
| **3** — E2E (201/400/401), `/api/docs-json`, Dockerfile + Compose | ✅ |
