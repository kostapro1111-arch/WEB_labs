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
