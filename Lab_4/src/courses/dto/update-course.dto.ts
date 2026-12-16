import { DifficultyLevel } from '../entities/course.entity.js';

/** Контракт часткового оновлення курсу: усі поля необов'язкові. */
export class UpdateCourseDto {
  readonly title?: string;
  readonly price?: number;
  readonly durationHours?: number;
  readonly difficultyLevel?: DifficultyLevel;
  readonly instructor?: string;
}
