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

export class CreateCertificateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  templateName!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  level!: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class CreateSkillDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;
}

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

  /** ID існуючого викладача (Many-to-One) */
  @IsOptional()
  @IsUUID()
  instructorId?: string;

  /** Список навичок (Many-to-Many) */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSkillDto)
  skills?: CreateSkillDto[];

  /** Шаблон сертифіката (One-to-One) */
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateCertificateDto)
  certificate?: CreateCertificateDto;
}
