import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Міграція One-to-One: таблиця certificates з FK на courses (CASCADE).
 * Рівень 3.
 */
export class AddOneToOneCertificate1734500002000 implements MigrationInterface {
  name = 'AddOneToOneCertificate1734500002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "certificates" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "templateName" character varying(200) NOT NULL,
        "level" character varying(50) NOT NULL,
        "description" text,
        "course_id" uuid,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_certificates" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_certificates_course" UNIQUE ("course_id")
      )
    `);

    await queryRunner.query(`
      ALTER TABLE "certificates"
      ADD CONSTRAINT "FK_certificates_course"
      FOREIGN KEY ("course_id") REFERENCES "courses"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "certificates" DROP CONSTRAINT "FK_certificates_course"`,
    );
    await queryRunner.query(`DROP TABLE "certificates"`);
  }
}
