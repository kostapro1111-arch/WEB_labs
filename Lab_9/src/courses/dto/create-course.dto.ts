import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { DifficultyLevel } from '../entities/course.entity';

export class CreateCourseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title!: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Type(() => Number)
  price!: number;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  durationHours!: number;

  @IsEnum(DifficultyLevel)
  difficultyLevel!: DifficultyLevel;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  instructorName?: string;
}
