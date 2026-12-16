import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';

/** Тіло відповіді, яке повертає ValidationPipe та вбудовані виключення Nest. */
interface NestErrorBody {
  message?: string | string[];
  error?: string;
}

/** Уніфікований формат усіх HTTP-помилок застосунку. */
@Catch(HttpException)
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = exception.getStatus();
    const body = exception.getResponse();
    const details: NestErrorBody =
      typeof body === 'string' ? { message: body } : (body as NestErrorBody);

    response.status(status).json({
      success: false,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.originalUrl,
      method: request.method,
      error: details.error ?? STATUS_CODES[status] ?? 'Error',
      message: details.message ?? exception.message,
    });
  }
}
