import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import { DifficultyLevel } from '../entities/course.entity.js';

/** Контракт часткового оновлення: ті самі правила, але кожне поле необов'язкове. */
export class UpdateCourseDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  readonly title?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  readonly price?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  readonly durationHours?: number;

  @IsOptional()
  @IsEnum(DifficultyLevel)
  readonly difficultyLevel?: DifficultyLevel;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  readonly instructor?: string;
}
