import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { Course, DifficultyLevel } from './entities/course.entity.js';

/** Поля, які дозволено змінювати через PATCH (id змінити не можна). */
const UPDATABLE_FIELDS = [
  'title',
  'price',
  'durationHours',
  'difficultyLevel',
  'instructor',
] as const;

@Injectable()
export class CoursesService {
  /** In-memory сховище з початковими тестовими записами. */
  private items: Course[] = [
    {
      id: '1',
      title: 'TypeScript з нуля до NestJS',
      price: 1999,
      durationHours: 40,
      difficultyLevel: DifficultyLevel.Beginner,
      instructor: 'Олена Коваленко',
    },
    {
      id: '2',
      title: 'Node.js: просунуті патерни',
      price: 2999,
      durationHours: 32,
      difficultyLevel: DifficultyLevel.Advanced,
      instructor: 'Андрій Шевченко',
    },
    {
      id: '3',
      title: 'Основи Git та GitHub',
      price: 499,
      durationHours: 8,
      difficultyLevel: DifficultyLevel.Beginner,
      instructor: 'Марія Бондаренко',
    },
  ];

  /** Усі курси з необов'язковим пошуком за назвою та обмеженням кількості. */
  findAll(search?: string, limit?: string): Course[] {
    let result = this.items;

    if (search) {
      const needle = search.toLowerCase();
      result = result.filter((c) => c.title.toLowerCase().includes(needle));
    }

    if (limit !== undefined) {
      const max = Number(limit);
      if (!Number.isInteger(max) || max < 0) {
        throw new BadRequestException(
          'Параметр limit має бути невід’ємним цілим числом',
        );
      }
      result = result.slice(0, max);
    }

    return result;
  }

  findOne(id: string): Course {
    const course = this.items.find((c) => c.id === id);
    if (!course) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return course;
  }

  create(dto: CreateCourseDto): Course {
    this.assertCreatePayload(dto);

    const course: Course = {
      id: randomUUID(),
      title: dto.title,
      price: dto.price,
      durationHours: dto.durationHours,
      difficultyLevel: dto.difficultyLevel,
      instructor: dto.instructor,
    };
    this.items.push(course);
    return course;
  }

  update(id: string, dto: UpdateCourseDto): Course {
    const course = this.findOne(id);

    // Оновлюємо лише передані поля з білого списку (id змінити неможливо)
    const patch: Partial<Course> = {};
    for (const field of UPDATABLE_FIELDS) {
      if (dto[field] !== undefined) {
        Object.assign(patch, { [field]: dto[field] });
      }
    }
    this.assertValidFields(patch);

    Object.assign(course, patch);
    return course;
  }

  remove(id: string): void {
    const course = this.findOne(id); // кине 404, якщо немає
    this.items = this.items.filter((c) => c.id !== course.id);
  }

  /** Усі п'ять полів обов'язкові при створенні. */
  private assertCreatePayload(dto: CreateCourseDto): void {
    const missing = UPDATABLE_FIELDS.filter(
      (field) => dto?.[field] === undefined || dto[field] === null,
    );
    if (missing.length > 0) {
      throw new BadRequestException(
        `Відсутні обов’язкові поля: ${missing.join(', ')}`,
      );
    }
    this.assertValidFields(dto);
  }

  /** Перевірка типів і діапазонів тих полів, що передані. */
  private assertValidFields(data: Partial<Course>): void {
    const errors: string[] = [];

    if (data.title !== undefined && !this.isNonEmptyString(data.title)) {
      errors.push('title має бути непорожнім рядком');
    }
    if (data.instructor !== undefined && !this.isNonEmptyString(data.instructor)) {
      errors.push('instructor має бути непорожнім рядком');
    }
    if (
      data.price !== undefined &&
      !(typeof data.price === 'number' && Number.isFinite(data.price) && data.price >= 0)
    ) {
      errors.push('price має бути невід’ємним числом');
    }
    if (
      data.durationHours !== undefined &&
      !(
        typeof data.durationHours === 'number' &&
        Number.isFinite(data.durationHours) &&
        data.durationHours > 0
      )
    ) {
      errors.push('durationHours має бути додатним числом');
    }
    if (
      data.difficultyLevel !== undefined &&
      !Object.values(DifficultyLevel).includes(data.difficultyLevel)
    ) {
      errors.push(
        `difficultyLevel має бути одним зі значень: ${Object.values(DifficultyLevel).join(', ')}`,
      );
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
  }

  private isNonEmptyString(value: unknown): boolean {
    return typeof value === 'string' && value.trim().length > 0;
  }
}
