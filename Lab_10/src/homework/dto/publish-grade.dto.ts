import { Type } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class PublishGradeDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @IsString()
  @IsNotEmpty()
  studentName!: string;

  @IsEmail()
  studentEmail!: string;

  @IsString()
  @IsNotEmpty()
  assignmentTitle!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  grade!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxGrade!: number;

  @IsString()
  @IsNotEmpty()
  comment!: string;

  @IsString()
  @IsNotEmpty()
  mentorName!: string;
}
