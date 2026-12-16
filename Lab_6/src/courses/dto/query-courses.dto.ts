import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

/**
 * Query-параметри GET /courses.
 * Завдяки transform: true та @Type(() => Number) рядок "5" з URL
 * автоматично стає числом 5.
 */
export class QueryCoursesDto {
  @IsOptional()
  @IsString()
  readonly search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  readonly limit?: number;
}
