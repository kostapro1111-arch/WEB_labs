import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { DifficultyLevel } from '../entities/course.entity';
import { CreateCertificateDto, CreateSkillDto } from './create-course.dto';

/**
 * DTO для транзакційного створення курсу разом із 1:1 та M:N зв'язками.
 * Містить прапорець forceError для демонстрації rollback.
 */
export class TransactionalCourseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title!: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Type(() => Number)
  price!: number;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  durationHours!: number;

  @IsEnum(DifficultyLevel)
  difficultyLevel!: DifficultyLevel;

  @IsOptional()
  @IsUUID()
  instructorId?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSkillDto)
  skills?: CreateSkillDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateCertificateDto)
  certificate?: CreateCertificateDto;

  /**
   * Якщо true — після збереження частини даних кидається помилка,
   * щоб продемонструвати повний rollback транзакції.
   */
  @IsOptional()
  forceError?: boolean;
}
