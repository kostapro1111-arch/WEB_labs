import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { SharedModule } from '../shared/shared.module.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  // CoursesModule експортує CoursesService, SharedModule — STORE_CONFIG та FEE_CALCULATOR
  imports: [CoursesModule, SharedModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
