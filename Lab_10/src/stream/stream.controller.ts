import { Controller, MessageEvent, Sse } from '@nestjs/common';
import { Observable, interval, map } from 'rxjs';

/**
 * Server-Sent Events — односторонній потік метрик/оновлень.
 * GET /stream/events
 */
@Controller('stream')
export class StreamController {
  @Sse('events')
  sendEvents(): Observable<MessageEvent> {
    return interval(3000).pipe(
      map((tick) => ({
        data: {
          timestamp: new Date().toISOString(),
          tick,
          message: 'Статус платформи онлайн-курсів оновлено',
          activeCourses: 12 + (tick % 5),
          onlineStudents: 40 + (tick % 20),
        },
      })),
    );
  }
}
