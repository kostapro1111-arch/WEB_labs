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

  /**
   * Усі курси з необов'язковим пошуком за назвою та обмеженням кількості.
   * Типи й діапазони (limit — ціле число >= 0) гарантує ValidationPipe.
   */
  findAll(search?: string, limit?: number): CourseEntity[] {
    let result = this.items;

    if (search) {
      const needle = search.toLowerCase();
      result = result.filter((c) => c.title.toLowerCase().includes(needle));
    }

    if (limit !== undefined) {
      result = result.slice(0, limit);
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
    const course: CourseEntity = {
      id: randomUUID(),
      slug: this.buildSlug(dto.title),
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

    // Slug залежить від назви, тож при зміні title перегенеровуємо його
    const slug =
      patch.title !== undefined ? this.buildSlug(patch.title) : course.slug;

    Object.assign(course, patch, { slug });
    return course;
  }

  remove(id: string): void {
    const course = this.findOne(id); // кине 404, якщо немає
    this.items = this.items.filter((c) => c.id !== course.id);
  }

  /** Назва з одних лише символів на кшталт "!!!" не дає придатного slug. */
  private buildSlug(title: string): string {
    const slug = this.slugService.generateSlug(title);
    if (slug === '') {
      throw new BadRequestException(
        'title має містити хоча б одну літеру або цифру',
      );
    }
    return slug;
  }
}
