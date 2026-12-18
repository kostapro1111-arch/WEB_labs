import { Injectable, Logger } from '@nestjs/common';
import { MailService } from '../mail/mail.service';
import { EventsGateway } from '../notifications/events.gateway';
import { PublishGradeDto } from './dto/publish-grade.dto';

@Injectable()
export class HomeworkService {
  private readonly logger = new Logger(HomeworkService.name);

  constructor(
    private readonly eventsGateway: EventsGateway,
    private readonly mailService: MailService,
  ) {}

  /**
   * Публікація оцінки:
   * 1) WebSocket → кімната homework_<userId>, подія gradePublished
   * 2) Email HTML → studentEmail через Mailpit
   */
  async publishGrade(dto: PublishGradeDto) {
    const roomId = `homework_${dto.userId}`;

    const wsPayload = {
      event: 'gradePublished',
      roomId,
      userId: dto.userId,
      assignmentTitle: dto.assignmentTitle,
      grade: dto.grade,
      maxGrade: dto.maxGrade,
      comment: dto.comment,
      mentorName: dto.mentorName,
      at: new Date().toISOString(),
    };

    // 1. Миттєве сповіщення в кімнату
    this.eventsGateway.emitToRoom(roomId, 'gradePublished', wsPayload);

    // 2. HTML-лист
    const html = this.mailService.buildGradeEmailHtml({
      studentName: dto.studentName,
      assignmentTitle: dto.assignmentTitle,
      grade: dto.grade,
      maxGrade: dto.maxGrade,
      comment: dto.comment,
      mentorName: dto.mentorName,
    });

    await this.mailService.sendNotificationEmail(
      dto.studentEmail,
      `Оцінка: ${dto.assignmentTitle} — ${dto.grade}/${dto.maxGrade}`,
      html,
    );

    this.logger.log(
      `Оцінку опубліковано для userId=${dto.userId}, кімната=${roomId}`,
    );

    return {
      success: true,
      message:
        'Оцінку опубліковано: сповіщення надіслано в кімнату та на пошту',
      roomId,
      payload: wsPayload,
    };
  }
}
