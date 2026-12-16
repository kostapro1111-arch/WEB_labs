import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
} from 'class-validator';
import { DifficultyLevel } from '../entities/course.entity.js';

/** Контракт створення курсу: усі поля обов'язкові та валідуються. */
export class CreateCourseDto {
  @IsString()
  @IsNotEmpty()
  readonly title: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  readonly price: number;

  @IsNumber()
  @IsPositive()
  readonly durationHours: number;

  @IsEnum(DifficultyLevel)
  readonly difficultyLevel: DifficultyLevel;

  @IsString()
  @IsNotEmpty()
  readonly instructor: string;
}
