import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiProperty({
    description: 'Назва онлайн-курсу',
    example: 'TypeScript для бекенду',
    maxLength: 150,
  })
  @IsString()
  @IsNotEmpty({ message: 'Назва курсу не може бути порожньою' })
  @MaxLength(150)
  title!: string;

  @ApiProperty({
    description: 'Вартість курсу в грн',
    example: 2500,
    minimum: 0,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'Ціна не може бути від\'ємною' })
  @Type(() => Number)
  price!: number;

  @ApiProperty({
    description: 'Тривалість курсу в годинах',
    example: 40,
    minimum: 1,
  })
  @IsInt()
  @Min(1, { message: 'Тривалість має бути щонайменше 1 година' })
  @Type(() => Number)
  durationHours!: number;

  @ApiProperty({
    description: 'Рівень складності',
    enum: DifficultyLevel,
    example: DifficultyLevel.Middle,
  })
  @IsEnum(DifficultyLevel)
  difficultyLevel!: DifficultyLevel;

  @ApiPropertyOptional({
    description: 'Ім\'я викладача',
    example: 'Олена Коваль',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  instructorName?: string;
}
