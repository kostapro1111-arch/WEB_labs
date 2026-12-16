import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { SlugService } from '../shared/slug/slug.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CourseEntity, DifficultyLevel } from './entities/course.entity.js';

/** Поля, які дозволено змінювати через PATCH (id та slug напряму не змінюються). */
const UPDATABLE_FIELDS = [
  'title',
  'price',
  'durationHours',
  'difficultyLevel',
  'instructor',
] as const;

/** Початкові тестові дані, що завантажуються в onModuleInit(). */
const SEED_COURSES: Array<Omit<CourseEntity, 'slug'>> = [
  {
    id: 'course-1',
    title: 'TypeScript з нуля до NestJS',
    price: 1999,
    durationHours: 40,
    difficultyLevel: DifficultyLevel.Beginner,
    instructor: 'Олена Коваленко',
  },
  {
    id: 'course-2',
    title: 'Node.js: просунуті патерни',
    price: 2999,
    durationHours: 32,
    difficultyLevel: DifficultyLevel.Advanced,
    instructor: 'Андрій Шевченко',
  },
];

@Injectable()
export class CoursesService implements OnModuleInit {
  private readonly logger = new Logger(CoursesService.name);

  /** In-memory сховище; наповнюється в onModuleInit(). */
  private items: CourseEntity[] = [];

  // Constructor injection: SlugService надходить із SharedModule
  constructor(private readonly slugService: SlugService) {}

  /** Lifecycle hook: викликається, коли залежності модуля розв'язано. */
  onModuleInit(): void {
    for (const seed of SEED_COURSES) {
      this.items.push({
        ...seed,
        slug: this.slugService.generateSlug(seed.title),
      });
    }
    this.logger.log(
      'Ініціалізація модуля завершена. Завантажено початкові тестові дані.',
    );
  }

  /** Усі курси з необов'язковим пошуком за назвою та обмеженням кількості. */
  findAll(search?: string, limit?: string): CourseEntity[] {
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

  /** Використовується також OrdersService (міжмодульна взаємодія). */
  findOne(id: string): CourseEntity {
    const course = this.items.find((c) => c.id === id);
    if (!course) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return course;
  }

  create(dto: CreateCourseDto): CourseEntity {
    this.assertCreatePayload(dto);

    const course: CourseEntity = {
      id: randomUUID(),
      slug: this.slugService.generateSlug(dto.title),
      title: dto.title,
      price: dto.price,
      durationHours: dto.durationHours,
      difficultyLevel: dto.difficultyLevel,
      instructor: dto.instructor,
    };
    this.items.push(course);
    return course;
  }

  update(id: string, dto: UpdateCourseDto): CourseEntity {
    const course = this.findOne(id);

    // Оновлюємо лише передані поля з білого списку (id змінити неможливо)
    const patch: Partial<CourseEntity> = {};
    for (const field of UPDATABLE_FIELDS) {
      if (dto[field] !== undefined) {
        Object.assign(patch, { [field]: dto[field] });
      }
    }
    this.assertValidFields(patch);

    Object.assign(course, patch);
    // Slug залежить від назви, тож при зміні title перегенеровуємо його
    if (patch.title !== undefined) {
      course.slug = this.slugService.generateSlug(course.title);
    }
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
  private assertValidFields(data: Partial<CourseEntity>): void {
    const errors: string[] = [];

    if (data.title !== undefined && !this.isNonEmptyString(data.title)) {
      errors.push('title має бути непорожнім рядком');
    } else if (
      data.title !== undefined &&
      this.slugService.generateSlug(data.title) === ''
    ) {
      errors.push('title має містити хоча б одну літеру або цифру');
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
