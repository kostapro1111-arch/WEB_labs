import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Початкова міграція: таблиці courses, instructors та зовнішній ключ (Many-to-One).
 * Рівень 1.
 */
export class InitialSchema1734500000000 implements MigrationInterface {
  name = 'InitialSchema1734500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      CREATE TYPE "public"."courses_difficultylevel_enum" AS ENUM('BEGINNER', 'MIDDLE', 'ADVANCED')
    `);

    await queryRunner.query(`
      CREATE TABLE "instructors" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "fullName" character varying(150) NOT NULL,
        "specialization" character varying(150),
        "email" character varying(255),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_instructors" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "courses" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "title" character varying(150) NOT NULL,
        "price" numeric(10,2) NOT NULL,
        "durationHours" integer NOT NULL,
        "difficultyLevel" "public"."courses_difficultylevel_enum" NOT NULL DEFAULT 'BEGINNER',
        "instructor_id" uuid,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_courses" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      ALTER TABLE "courses"
      ADD CONSTRAINT "FK_courses_instructor"
      FOREIGN KEY ("instructor_id") REFERENCES "instructors"("id")
      ON DELETE SET NULL ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "courses" DROP CONSTRAINT "FK_courses_instructor"`,
    );
    await queryRunner.query(`DROP TABLE "courses"`);
    await queryRunner.query(`DROP TABLE "instructors"`);
    await queryRunner.query(
      `DROP TYPE "public"."courses_difficultylevel_enum"`,
    );
  }
}
