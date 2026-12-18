import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { CertificateEntity } from './entities/certificate.entity';
import { CourseEntity } from './entities/course.entity';
import { InstructorEntity } from './entities/instructor.entity';
import { SkillEntity } from './entities/skill.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CourseEntity,
      InstructorEntity,
      SkillEntity,
      CertificateEntity,
    ]),
  ],
  controllers: [CoursesController],
  providers: [CoursesService],
})
export class CoursesModule {}
