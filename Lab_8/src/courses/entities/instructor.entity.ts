import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CourseEntity } from './course.entity';

/**
 * Варіант 9 — InstructorEntity (Викладач / Ментор).
 * Зв'язок One-to-Many: один викладач веде багато курсів.
 */
@Entity('instructors')
export class InstructorEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150 })
  fullName!: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  specialization!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email!: string | null;

  @OneToMany(() => CourseEntity, (course) => course.instructor)
  courses!: CourseEntity[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt!: Date;
}
