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
