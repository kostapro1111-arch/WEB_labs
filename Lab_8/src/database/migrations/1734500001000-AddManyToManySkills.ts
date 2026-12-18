import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Міграція Many-to-Many: таблиця skills + проміжна course_skills.
 * Рівень 2.
 */
export class AddManyToManySkills1734500001000 implements MigrationInterface {
  name = 'AddManyToManySkills1734500001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "skills" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(100) NOT NULL,
        "description" text,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_skills_name" UNIQUE ("name"),
        CONSTRAINT "PK_skills" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "course_skills" (
        "course_id" uuid NOT NULL,
        "skill_id" uuid NOT NULL,
        CONSTRAINT "PK_course_skills" PRIMARY KEY ("course_id", "skill_id")
      )
    `);

    await queryRunner.query(`
      ALTER TABLE "course_skills"
      ADD CONSTRAINT "FK_course_skills_course"
      FOREIGN KEY ("course_id") REFERENCES "courses"("id")
      ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "course_skills"
      ADD CONSTRAINT "FK_course_skills_skill"
      FOREIGN KEY ("skill_id") REFERENCES "skills"("id")
      ON DELETE CASCADE ON UPDATE CASCADE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "course_skills" DROP CONSTRAINT "FK_course_skills_skill"`,
    );
    await queryRunner.query(
      `ALTER TABLE "course_skills" DROP CONSTRAINT "FK_course_skills_course"`,
    );
    await queryRunner.query(`DROP TABLE "course_skills"`);
    await queryRunner.query(`DROP TABLE "skills"`);
  }
}
