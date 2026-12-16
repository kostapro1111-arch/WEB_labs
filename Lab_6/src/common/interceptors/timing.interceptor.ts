import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

/**
 * Вимірює час роботи маршруту, додає заголовок X-Response-Time
 * та пише запис у лог [TIMING].
 */
@Injectable()
export class TimingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('TIMING');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const startedAt = performance.now();

    const record = (): void => {
      const elapsed = `${(performance.now() - startedAt).toFixed(2)}ms`;
      if (!response.headersSent) {
        response.setHeader('X-Response-Time', elapsed);
      }
      this.logger.log(
        `Маршрут ${request.method} ${request.originalUrl} виконано за ${elapsed}`,
      );
    };

    // tap() виконує побічну дію й не змінює дані у потоці відповіді.
    // error-гілка потрібна, щоб заголовок був і у відповідях з помилками
    // (пайпи, зокрема ValidationPipe, виконуються всередині next.handle()).
    return next.handle().pipe(tap({ next: record, error: record }));
  }
}
