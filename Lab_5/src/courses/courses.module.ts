import { Module } from '@nestjs/common';
import { SharedModule } from '../shared/shared.module.js';
import { CoursesController } from './courses.controller.js';
import { CoursesService } from './courses.service.js';

@Module({
  imports: [SharedModule], // потрібен SlugService
  controllers: [CoursesController],
  providers: [CoursesService],
  exports: [CoursesService], // OrdersModule отримає доступ до каталогу
})
export class CoursesModule {}
