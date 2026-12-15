import { LogExecutionTime } from "../decorators";
import {
  CourseEntity,
  CreateDto,
  EntityAnalytics,
  EntityStatus,
  EntitySummary,
  UpdateDto,
} from "../types";
import { InMemoryRepository } from "./in-memory.repository";

/**
 * Предметний репозиторій курсів (варіант 9).
 * Методи create, update, findAll профілюються декоратором @LogExecutionTime().
 */
export class CourseRepository extends InMemoryRepository<CourseEntity> {
  @LogExecutionTime()
  override create(item: CourseEntity): CourseEntity {
    return super.create(item);
  }

  @LogExecutionTime()
  override update(id: string, patch: UpdateDto<CourseEntity>): CourseEntity | null {
    return super.update(id, patch);
  }

  @LogExecutionTime()
  override findAll(): CourseEntity[] {
    return super.findAll();
  }

  /** Створення курсу з DTO: id та дати формує сам CourseEntity. */
  createFromDto(dto: CreateDto<CourseEntity>): CourseEntity {
    return this.create(new CourseEntity(dto));
  }

  /** Лічильник курсів за статусами (Record<EntityStatus, number>). */
  countByStatus(): EntityAnalytics<CourseEntity> {
    const counters: EntityAnalytics<CourseEntity> = {
      [EntityStatus.Active]: 0,
      [EntityStatus.Archived]: 0,
      [EntityStatus.Draft]: 0,
    };
    for (const course of this.items.values()) {
      counters[course.status] += 1;
    }
    return counters;
  }

  /** Легковажні витяги курсів (Pick: id, title, price). */
  findAllSummaries(): EntitySummary<CourseEntity>[] {
    return Array.from(this.items.values(), ({ id, title, price }) => ({ id, title, price }));
  }
}
