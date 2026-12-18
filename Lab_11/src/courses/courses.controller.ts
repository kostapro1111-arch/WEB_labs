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
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CourseEntity } from './entities/course.entity';

/**
 * Спрощена перевірка Bearer-токена для демонстрації 401 у тестах і Swagger.
 * У реальній системі використовується JwtAuthGuard (див. Lab_9).
 */
function assertBearer(auth?: string): void {
  if (!auth || !auth.startsWith('Bearer ') || auth.length < 15) {
    throw new UnauthorizedException('Відсутній або недійсний токен');
  }
}

@ApiTags('Курси')
@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @ApiOperation({ summary: 'Список усіх курсів' })
  @ApiResponse({ status: 200, description: 'Список курсів отримано' })
  findAll(): Promise<CourseEntity[]> {
    return this.coursesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Отримати курс за ID' })
  @ApiParam({ name: 'id', description: 'UUID курсу' })
  @ApiResponse({ status: 200, description: 'Курс знайдено' })
  @ApiResponse({ status: 404, description: 'Курс не знайдено' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<CourseEntity> {
    return this.coursesService.findOne(id);
  }

  @Post()
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Створення нового курсу (потрібна авторизація)' })
  @ApiResponse({ status: 201, description: 'Курс успішно створено' })
  @ApiResponse({ status: 400, description: 'Некоректні вхідні дані' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний токен' })
  create(
    @Body() dto: CreateCourseDto,
    @Headers('authorization') auth?: string,
  ): Promise<CourseEntity> {
    assertBearer(auth);
    return this.coursesService.create(dto);
  }

  @Patch(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Оновлення курсу' })
  @ApiParam({ name: 'id', description: 'UUID курсу' })
  @ApiResponse({ status: 200, description: 'Курс оновлено' })
  @ApiResponse({ status: 401, description: 'Відсутній токен' })
  @ApiResponse({ status: 404, description: 'Курс не знайдено' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCourseDto,
    @Headers('authorization') auth?: string,
  ): Promise<CourseEntity> {
    assertBearer(auth);
    return this.coursesService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Видалення курсу' })
  @ApiParam({ name: 'id', description: 'UUID курсу' })
  @ApiResponse({ status: 204, description: 'Курс видалено' })
  @ApiResponse({ status: 401, description: 'Відсутній токен' })
  @ApiResponse({ status: 404, description: 'Курс не знайдено' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('authorization') auth?: string,
  ): Promise<void> {
    assertBearer(auth);
    await this.coursesService.remove(id);
  }
}
