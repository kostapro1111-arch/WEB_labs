import { DifficultyLevel } from '../entities/course.entity.js';

/** Контракт створення курсу: усі поля обов'язкові. */
export class CreateCourseDto {
  readonly title: string;
  readonly price: number;
  readonly durationHours: number;
  readonly difficultyLevel: DifficultyLevel;
  readonly instructor: string;
}
