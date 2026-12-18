# Практична робота № 10

## Тема: Комунікація у реальному часі та система нотифікацій

**Виконав:** Кочмар Константин, група КН41  
**Варіант:** 9 — *Онлайн-курси*

| Параметр | Значення |
|---|---|
| Кімната (Room) | `homework_<userId>` |
| WebSocket-подія | `gradePublished` |
| Email | Оцінка практичного завдання ментором з коментарями |

---

## Мета роботи

- WebSocket / Socket.IO Gateway у NestJS (підключення, disconnect, broadcast, rooms).
- Клієнтський інтерфейс `client.html` для демонстрації realtime.
- Server-Sent Events (`@Sse` + RxJS `Observable`).
- Email через `nodemailer` + локальний SMTP **Mailpit**.
- Бізнес-сценарій: публікація оцінки → одночасно WS у кімнату + HTML-лист.

---

## Інструкція запуску

```bash
cd Lab_10
npm install
docker compose up -d          # Mailpit: SMTP :1025, UI :8025
npm run start:dev
```

| URL | Призначення |
|---|---|
| http://localhost:3000/client.html | Тестовий клієнт Socket.IO + SSE |
| http://localhost:8025 | Mailpit — перегляд листів |
| http://localhost:3000/stream/events | SSE-потік |
| `POST /homework/grade` | Публікація оцінки (WS + Email) |

---

## Хід виконання

### Рівень 1. Базовий — Gateway, broadcast, client.html

#### EventsGateway

```typescript
@WebSocketGateway({ cors: { origin: '*' } })
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  handleConnection(client: Socket) {
    this.logger.log(`Клієнт підключився: ${client.id}`);
  }
  handleDisconnect(client: Socket) {
    this.logger.log(`Клієнт відключився: ${client.id}`);
  }

  @SubscribeMessage('ping')
  handlePing(client: Socket) {
    client.emit('pong', { timestamp: new Date().toISOString() });
  }

  @SubscribeMessage('broadcastNotification')
  handleBroadcast(data: { message: string }) {
    this.server.emit('globalAlert', { message: data.message, at: ... });
  }
}
```

**Клієнт:** відкрити `client.html` у **двох вкладках** → надіслати broadcast → обидві вкладки показують `globalAlert`.

---

### Рівень 2. Середній — Rooms + SSE

#### Rooms (варіант 9)

```typescript
@SubscribeMessage('joinRoom')
handleJoinRoom(body: { roomId: string }, client: Socket) {
  client.join(body.roomId); // наприклад homework_student-42
  client.emit('joined', { status: 'success', roomId: body.roomId });
}

emitToRoom(roomId: string, event: string, data: unknown) {
  this.server.to(roomId).emit(event, data);
}
```

У `client.html`: поле `userId` → кнопка «Приєднатися» → кімната `homework_<userId>`.

#### SSE

```typescript
@Sse('events')
sendEvents(): Observable<MessageEvent> {
  return interval(3000).pipe(
    map((tick) => ({
      data: {
        timestamp: new Date().toISOString(),
        tick,
        message: 'Статус платформи онлайн-курсів оновлено',
        onlineStudents: 40 + (tick % 20),
      },
    })),
  );
}
```

Клієнт: `new EventSource('/stream/events')` — події з’являються в журналі кожні 3 с.

---

### Рівень 3. Просунутий — Mailpit + nodemailer + бізнес-сценарій

#### docker-compose (Mailpit)

```yaml
services:
  mailpit:
    image: axllent/mailpit:latest
    ports:
      - "1025:1025"  # SMTP
      - "8025:8025"  # Web UI
```

#### MailService

```typescript
await transporter.sendMail({
  from: '"Online Courses Platform" <no-reply@courses.local>',
  to: studentEmail,
  subject: `Оцінка: ${title} — ${grade}/${maxGrade}`,
  html: this.buildGradeEmailHtml(...),
});
```

HTML-шаблон: градієнтний заголовок, оцінка великим шрифтом, коментар ментора, кнопка «Відкрити кабінет».

#### POST /homework/grade

Одночасно:

1. `eventsGateway.emitToRoom('homework_' + userId, 'gradePublished', payload)`
2. `mailService.sendNotificationEmail(...)` з HTML-шаблоном

**Демонстрація:**

1. `docker compose up -d` → відкрити http://localhost:8025  
2. `npm run start:dev` → відкрити http://localhost:3000/client.html  
3. Ввести `userId=student-42` → **Приєднатися**  
4. Натиснути **Опублікувати оцінку**  
5. У журналі клієнта з’явиться `gradePublished`  
6. У Mailpit з’явиться лист з оцінкою та коментарем  

**Приклад відповіді API:**

```json
{
  "success": true,
  "message": "Оцінку опубліковано: сповіщення надіслано в кімнату та на пошту",
  "roomId": "homework_student-42",
  "payload": {
    "event": "gradePublished",
    "grade": 95,
    "maxGrade": 100,
    "assignmentTitle": "Практична робота №8 — TypeORM Relations",
    "mentorName": "Олена Коваль"
  }
}
```

---

## Структура проєкту

```
Lab_10/
├── docker-compose.yml      # Mailpit
├── public/client.html      # Socket.IO + SSE UI
├── requests.http
├── README.md
└── src/
    ├── main.ts             # static public/
    ├── app.module.ts
    ├── notifications/
    │   ├── events.gateway.ts
    │   └── notifications.module.ts
    ├── stream/
    │   └── stream.controller.ts   # @Sse('events')
    ├── mail/
    │   └── mail.service.ts        # nodemailer + HTML template
    └── homework/
        ├── homework.controller.ts # POST /homework/grade
        └── homework.service.ts    # WS + Email
```

---

## Відповіді на контрольні питання

1. **HTTP** — запит/відповідь, з’єднання закривається. **WebSocket** — постійний повнодуплексний канал: сервер і клієнт можуть надсилати дані будь-коли без нового handshake.

2. **Socket.IO** додає rooms, automatic reconnection, fallback (long-polling), acknowledgements, namespaces поверх «голого» WebSocket.

3. **Rooms** — логічні групи сокетів; `server.to(roomId).emit(...)` доставляє подію лише учасникам кімнати (наприклад, `homework_student-42`).

4. **SSE** — односторонній потік сервер→клієнт через HTTP `text/event-stream`. Простіший за WS, якщо клієнту не потрібно надсилати дані назад. У NestJS: `@Sse()` + `Observable`.

5. **Mailpit** перехоплює SMTP на `:1025` і показує листи в UI `:8025` — безпечне тестування без реальної пошти та спаму.

6. **broadcast** (`server.emit`) — усім. **room emit** (`server.to(room).emit`) — лише підписникам кімнати.

7. **OnGatewayConnection / OnGatewayDisconnect** — хуки життєвого циклу сокета: логування, прив’язка userId, cleanup кімнат.

8. HTML-листи краще виглядають у поштових клієнтах, дозволяють брендинг, кнопки CTA; plain text — fallback для обмежених клієнтів.

9. Комбінація WS (миттєво в UI) + Email (офлайн, історія) покриває і онлайн-, і офлайн-сценарії оповіщення студента про оцінку.

---

## Критерії виконання

| Рівень | Статус |
|---|---|
| **1** — Gateway, ping/pong, broadcast, client.html | ✅ |
| **2** — Rooms (`homework_<userId>`), SSE | ✅ |
| **3** — Mailpit, nodemailer, HTML-шаблон, POST /homework/grade (WS + Email) | ✅ |
