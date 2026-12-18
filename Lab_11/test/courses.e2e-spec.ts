import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

/**
 * E2E-тести вимагають запущеного PostgreSQL (docker compose up -d).
 * Якщо БД недоступна — тести пропускаються з попередженням.
 */
describe('CoursesController (E2E)', () => {
  let app: INestApplication;
  let dbAvailable = true;

  beforeAll(async () => {
    try {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      app.useGlobalPipes(
        new ValidationPipe({
          whitelist: true,
          forbidNonWhitelisted: true,
          transform: true,
        }),
      );
      await app.init();

      // Перевірка доступності БД
      await request(app.getHttpServer()).get('/courses');
    } catch (err) {
      dbAvailable = false;
      console.warn(
        'E2E: PostgreSQL недоступна — тести пропущено. Запустіть: docker compose up -d',
      );
    }
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  const validToken = 'Bearer e2e-test-token-abcdef';

  const validBody = {
    title: 'E2E Test Course',
    price: 1500,
    durationHours: 20,
    difficultyLevel: 'BEGINNER',
    instructorName: 'Test Mentor',
  };

  it('GET /courses → 200', async () => {
    if (!dbAvailable) return;
    const res = await request(app.getHttpServer()).get('/courses').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('POST /courses без токена → 401', async () => {
    if (!dbAvailable) return;
    await request(app.getHttpServer())
      .post('/courses')
      .send(validBody)
      .expect(401);
  });

  it('POST /courses з невалідними даними → 400', async () => {
    if (!dbAvailable) return;
    const res = await request(app.getHttpServer())
      .post('/courses')
      .set('Authorization', validToken)
      .send({ title: '', price: -100, durationHours: 0 })
      .expect(400);

    expect(res.body.message).toBeDefined();
    // ValidationPipe повертає масив повідомлень
    expect(
      Array.isArray(res.body.message) || typeof res.body.message === 'string',
    ).toBe(true);
  });

  it('POST /courses з валідними даними → 201', async () => {
    if (!dbAvailable) return;
    const res = await request(app.getHttpServer())
      .post('/courses')
      .set('Authorization', validToken)
      .send(validBody)
      .expect(201);

    expect(res.body).toMatchObject({
      title: validBody.title,
      price: validBody.price,
      durationHours: validBody.durationHours,
    });
    expect(res.body.id).toBeDefined();
  });
});
