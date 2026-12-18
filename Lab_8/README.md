# Практична робота № 8

## Тема: Моделювання зв'язків між сутностями та керування міграціями

**Виконав:** Кочмар Константин, група КН41  
**Варіант:** 9 — *Онлайн-курси* (`CourseEntity` + `InstructorEntity` + `SkillEntity` + `CertificateEntity`)

---

## Мета роботи

- Опанувати принципи моделювання реляційних зв'язків між сутностями (`One-to-One`, `One-to-Many` / `Many-to-One`, `Many-to-Many`) в ORM TypeORM.
- Навчитися налаштовувати каскадні операції збереження та видалення (`cascade`, `onDelete`).
- Опанувати конфігурування TypeORM CLI та `DataSource` для версіонування схеми бази даних через міграції.
- Навчитися генерувати, застосовувати та відкочувати міграції (`migration:generate`, `migration:run`, `migration:revert`).
- Освоїти побудову комплексних вибірок даних за допомогою `QueryBuilder` з об'єднанням зв'язаних таблиць.
- Навчитися забезпечувати атомарність операцій збереження взаємопов'язаних сутностей засобами транзакцій (`DataSource.transaction`).

---

## Варіант 9 — Структура зв'язків

| Тип зв'язку | Сутність | Опис |
|---|---|---|
| **Базова** | `CourseEntity` | Онлайн-курси (`title`, `price`, `durationHours`, `difficultyLevel`) |
| **Many-to-One / One-to-Many** | `InstructorEntity` | Викладач / Ментор (`fullName`, `specialization`, `email`) |
| **Many-to-Many** | `SkillEntity` | Навички курсу (`name`, `description`) — проміжна таблиця `course_skills` |
| **One-to-One** | `CertificateEntity` | Шаблон сертифіката (`templateName`, `level`, `description`) |

```
Instructor 1 ──────< * Course * ──────> * Skill
                        │ 1
                        │
                        │ 1
                   Certificate
```

---

## Інструкція запуску

```bash
cd Lab_8
npm install
docker compose up -d
npm run migration:run
npm run start:dev
```

Сервер слухає порт **3000**. Тестові запити — у файлі `requests.http`.

### Команди міграцій

```bash
npm run migration:generate -- src/database/migrations/MyMigration
npm run migration:run
npm run migration:revert
```

---

## Хід виконання

### Рівень 1. Базовий — Data Source, міграції, Many-to-One

#### 1.1. Конфігурація міграцій

Створено `src/database/data-source.ts` — окремий `DataSource` для CLI.

У `package.json` додано скрипти `typeorm`, `migration:generate`, `migration:run`, `migration:revert`.

У `AppModule` вимкнено `synchronize: true` (`synchronize: false`).

#### 1.2. Зв'язок Many-to-One / One-to-Many

**InstructorEntity** (батьківська) — `@OneToMany(() => CourseEntity, ...)`.

**CourseEntity** (дочірня):

```typescript
@ManyToOne(() => InstructorEntity, (instructor) => instructor.courses, {
  onDelete: 'SET NULL',
  nullable: true,
})
@JoinColumn({ name: 'instructor_id' })
instructor!: InstructorEntity | null;
```

Міграція `1734500000000-InitialSchema.ts` створює таблиці `instructors`, `courses` та FK.

#### 1.3. Отримання зі зв'язком

```typescript
async findOne(id: string): Promise<CourseEntity> {
  const course = await this.courseRepo.findOne({
    where: { id },
    relations: ['instructor'],
  });
  // ...
}
```

**Приклад відповіді:**

```http
GET /courses/e4b1a37c-501b-4f4d-a2f2-c9a174092b61
```

```json
{
  "id": "e4b1a37c-501b-4f4d-a2f2-c9a174092b61",
  "title": "TypeScript для бекенду",
  "price": 2500,
  "durationHours": 40,
  "difficultyLevel": "MIDDLE",
  "instructor": {
    "id": "11a4d8c2-3b10-4e2a-89a1-55c82910fa21",
    "fullName": "Олена Коваль",
    "specialization": "Backend / NestJS",
    "email": "olena.koval@example.com"
  },
  "createdAt": "2026-12-18T16:00:00.000Z",
  "updatedAt": "2026-12-18T16:00:00.000Z",
  "deletedAt": null
}
```

---

### Рівень 2. Середній — Many-to-Many, QueryBuilder, lifecycle міграцій

#### 2.1. Зв'язок Many-to-Many

```typescript
@ManyToMany(() => SkillEntity, (skill) => skill.courses, { cascade: true })
@JoinTable({
  name: 'course_skills',
  joinColumn: { name: 'course_id', referencedColumnName: 'id' },
  inverseJoinColumn: { name: 'skill_id', referencedColumnName: 'id' },
})
skills!: SkillEntity[];
```

Міграція `1734500001000-AddManyToManySkills.ts`.

#### 2.2. Lifecycle міграцій

```bash
npm run migration:revert   # відкат
npm run migration:run      # повторне застосування
```

#### 2.3. Фільтрація через QueryBuilder

```typescript
if (query.skill) {
  qb.innerJoin('course.skills', 'filterSkill')
    .andWhere('filterSkill.name ILIKE :skillName', {
      skillName: `%${query.skill}%`,
    });
}
```

**Приклад:**

```http
GET /courses?skill=NestJS
```

```json
{
  "data": [
    {
      "id": "...",
      "title": "TypeScript для бекенду",
      "skills": [
        { "name": "TypeScript" },
        { "name": "NestJS" }
      ],
      "instructor": { "fullName": "Олена Коваль" }
    }
  ],
  "meta": { "total": 2, "page": 1, "limit": 10, "totalPages": 1 }
}
```

---

### Рівень 3. Просунутий — One-to-One, транзакції, повний агрегат

#### 3.1. Зв'язок One-to-One

```typescript
// CertificateEntity (owning side)
@OneToOne(() => CourseEntity, (course) => course.certificate, {
  onDelete: 'CASCADE',
})
@JoinColumn({ name: 'course_id' })
course!: CourseEntity;
```

Міграція `1734500002000-AddOneToOneCertificate.ts`.

#### 3.2. Транзакційне створення з rollback

```typescript
async createTransactional(dto: TransactionalCourseDto): Promise<CourseEntity> {
  return this.dataSource.transaction(async (manager) => {
    if (dto.price < 0) {
      throw new BadRequestException(
        "Ціна не може бути від'ємною. Транзакцію відкочено.",
      );
    }
    // збереження course + skills + certificate
    if (dto.forceError) {
      throw new BadRequestException(
        'Імітація збою. Транзакцію відкочено.',
      );
    }
    return saved;
  });
}
```

**Rollback (від'ємна ціна):**

```http
POST /courses/transactional
Content-Type: application/json

{ "title": "Тест", "price": -100, "durationHours": 10, "difficultyLevel": "BEGINNER" }
```

```json
{
  "statusCode": 400,
  "message": "Ціна не може бути від'ємною. Транзакцію відкочено.",
  "error": "Bad Request"
}
```

Після помилки в БД **немає жодного** нового рядка — повний rollback.

#### 3.3. Повний агрегат

```http
GET /courses/:id/full
```

```json
{
  "id": "e4b1a37c-501b-4f4d-a2f2-c9a174092b61",
  "title": "TypeScript для бекенду",
  "price": 2500,
  "instructor": { "fullName": "Олена Коваль" },
  "skills": [
    { "name": "TypeScript" },
    { "name": "NestJS" }
  ],
  "certificate": {
    "templateName": "TS Backend Certificate",
    "level": "Middle"
  }
}
```

---

## Структура проєкту

```
Lab_8/
├── docker-compose.yml
├── package.json
├── requests.http
├── README.md
└── src/
    ├── main.ts
    ├── app.module.ts
    ├── database/
    │   ├── data-source.ts
    │   └── migrations/
    │       ├── 1734500000000-InitialSchema.ts
    │       ├── 1734500001000-AddManyToManySkills.ts
    │       └── 1734500002000-AddOneToOneCertificate.ts
    └── courses/
        ├── courses.module.ts
        ├── courses.controller.ts
        ├── courses.service.ts
        ├── dto/
        └── entities/
            ├── course.entity.ts
            ├── instructor.entity.ts
            ├── skill.entity.ts
            └── certificate.entity.ts
```

---

## Відповіді на контрольні питання

1. **One-to-Many / Many-to-One** — один батьківський запис пов'язаний з багатьма дочірніми. **Many-to-Many** — обидві сторони мають багато зв'язків через проміжну таблицю. **One-to-One** — кожен запис відповідає рівно одному запису іншої таблиці.

2. **`@JoinColumn()`** вказує, на якому боці зберігається зовнішній ключ (owning side). Для Many-to-One — на боці «багатьох»; для One-to-One — на боці власника.

3. **`@JoinTable()`** створює проміжну таблицю для Many-to-Many зі стовпцями FK (`course_id`, `skill_id`).

4. **`cascade: true`** автоматично зберігає/оновлює/видаляє пов'язані сутності. Ризик — неконтрольоване каскадне видалення.

5. **`onDelete: 'CASCADE'`** — видаляє дочірні записи. **`onDelete: 'SET NULL'`** — обнуляє FK, записи залишаються.

6. **`synchronize: true`** на production може знищити дані. Міграції фіксують зміни у файлах, дозволяють review і rollback.

7. **`migration:revert`** виконує `down()` останньої міграції і видаляє запис із таблиці `migrations`.

8. **QueryBuilder** доцільний при складних JOIN, динамічних умовах, агрегаціях.

9. **ACID**: Atomicity, Consistency, Isolation, Durability. `DataSource.transaction()` — BEGIN…COMMIT; при помилці — ROLLBACK.

---

## Критерії виконання

| Рівень | Статус |
|---|---|
| **Рівень 1** — DataSource, synchronize:false, Many-to-One, relations, міграції | ✅ |
| **Рівень 2** — Many-to-Many, cascade, QueryBuilder-фільтр, revert/run | ✅ |
| **Рівень 3** — One-to-One, transaction + rollback demo, повний агрегат | ✅ |
