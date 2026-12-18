import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CreateCourseDto } from './dto/create-course.dto';
import { CreateInstructorDto } from './dto/create-instructor.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { TransactionalCourseDto } from './dto/transactional-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CertificateEntity } from './entities/certificate.entity';
import { CourseEntity } from './entities/course.entity';
import { InstructorEntity } from './entities/instructor.entity';
import { SkillEntity } from './entities/skill.entity';

export interface PaginatedResult<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(CourseEntity)
    private readonly courseRepo: Repository<CourseEntity>,
    @InjectRepository(InstructorEntity)
    private readonly instructorRepo: Repository<InstructorEntity>,
    @InjectRepository(SkillEntity)
    private readonly skillRepo: Repository<SkillEntity>,
    @InjectRepository(CertificateEntity)
    private readonly certificateRepo: Repository<CertificateEntity>,
    private readonly dataSource: DataSource,
  ) {}

  // ─────────────────── Instructors ───────────────────

  async createInstructor(dto: CreateInstructorDto): Promise<InstructorEntity> {
    const instructor = this.instructorRepo.create(dto);
    return this.instructorRepo.save(instructor);
  }

  async findAllInstructors(): Promise<InstructorEntity[]> {
    return this.instructorRepo.find({ order: { fullName: 'ASC' } });
  }

  // ─────────────────── Courses CRUD ───────────────────

  async create(dto: CreateCourseDto): Promise<CourseEntity> {
    const course = this.courseRepo.create({
      title: dto.title,
      price: dto.price,
      durationHours: dto.durationHours,
      difficultyLevel: dto.difficultyLevel,
    });

    if (dto.instructorId) {
      const instructor = await this.instructorRepo.findOneBy({
        id: dto.instructorId,
      });
      if (!instructor) {
        throw new NotFoundException(
          `Викладач з ID ${dto.instructorId} не знайдений`,
        );
      }
      course.instructor = instructor;
    }

    if (dto.skills?.length) {
      course.skills = await this.resolveSkills(dto.skills);
    }

    if (dto.certificate) {
      course.certificate = this.certificateRepo.create(dto.certificate);
    }

    return this.courseRepo.save(course);
  }

  /**
   * Отримання курсу за ID з підвантаженням пов'язаного викладача (relations).
   * Рівень 1.
   */
  async findOne(id: string): Promise<CourseEntity> {
    const course = await this.courseRepo.findOne({
      where: { id },
      relations: ['instructor'],
    });
    if (!course) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return course;
  }

  /**
   * Повний агрегат: 1:1 + 1:M + M:N через QueryBuilder.
   * Рівень 3.
   */
  async findOneFull(id: string): Promise<CourseEntity> {
    const course = await this.courseRepo
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .leftJoinAndSelect('course.skills', 'skill')
      .leftJoinAndSelect('course.certificate', 'certificate')
      .where('course.id = :id', { id })
      .andWhere('course.deletedAt IS NULL')
      .getOne();

    if (!course) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return course;
  }

  /**
   * Список з пагінацією та фільтрацією за навичкою (QueryBuilder + M:N).
   * Рівень 2.
   */
  async findAll(query: PaginationQueryDto): Promise<PaginatedResult<CourseEntity>> {
    const { page, limit, search, sortBy, order, skill } = query;

    const qb = this.courseRepo
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .leftJoinAndSelect('course.skills', 'skill')
      .leftJoinAndSelect('course.certificate', 'certificate')
      .where('course.deletedAt IS NULL');

    if (search) {
      qb.andWhere('course.title ILIKE :search', {
        search: `%${this.escapeLike(search)}%`,
      });
    }

    if (skill) {
      qb.innerJoin('course.skills', 'filterSkill').andWhere(
        'filterSkill.name ILIKE :skillName',
        { skillName: `%${this.escapeLike(skill)}%` },
      );
    }

    qb.orderBy(`course.${sortBy}`, order)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) || 0 },
    };
  }

  async update(id: string, dto: UpdateCourseDto): Promise<CourseEntity> {
    const course = await this.findOneFull(id);

    if (dto.title !== undefined) course.title = dto.title;
    if (dto.price !== undefined) course.price = dto.price;
    if (dto.durationHours !== undefined) course.durationHours = dto.durationHours;
    if (dto.difficultyLevel !== undefined)
      course.difficultyLevel = dto.difficultyLevel;

    if (dto.instructorId !== undefined) {
      if (dto.instructorId === null as unknown as string) {
        course.instructor = null;
      } else {
        const instructor = await this.instructorRepo.findOneBy({
          id: dto.instructorId,
        });
        if (!instructor) {
          throw new NotFoundException(
            `Викладач з ID ${dto.instructorId} не знайдений`,
          );
        }
        course.instructor = instructor;
      }
    }

    if (dto.skills) {
      course.skills = await this.resolveSkills(dto.skills);
    }

    if (dto.certificate) {
      if (course.certificate) {
        Object.assign(course.certificate, dto.certificate);
      } else {
        course.certificate = this.certificateRepo.create(dto.certificate);
      }
    }

    return this.courseRepo.save(course);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.courseRepo.softDelete(id);
  }

  async restore(id: string): Promise<{ message: string }> {
    const course = await this.courseRepo.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!course) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    if (course.deletedAt === null) {
      return { message: 'Сутність не була видалена' };
    }
    await this.courseRepo.restore(id);
    return { message: 'Сутність успішно відновлена' };
  }

  // ─────────────────── Транзакція (Рівень 3) ───────────────────

  /**
   * Атомарне створення курсу + skills + certificate в одній транзакції.
   * Якщо forceError=true або price < 0 — кидається помилка і весь rollback.
   */
  async createTransactional(
    dto: TransactionalCourseDto,
  ): Promise<CourseEntity> {
    return this.dataSource.transaction(async (manager) => {
      if (dto.price < 0) {
        throw new BadRequestException(
          "Ціна не може бути від'ємною. Транзакцію відкочено.",
        );
      }

      const course = manager.create(CourseEntity, {
        title: dto.title,
        price: dto.price,
        durationHours: dto.durationHours,
        difficultyLevel: dto.difficultyLevel,
      });

      if (dto.instructorId) {
        const instructor = await manager.findOneBy(InstructorEntity, {
          id: dto.instructorId,
        });
        if (!instructor) {
          throw new NotFoundException(
            `Викладач з ID ${dto.instructorId} не знайдений`,
          );
        }
        course.instructor = instructor;
      }

      if (dto.skills?.length) {
        const resolved: SkillEntity[] = [];
        for (const s of dto.skills) {
          let skill = await manager.findOneBy(SkillEntity, { name: s.name });
          if (!skill) {
            skill = manager.create(SkillEntity, {
              name: s.name,
              description: s.description ?? null,
            });
            skill = await manager.save(skill);
          }
          resolved.push(skill);
        }
        course.skills = resolved;
      }

      const savedCourse = await manager.save(course);

      if (dto.certificate) {
        const cert = manager.create(CertificateEntity, {
          ...dto.certificate,
          course: savedCourse,
        });
        await manager.save(cert);
      }

      if (dto.forceError) {
        throw new BadRequestException(
          'Імітація збою бізнес-логіки. Транзакцію відкочено — жоден рядок не записано.',
        );
      }

      const full = await manager
        .createQueryBuilder(CourseEntity, 'course')
        .leftJoinAndSelect('course.instructor', 'instructor')
        .leftJoinAndSelect('course.skills', 'skill')
        .leftJoinAndSelect('course.certificate', 'certificate')
        .where('course.id = :id', { id: savedCourse.id })
        .getOne();

      return full!;
    });
  }

  // ─────────────────── Helpers ───────────────────

  private async resolveSkills(
    items: { name: string; description?: string }[],
  ): Promise<SkillEntity[]> {
    const result: SkillEntity[] = [];
    for (const item of items) {
      let skill = await this.skillRepo.findOneBy({ name: item.name });
      if (!skill) {
        skill = this.skillRepo.create({
          name: item.name,
          description: item.description ?? null,
        });
        skill = await this.skillRepo.save(skill);
      }
      result.push(skill);
    }
    return result;
  }

  private escapeLike(value: string): string {
    return value.replace(/[%_\\]/g, '\\$&');
  }
}
