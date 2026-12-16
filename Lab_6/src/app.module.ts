import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { HttpLoggingMiddleware } from './common/middleware/http-logger.middleware.js';
import { CoursesModule } from './courses/courses.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { SharedModule } from './shared/shared.module.js';

@Module({
  imports: [CoursesModule, SharedModule, OrdersModule],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Логування для всіх маршрутів
    consumer.apply(HttpLoggingMiddleware).forRoutes('*');
  }
}
