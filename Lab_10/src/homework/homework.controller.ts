import { Body, Controller, Post } from '@nestjs/common';
import { PublishGradeDto } from './dto/publish-grade.dto';
import { HomeworkService } from './homework.service';

@Controller('homework')
export class HomeworkController {
  constructor(private readonly homeworkService: HomeworkService) {}

  /**
   * POST /homework/grade
   * Бізнес-сценарій варіанту 9: публікація оцінки → WS + Email
   */
  @Post('grade')
  publishGrade(@Body() dto: PublishGradeDto) {
    return this.homeworkService.publishGrade(dto);
  }
}
