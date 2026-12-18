import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum DifficultyLevel {
  Beginner = 'BEGINNER',
  Middle = 'MIDDLE',
  Advanced = 'ADVANCED',
}

const decimalTransformer = {
  to: (value?: number): number | undefined => value,
  from: (value: string | null): number | null =>
    value === null ? null : parseFloat(value),
};

/** Варіант 9: Онлайн-курси (спрощена сутність для демонстрації RBAC) */
@Entity('courses')
export class CourseEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150 })
  title!: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  price!: number;

  @Column({ type: 'integer' })
  durationHours!: number;

  @Column({
    type: 'enum',
    enum: DifficultyLevel,
    default: DifficultyLevel.Beginner,
  })
  difficultyLevel!: DifficultyLevel;

  @Column({ type: 'varchar', length: 150, nullable: true })
  instructorName!: string | null;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt!: Date;

  @DeleteDateColumn({ type: 'timestamp with time zone', nullable: true })
  deletedAt!: Date | null;
}
