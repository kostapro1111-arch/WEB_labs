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
