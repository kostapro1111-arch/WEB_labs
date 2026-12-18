import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CourseEntity } from './course.entity';

/**
 * Варіант 9 — CertificateEntity (Шаблон сертифіката).
 * Зв'язок One-to-One з CourseEntity.
 * Зовнішній ключ (owning side) — на боці сертифіката.
 */
@Entity('certificates')
export class CertificateEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 200 })
  templateName!: string;

  @Column({ type: 'varchar', length: 50 })
  level!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @OneToOne(() => CourseEntity, (course) => course.certificate, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'course_id' })
  course!: CourseEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt!: Date;
}
