# Практична робота № 9

## Тема: Реалізація автентифікації та рольової авторизації

**Виконав:** Кочмар Константин, група КН41  
**Варіант:** 9 — *Онлайн-курси* (ролі `ADMIN`, `INSTRUCTOR`, `STUDENT`)

---

## Мета роботи

- Опанувати принципи побудови безпечної підсистеми автентифікації та авторизації у NestJS.
- Безпечно хешувати та верифікувати паролі за допомогою `bcrypt`.
- Працювати з JWT (`@nestjs/jwt`), захищати маршрути через `@nestjs/passport` + `passport-jwt`.
- Створювати кастомні декоратори `@CurrentUser()`, `@Public()`, `@Roles()`.
- Реалізувати RBAC через `enum`, `Reflector` та `RolesGuard`.
- Реалізувати подвійні токени (Access + Refresh у HttpOnly Cookie) та logout.

---

## Варіант 9 — ролі та доступ

| Роль | Опис | Права |
|---|---|---|
| `STUDENT` | Базова роль при реєстрації | Перегляд курсів |
| `INSTRUCTOR` | Викладач | Створення / редагування / видалення курсів |
| `ADMIN` | Адміністратор | Повний доступ (як INSTRUCTOR) |

**Публічні ресурси:** `GET /courses`, `GET /courses/:id`  
**Привілейовані операції:** `POST/PATCH/DELETE /courses` — лише `INSTRUCTOR`, `ADMIN`

---

## Інструкція запуску

```bash
cd Lab_9
npm install
docker compose up -d
npm run migration:run
npm run start:dev
```

Сервер: **http://localhost:3000**. Тести — `requests.http`.

### Підвищення ролі для демонстрації INSTRUCTOR

Після реєстрації `instructor@example.com` виконайте в psql / Database Client:

```sql
UPDATE users SET role = 'INSTRUCTOR' WHERE email = 'instructor@example.com';
-- або
UPDATE users SET role = 'ADMIN' WHERE email = 'admin@example.com';
```

Потім знову зробіть login — у JWT потрапить нова роль.

---

## Хід виконання

### Рівень 1. Базовий — UserEntity, register, login, JWT, /auth/me

#### UserEntity

```typescript
export enum Role {
  ADMIN = 'ADMIN',
  INSTRUCTOR = 'INSTRUCTOR',
  STUDENT = 'STUDENT',
}

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) email!: string;
  @Column() passwordHash!: string;
  @Column({ type: 'enum', enum: Role, default: Role.STUDENT }) role!: Role;
  @Column({ nullable: true }) hashedRefreshToken!: string | null;
  // createdAt, updatedAt
}
```

#### Реєстрація

- Валідація email + пароль ≥ 6 символів
- `ConflictException` при дублікаті email
- `bcrypt.hash(password, 10)` → збереження з роллю `STUDENT`

#### Логін

- `bcrypt.compare` → при невдачі `UnauthorizedException('Невірні облікові дані')`
- JWT payload: `{ sub, email, role }`, access token 15 хв

#### JwtStrategy + GET /auth/me

```typescript
async validate(payload) {
  return { id: payload.sub, email: payload.email, role: payload.role };
}
```

**Приклад:**

```http
POST /auth/register
{ "email": "student@example.com", "password": "secret123" }
```

```json
{ "id": "...", "email": "student@example.com", "role": "STUDENT", "createdAt": "..." }
```

```http
POST /auth/login
{ "email": "student@example.com", "password": "secret123" }
```

```json
{ "accessToken": "eyJhbGciOi..." }
```
(+ `Set-Cookie: refreshToken=...; HttpOnly; Path=/auth`)

```http
GET /auth/me
Authorization: Bearer <accessToken>
```

```json
{ "id": "...", "email": "student@example.com", "role": "STUDENT" }
```

---

### Рівень 2. Середній — @Public, @CurrentUser, @Roles, RolesGuard

#### Глобальний JwtAuthGuard

Усі маршрути вимагають JWT, крім позначених `@Public()`.

#### @CurrentUser()

```typescript
export const CurrentUser = createParamDecorator((data, ctx) => {
  const user = ctx.switchToHttp().getRequest().user;
  return data ? user?.[data] : user;
});
```

#### RBAC

```typescript
@Roles(Role.ADMIN, Role.INSTRUCTOR)
@Post()
create(@Body() dto: CreateCourseDto) { ... }
```

```typescript
// RolesGuard
if (!requiredRoles.includes(user?.role)) {
  throw new ForbiddenException('Недостатньо прав для виконання операції');
}
```

**STUDENT → 403:**

```http
POST /courses
Authorization: Bearer <studentToken>
{ "title": "...", "price": 1000, "durationHours": 10, "difficultyLevel": "BEGINNER" }
```

```json
{
  "statusCode": 403,
  "message": "Недостатньо прав для виконання операції",
  "error": "Forbidden"
}
```

**INSTRUCTOR → 201:** створення курсу успішне.

**Публічний GET /courses** — без токена, 200.

---

### Рівень 3. Просунутий — Refresh Cookie, ротація, logout

#### Login

- accessToken (15m) у JSON
- refreshToken (7d) → `bcrypt.hash` → `hashedRefreshToken` у БД
- `res.cookie('refreshToken', token, { httpOnly: true, sameSite: 'strict', path: '/auth', maxAge: 7d })`

#### POST /auth/refresh

- Читає `req.cookies.refreshToken`
- `JwtService.verifyAsync` з `JWT_REFRESH_SECRET`
- `bcrypt.compare` з `hashedRefreshToken`
- Нова пара токенів + оновлення хешу (ротація) + нова cookie

#### POST /auth/logout

- `hashedRefreshToken = null`
- `res.clearCookie('refreshToken')`
- Повторний `/auth/refresh` → 401

**Сценарій:** Login → GET /auth/me → POST /auth/refresh → Logout → refresh fails.

---

## Структура проєкту

```
Lab_9/
├── docker-compose.yml
├── package.json
├── requests.http
├── README.md
└── src/
    ├── main.ts                 # cookie-parser
    ├── app.module.ts           # глобальні JwtAuthGuard + RolesGuard
    ├── database/
    │   ├── data-source.ts
    │   └── migrations/
    ├── users/
    │   ├── entities/user.entity.ts
    │   ├── users.service.ts
    │   └── users.module.ts
    ├── auth/
    │   ├── auth.module.ts
    │   ├── auth.service.ts
    │   ├── auth.controller.ts
    │   ├── dto/
    │   ├── decorators/         # @Public, @Roles, @CurrentUser
    │   ├── guards/             # JwtAuthGuard, RolesGuard
    │   └── strategies/jwt.strategy.ts
    └── courses/
        ├── entities/course.entity.ts
        ├── courses.controller.ts   # @Public GET, @Roles POST/PATCH/DELETE
        └── ...
```

---

## Відповіді на контрольні питання

1. **Паролі у відкритому вигляді / MD5 / SHA-256** — при витоку БД зловмисник одразу отримує доступ; прості хеші швидко підбираються (rainbow tables, GPU). bcrypt — адаптивний, з сіллю, навмисно повільний.

2. **Сіль (salt)** — випадкові дані, що додаються до пароля перед хешуванням. Захищає від rainbow tables і однакових хешів для однакових паролів.

3. **JWT** = Header (алгоритм) + Payload (claims: sub, email, role, exp) + Signature (HMAC/RSA).

4. **Authentication** — «хто ти?» (логін, токен). **Authorization** — «що тобі дозволено?» (ролі, права).

5. **PassportStrategy.validate()** викликається після успішної перевірки підпису/терміну JWT; результат потрапляє в `req.user`.

6. **localStorage** доступний JS → XSS краде токен. **HttpOnly cookie** недоступна скриптам, зменшує ризик XSS-крадіжки.

7. **RBAC:** `@Roles(...)` → `SetMetadata`; `RolesGuard` через `Reflector` читає метадані і порівнює з `req.user.role`.

8. **Access** короткий (15m) — обмеження вікна при викраденні. **Refresh** довгий (7d) у HttpOnly cookie — оновлення сесії без повторного логіну.

9. **Ротація:** кожен refresh видає нову пару і перезаписує хеш у БД; старий refresh стає недійсним. Хешування refresh у БД захищає від використання токена при витоку таблиці.

---

## Критерії виконання

| Рівень | Статус |
|---|---|
| **1** — UserEntity, register/login, bcrypt, JWT, /auth/me | ✅ |
| **2** — @Public, @CurrentUser, @Roles, RolesGuard, захист POST/PATCH/DELETE | ✅ |
| **3** — HttpOnly refresh cookie, ротація, logout | ✅ |
