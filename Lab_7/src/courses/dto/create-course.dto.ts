import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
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
  price!: number;

  @IsInt()
  @Min(1)
  durationHours!: number;

  @IsEnum(DifficultyLevel)
  difficultyLevel!: DifficultyLevel;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  instructor!: string;
}
