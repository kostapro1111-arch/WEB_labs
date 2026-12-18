import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { CreateInstructorDto } from './dto/create-instructor.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { TransactionalCourseDto } from './dto/transactional-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

@Controller()
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  // ── Instructors ──────────────────────────────────────

  @Post('instructors')
  createInstructor(@Body() dto: CreateInstructorDto) {
    return this.coursesService.createInstructor(dto);
  }

  @Get('instructors')
  findAllInstructors() {
    return this.coursesService.findAllInstructors();
  }

  // ── Courses ──────────────────────────────────────────

  @Post('courses')
  create(@Body() dto: CreateCourseDto) {
    return this.coursesService.create(dto);
  }

  /**
   * Транзакційне створення (Рівень 3).
   * POST /courses/transactional
   */
  @Post('courses/transactional')
  createTransactional(@Body() dto: TransactionalCourseDto) {
    return this.coursesService.createTransactional(dto);
  }

  @Get('courses')
  findAll(@Query() query: PaginationQueryDto) {
    return this.coursesService.findAll(query);
  }

  /**
   * Курс з викладачем (relations) — Рівень 1.
   */
  @Get('courses/:id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.coursesService.findOne(id);
  }

  /**
   * Повний агрегат (1:1 + 1:M + M:N) через QueryBuilder — Рівень 3.
   */
  @Get('courses/:id/full')
  findOneFull(@Param('id', ParseUUIDPipe) id: string) {
    return this.coursesService.findOneFull(id);
  }

  @Patch('courses/:id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCourseDto,
  ) {
    return this.coursesService.update(id, dto);
  }

  @Delete('courses/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.coursesService.remove(id);
  }

  @Patch('courses/:id/restore')
  restore(@Param('id', ParseUUIDPipe) id: string) {
    return this.coursesService.restore(id);
  }
}
