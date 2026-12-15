import { randomUUID } from "crypto";
import { FrozenEntity } from "../decorators";
import { BaseEntity } from "./base.entity";
import { CreateDto, Sellable, WithStatus } from "./dto";
import { EntityStatus } from "./entity-status";

/** Рівень складності курсу. */
export enum DifficultyLevel {
  Beginner = "BEGINNER",
  Intermediate = "INTERMEDIATE",
  Advanced = "ADVANCED",
}

/**
 * Сутність варіанта 9: «Онлайн-курси та підписки».
 * Клас «заморожується» декоратором @FrozenEntity() — після оголошення
 * до нього неможливо додати або підмінити методи під час виконання.
 */
@FrozenEntity()
export class CourseEntity implements BaseEntity, Sellable, WithStatus {
  readonly id: string;
  readonly createdAt: Date;
  updatedAt: Date;

  title: string;
  price: number;
  durationHours: number;
  difficultyLevel: DifficultyLevel;
  status: EntityStatus;

  constructor(dto: CreateDto<CourseEntity>) {
    const now = new Date();
    this.id = randomUUID();
    this.createdAt = now;
    this.updatedAt = now;

    this.title = dto.title;
    this.price = dto.price;
    this.durationHours = dto.durationHours;
    this.difficultyLevel = dto.difficultyLevel;
    this.status = dto.status;
  }
}
