import { Module } from '@nestjs/common';
import { CoursesModule } from './courses/courses.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { SharedModule } from './shared/shared.module.js';

/** Кореневий модуль містить лише імпорти feature- та shared-модулів. */
@Module({
  imports: [CoursesModule, SharedModule, OrdersModule],
})
export class AppModule {}
