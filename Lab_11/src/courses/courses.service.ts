import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CourseEntity } from './entities/course.entity';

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

  async findAll(): Promise<CourseEntity[]> {
    return this.courseRepo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<CourseEntity> {
    const course = await this.courseRepo.findOneBy({ id });
    if (!course) {
      throw new NotFoundException(`Курс з ID ${id} не знайдений`);
    }
    return course;
  }

  async update(id: string, dto: UpdateCourseDto): Promise<CourseEntity> {
    const course = await this.findOne(id);
    Object.assign(course, dto);
    return this.courseRepo.save(course);
  }

  async remove(id: string): Promise<void> {
    const course = await this.findOne(id);
    await this.courseRepo.remove(course);
  }
}
