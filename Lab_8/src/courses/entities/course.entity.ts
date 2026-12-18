import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CertificateEntity } from './certificate.entity';
import { InstructorEntity } from './instructor.entity';
import { SkillEntity } from './skill.entity';

export enum DifficultyLevel {
  Beginner = 'BEGINNER',
  Middle = 'MIDDLE',
  Advanced = 'ADVANCED',
}

/** PostgreSQL повертає decimal як рядок — перетворюємо на number. */
const decimalTransformer = {
  to: (value?: number): number | undefined => value,
  from: (value: string | null): number | null =>
    value === null ? null : parseFloat(value),
};

/**
 * Варіант 9: Онлайн-курси (базова сутність).
 *
 * Зв'язки:
 * - Many-to-One → InstructorEntity (викладач)
 * - Many-to-Many → SkillEntity (навички)
 * - One-to-One   → CertificateEntity (сертифікат)
 */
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

  // ——— Many-to-One / One-to-Many (курс → викладач) ———
  @ManyToOne(() => InstructorEntity, (instructor) => instructor.courses, {
    onDelete: 'SET NULL',
    nullable: true,
    eager: false,
  })
  @JoinColumn({ name: 'instructor_id' })
  instructor!: InstructorEntity | null;

  // ——— Many-to-Many (курс ↔ навички) ———
  @ManyToMany(() => SkillEntity, (skill) => skill.courses, {
    cascade: true,
  })
  @JoinTable({
    name: 'course_skills',
    joinColumn: { name: 'course_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'skill_id', referencedColumnName: 'id' },
  })
  skills!: SkillEntity[];

  // ——— One-to-One (курс ↔ сертифікат) ———
  @OneToOne(() => CertificateEntity, (certificate) => certificate.course, {
    cascade: true,
    nullable: true,
  })
  certificate!: CertificateEntity | null;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt!: Date;

  @DeleteDateColumn({ type: 'timestamp with time zone', nullable: true })
  deletedAt!: Date | null;
}
