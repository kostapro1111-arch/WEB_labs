import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsOrder, ILike, Repository } from 'typeorm';
import { CreateCourseDto } from './dto/create-course.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CourseEntity } from './entities/course.entity';

export interface PaginatedResult<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(CourseEntity)
    private readonly courseRepo: Repository<CourseEntity>,
  ) {}

  async create(dto: CreateCourseDto): Promise<CourseEntity> {
    const course = this.courseRepo.create(dto);
    return this.courseRepo.save(course);
  }

  async findAll(query: PaginationQueryDto): Promise<PaginatedResult<CourseEntity>> {
    const { page, limit, search, sortBy, order } = query;

    const [data, total] = await this.courseRepo.findAndCount({
      where: search ? { title: ILike(`%${this.escapeLike(search)}%`) } : {},
      order: { [sortBy]: order } as FindOptionsOrder<CourseEntity>,
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string): Promise<CourseEntity> {
    const course = await this.courseRepo.findOneBy({ id });
    if (!course) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return course;
  }

  async update(id: string, dto: UpdateCourseDto): Promise<CourseEntity> {
    const course = await this.findOne(id);
    Object.assign(course, dto);
    return this.courseRepo.save(course);
  }

  /** М'яке видалення: у колонку deletedAt записується поточний час. */
  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.courseRepo.softDelete(id);
  }

  /** Відновлення м'яко видаленої сутності. */
  async restore(id: string): Promise<{ message: string }> {
    const course = await this.courseRepo.findOne({ where: { id }, withDeleted: true });
    if (!course) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    if (course.deletedAt === null) {
      return { message: 'Сутність не була видалена' };
    }
    await this.courseRepo.restore(id);
    return { message: 'Сутність успішно відновлена' };
  }

  /** Екранування спецсимволів LIKE (%, _, \). */
  private escapeLike(value: string): string {
    return value.replace(/[\\%_]/g, '\\$&');
  }
}
