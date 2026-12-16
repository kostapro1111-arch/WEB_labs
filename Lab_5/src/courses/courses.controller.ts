import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { RequestIdService } from '../shared/request-id.service.js';
import { CoursesService } from './courses.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CourseEntity } from './entities/course.entity.js';

@Controller('courses')
export class CoursesController {
  private readonly logger = new Logger(CoursesController.name);

  constructor(
    private readonly coursesService: CoursesService,
    // Scope.REQUEST: контролер також стає request-scoped (новий екземпляр на запит)
    private readonly requestIdService: RequestIdService,
  ) {}

  @Get()
  @Header('X-API-Version', '1.0')
  @Header('X-Service-Status', 'operational')
  findAll(
    @Res({ passthrough: true }) res: Response,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ): CourseEntity[] {
    this.markRequest(res, 'GET /courses');
    return this.coursesService.findAll(search, limit);
  }

  @Get(':id')
  findOne(
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
  ): CourseEntity {
    this.markRequest(res, `GET /courses/${id}`);
    return this.coursesService.findOne(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Res({ passthrough: true }) res: Response,
    @Body() createCourseDto: CreateCourseDto,
  ): CourseEntity {
    this.markRequest(res, 'POST /courses');
    return this.coursesService.create(createCourseDto);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCourseDto: UpdateCourseDto,
  ): CourseEntity {
    return this.coursesService.update(id, updateCourseDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): void {
    this.coursesService.remove(id);
  }

  /** Фіксуємо id запиту в логах та у заголовку відповіді X-Request-Id. */
  private markRequest(res: Response, action: string): void {
    res.setHeader('X-Request-Id', this.requestIdService.requestId);
    this.logger.log(
      `${action} -> requestId=${this.requestIdService.requestId}, екземпляр #${this.requestIdService.instanceNumber}`,
    );
  }
}
