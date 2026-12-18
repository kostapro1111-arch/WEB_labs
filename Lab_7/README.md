# Практична робота № 7

## Тема: Реалізація операцій CRUD засобами TypeORM та PostgreSQL

**Виконав:** Кочмар Константин, група КН41  
**Варіант:** 9 — *Онлайн-курси та підписки* (`CourseEntity`)

---

## Мета роботи

- Інтегрувати PostgreSQL у застосунок NestJS за допомогою Docker Compose.
- Опанувати TypeORM: сутності, типи колонок PostgreSQL, UUID, колонки аудиту (`@CreateDateColumn`, `@UpdateDateColumn`, `@DeleteDateColumn`).
- Замінити in-memory сховище на персистентне через `@InjectRepository()` та `Repository<T>`.
- Реалізувати offset-пагінацію (`skip`/`take`), фільтрацію та сортування, а також м'яке видалення (soft delete) з відновленням.

## Варіант 9

| Категорія | Entity | Колонки та типи PostgreSQL |
|---|---|---|
| Онлайн-курси та підписки | `CourseEntity` | `title: varchar(150)`, `price: decimal(10,2)`, `durationHours: integer`, `difficultyLevel: enum('BEGINNER','MIDDLE','ADVANCED')`, `instructor: varchar(100)` |

## Структура проєкту

```text
practical-7/
├── docker-compose.yml
├── package.json
├── nest-cli.json
├── tsconfig.json
├── tsconfig.build.json
├── requests.http
├── README.md
└── src/
    ├── main.ts
    ├── app.module.ts
    └── courses/
        ├── courses.module.ts
        ├── courses.controller.ts
        ├── courses.service.ts
        ├── entities/course.entity.ts
        └── dto/
            ├── create-course.dto.ts
            ├── update-course.dto.ts
            └── pagination-query.dto.ts
```

## Інструкція запуску

Потрібні Node.js 18+ та Docker Desktop (Docker Compose V2).

```bash
docker compose up -d      # запуск PostgreSQL
docker compose ps         # перевірка статусу (STATUS: running)
npm install
npm run start:dev         # запуск NestJS на порту 3000
```

Тестові запити знаходяться у `requests.http` (розширення REST Client для VS Code) і виконуються по черзі. Зупинка бази: `docker compose down` (дані зберігаються у volume `pgdata`).

---

## Хід виконання

### Рівень 1. Docker Compose, TypeORM, Entity

- `docker-compose.yml` описує сервіс `postgres` на образі `postgres:16-alpine` (порт `5432:5432`, користувач, пароль, база, volume `pgdata`), директива `version` не використовується.
- У `AppModule` підключення налаштовано через `TypeOrmModule.forRoot()` з `autoLoadEntities: true` та `synchronize: true` (параметри підключення можна перевизначити змінними середовища `DB_*`).
- `CourseEntity` оголошена з `@Entity('courses')`, первинним ключем `@PrimaryGeneratedColumn('uuid')`, колонками варіанта та колонками аудиту `createdAt`, `updatedAt`. Сутність зареєстровано через `TypeOrmModule.forFeature([CourseEntity])`.
- Оскільки PostgreSQL повертає `decimal` як рядок, для `price` додано transformer, який перетворює значення на `number`.

### Рівень 2. Персистентний CRUD

`CoursesService` отримує `Repository<CourseEntity>` через `@InjectRepository(CourseEntity)`:

- `create` — `repo.create(dto)` + `repo.save(...)`;
- `findAll` — вибірка з сортуванням `createdAt DESC`;
- `findOne` — `findOneBy({ id })`, якщо `null` — `NotFoundException`;
- `update` — перевірка існування через `findOne`, `Object.assign` та `save`;
- `remove` — перевірка існування та видалення.

Вхідні дані валідуються через `class-validator` (глобальний `ValidationPipe` із `whitelist` та `forbidNonWhitelisted`), `id` у маршрутах перевіряється `ParseUUIDPipe`. `UpdateCourseDto` будується через `PartialType(CreateCourseDto)`.

### Рівень 3. Пагінація, фільтрація, Soft Delete

- `PaginationQueryDto`: `page` (за замовчуванням 1), `limit` (за замовчуванням 10, максимум 100), `search`, а також `sortBy` (`createdAt`, `title`, `price`, `durationHours`) та `order` (`ASC`/`DESC`).
- `findAll(query)` використовує `findAndCount` із `skip = (page - 1) * limit`, `take = limit` та пошуком `ILike('%search%')` за `title` (спецсимволи `%`, `_`, `\` екрануються). Відповідь: `{ data, meta: { total, page, limit, totalPages } }`.
- У сутність додано `@DeleteDateColumn() deletedAt`. `DELETE /courses/:id` викликає `softDelete(id)` і повертає `204 No Content`; видалений запис зникає зі списку.
- `PATCH /courses/:id/restore` шукає запис з `withDeleted: true`, викликає `restore(id)` і повертає `{ "message": "Сутність успішно відновлена" }`; для неіснуючого `id` повертається `404`.

---

## Вихідний код

### `docker-compose.yml`

```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: nest_store_db
    restart: unless-stopped
    environment:
      POSTGRES_USER: nest_user
      POSTGRES_PASSWORD: nest_password
      POSTGRES_DB: store_db
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

### `src/main.ts`

```ts
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  await app.listen(3000);
}
bootstrap();
```

### `src/app.module.ts`

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoursesModule } from './courses/courses.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USER ?? 'nest_user',
      password: process.env.DB_PASSWORD ?? 'nest_password',
      database: process.env.DB_NAME ?? 'store_db',
      autoLoadEntities: true, // сутності з forFeature() реєструються автоматично
      synchronize: true, // автогенерація схеми — ТІЛЬКИ для розробки!
    }),
    CoursesModule,
  ],
})
export class AppModule {}
```

### `src/courses/entities/course.entity.ts`

```ts
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum DifficultyLevel {
  Beginner = 'BEGINNER',
  Middle = 'MIDDLE',
  Advanced = 'ADVANCED',
}

/** PostgreSQL повертає decimal як рядок — перетворюємо на number. */
const decimalTransformer = {
  to: (value?: number): number | undefined => value,
  from: (value: string | null): number | null => (value === null ? null : parseFloat(value)),
};

// Варіант 9: Онлайн-курси та підписки
@Entity('courses')
export class CourseEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150 })
  title!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, transformer: decimalTransformer })
  price!: number;

  @Column({ type: 'integer' })
  durationHours!: number;

  @Column({ type: 'enum', enum: DifficultyLevel, default: DifficultyLevel.Beginner })
  difficultyLevel!: DifficultyLevel;

  @Column({ type: 'varchar', length: 100 })
  instructor!: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt!: Date;

  @DeleteDateColumn({ type: 'timestamp with time zone', nullable: true })
  deletedAt!: Date | null;
}
```

### `src/courses/dto/create-course.dto.ts`

```ts
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { DifficultyLevel } from '../entities/course.entity';

export class CreateCourseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title!: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price!: number;

  @IsInt()
  @Min(1)
  durationHours!: number;

  @IsEnum(DifficultyLevel)
  difficultyLevel!: DifficultyLevel;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  instructor!: string;
}
```

### `src/courses/dto/update-course.dto.ts`

```ts
import { PartialType } from '@nestjs/mapped-types';
import { CreateCourseDto } from './create-course.dto';

export class UpdateCourseDto extends PartialType(CreateCourseDto) {}
```

### `src/courses/dto/pagination-query.dto.ts`

```ts
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export const SORTABLE_FIELDS = ['createdAt', 'title', 'price', 'durationHours'] as const;
export type SortableField = (typeof SORTABLE_FIELDS)[number];

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsIn(SORTABLE_FIELDS)
  sortBy: SortableField = 'createdAt';

  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  order: 'ASC' | 'DESC' = 'DESC';
}
```

### `src/courses/courses.service.ts`

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsOrder, ILike, Repository } from 'typeorm';
import { CreateCourseDto } from './dto/create-course.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CourseEntity } from './entities/course.entity';

export interface PaginatedResult<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(CourseEntity)
    private readonly courseRepo: Repository<CourseEntity>,
  ) {}

  async create(dto: CreateCourseDto): Promise<CourseEntity> {
    const course = this.courseRepo.create(dto);
    return this.courseRepo.save(course);
  }

  async findAll(query: PaginationQueryDto): Promise<PaginatedResult<CourseEntity>> {
    const { page, limit, search, sortBy, order } = query;

    const [data, total] = await this.courseRepo.findAndCount({
      where: search ? { title: ILike(`%${this.escapeLike(search)}%`) } : {},
      order: { [sortBy]: order } as FindOptionsOrder<CourseEntity>,
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string): Promise<CourseEntity> {
    const course = await this.courseRepo.findOneBy({ id });
    if (!course) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return course;
  }

  async update(id: string, dto: UpdateCourseDto): Promise<CourseEntity> {
    const course = await this.findOne(id);
    Object.assign(course, dto);
    return this.courseRepo.save(course);
  }

  /** М'яке видалення: у колонку deletedAt записується поточний час. */
  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.courseRepo.softDelete(id);
  }

  /** Відновлення м'яко видаленої сутності. */
  async restore(id: string): Promise<{ message: string }> {
    const course = await this.courseRepo.findOne({ where: { id }, withDeleted: true });
    if (!course) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    if (course.deletedAt === null) {
      return { message: 'Сутність не була видалена' };
    }
    await this.courseRepo.restore(id);
    return { message: 'Сутність успішно відновлена' };
  }

  /** Екранування спецсимволів LIKE (%, _, \). */
  private escapeLike(value: string): string {
    return value.replace(/[\\%_]/g, '\\$&');
  }
}
```

### `src/courses/courses.controller.ts`

```ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CoursesService, PaginatedResult } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CourseEntity } from './entities/course.entity';

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Post()
  create(@Body() dto: CreateCourseDto): Promise<CourseEntity> {
    return this.coursesService.create(dto);
  }

  @Get()
  findAll(@Query() query: PaginationQueryDto): Promise<PaginatedResult<CourseEntity>> {
    return this.coursesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<CourseEntity> {
    return this.coursesService.findOne(id);
  }

  @Patch(':id/restore')
  restore(@Param('id', ParseUUIDPipe) id: string): Promise<{ message: string }> {
    return this.coursesService.restore(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCourseDto,
  ): Promise<CourseEntity> {
    return this.coursesService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.coursesService.remove(id);
  }
}
```

### `src/courses/courses.module.ts`

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { CourseEntity } from './entities/course.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CourseEntity])],
  controllers: [CoursesController],
  providers: [CoursesService],
})
export class CoursesModule {}
```

### `requests.http`

```http
@host = http://localhost:3000

### 1. Створити курси (7 шт.)
POST {{host}}/courses
Content-Type: application/json

{ "title": "TypeScript для бекенду", "price": 2500, "durationHours": 40, "difficultyLevel": "MIDDLE", "instructor": "Олена Коваль" }

###
POST {{host}}/courses
Content-Type: application/json

{ "title": "Основи Git та GitHub", "price": 800, "durationHours": 8, "difficultyLevel": "BEGINNER", "instructor": "Іван Мельник" }

###
POST {{host}}/courses
Content-Type: application/json

{ "title": "Мікросервіси на NestJS", "price": 4200, "durationHours": 60, "difficultyLevel": "ADVANCED", "instructor": "Олена Коваль" }

###
POST {{host}}/courses
Content-Type: application/json

{ "title": "PostgreSQL з нуля", "price": 1500, "durationHours": 24, "difficultyLevel": "BEGINNER", "instructor": "Петро Шевчук" }

###
POST {{host}}/courses
Content-Type: application/json

{ "title": "Docker для розробників", "price": 1800, "durationHours": 16, "difficultyLevel": "MIDDLE", "instructor": "Іван Мельник" }

###
POST {{host}}/courses
Content-Type: application/json

{ "title": "React та TypeScript", "price": 3100, "durationHours": 36, "difficultyLevel": "MIDDLE", "instructor": "Марія Бондар" }

###
POST {{host}}/courses
Content-Type: application/json

{ "title": "Алгоритми та структури даних", "price": 3900, "durationHours": 50, "difficultyLevel": "ADVANCED", "instructor": "Петро Шевчук" }

### 2. Пагінація: перша сторінка (3 записи + meta)
GET {{host}}/courses?page=1&limit=3

### Друга сторінка
GET {{host}}/courses?page=2&limit=3

### Пошук за назвою
GET {{host}}/courses?search=type&limit=5

### Сортування за ціною
GET {{host}}/courses?sortBy=price&order=ASC&limit=3

### 3. Один запис (підставте реальний id)
@id = 00000000-0000-0000-0000-000000000000
GET {{host}}/courses/{{id}}

### Часткове оновлення
PATCH {{host}}/courses/{{id}}
Content-Type: application/json

{ "price": 2999 }

### 4. Soft Delete
DELETE {{host}}/courses/{{id}}

### Після видалення запису у списку немає
GET {{host}}/courses

### Відновлення
PATCH {{host}}/courses/{{id}}/restore

### Запис знову у каталозі
GET {{host}}/courses

### 5. Помилки: валідація та неіснуючий id
POST {{host}}/courses
Content-Type: application/json

{ "title": "", "price": -5, "durationHours": 0, "difficultyLevel": "EXPERT", "instructor": "" }

###
GET {{host}}/courses/11111111-1111-4111-8111-111111111111
```

---

## Результат роботи програми

> Розділ заповнюється після власного запуску: скопіюйте вивід консолі та відповіді з REST Client.

### Лог запуску `npm run start:dev`

```text
(вставте вивід консолі: підключення до PostgreSQL, Mapped routes, Nest application successfully started)
```

### Стан контейнера `docker compose ps`

```text
(вставте вивід)
```

### Пагінація `GET /courses?page=1&limit=3`

```json
(вставте відповідь: рівно 3 записи та meta з total, page, limit, totalPages)
```

### Soft Delete та відновлення

```text
DELETE /courses/:id          ->  (вставте статус)
GET /courses                 ->  (запису немає у списку)
PATCH /courses/:id/restore   ->  (вставте відповідь)
GET /courses                 ->  (запис знову у списку)
```

---

## Відповіді на контрольні питання

1. **ORM.** Object-Relational Mapping — відображення таблиць бази даних на класи мови програмування. Переваги TypeORM: типобезпека, менше шаблонного SQL, незалежність від СУБД, зручні відносини між сутностями. Недоліки: додатковий шар абстракції, складніше оптимізувати важкі запити, ризик неефективних запитів (N+1), потреба вчити API ORM.
2. **`synchronize: true`.** Під час кожного старту TypeORM автоматично змінює схему БД під сутності. У production це небезпечно: перейменування чи видалення поля у класі може призвести до видалення колонки та втрати даних, до того ж зміни не версіонуються. Для production використовують міграції.
3. **`increment` vs UUID.** Автоінкремент — послідовне ціле число, генерується БД, компактний, але передбачуваний і складний для узгодження між кількома вузлами. UUID глобально унікальний, генерується будь-де без звернення до БД (зручно для розподілених систем, злиття даних, публічних API), не розкриває кількість записів, але займає більше місця й гірше індексується.
4. **Методи `Repository<T>`.** Вибірка: `find`, `findOne`, `findOneBy`, `findBy`, `findAndCount`, `count`. Збереження: `create` (лише екземпляр у пам'яті), `save` (INSERT/UPDATE). Оновлення: `update`, `save`. Видалення: `delete`, `remove`, `softDelete`, `softRemove`, `restore`.
5. **`delete()` vs `remove()`.** `delete(id)` виконує прямий SQL `DELETE` за критерієм, не потребує завантаженої сутності й не запускає хуки/каскади сутності. `remove(entity)` приймає екземпляр сутності, видаляє його, викликає підписників/listeners та відпрацьовує каскади.
6. **Soft Delete.** При `softDelete` у `@DeleteDateColumn` записується поточний час, а рядок лишається у таблиці; `find*` автоматично виключають такі записи (їх можна отримати через `withDeleted: true`), а `restore` скидає значення в `NULL`. Це зберігає аудиторський слід, дозволяє відновлення та не ламає зв'язки.
7. **`skip` та `take`.** `skip` пропускає вказану кількість рядків (OFFSET), `take` обмежує їх кількість (LIMIT). Для сторінки `page` розміром `limit`: `skip = (page - 1) * limit`. Наприклад, `page = 3`, `limit = 5` дає `skip = 10`.
8. **`findAndCount()`.** Повертає пару `[items, total]`: записи поточної сторінки та загальну кількість записів за тією самою умовою. Це зручно й узгоджено (умова `where` описується один раз, `total` береться за тим самим фільтром, що й сторінка), а також простіше, ніж окремі виклики `find()` і `count()`.

---

## Висновки

Створено застосунок NestJS із PostgreSQL у Docker Compose та TypeORM для курсів (варіант 9): сутність зі строгими типами колонок та колонками аудиту, персистентний CRUD через `Repository<CourseEntity>`, offset-пагінація з фільтрацією та сортуванням, soft delete із відновленням, валідація вхідних даних.
