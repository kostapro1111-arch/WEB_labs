import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/**
 * Наскрізне логування HTTP-трафіку:
 * [HTTP] <METHOD> <URL> <STATUS> +<LATENCY>ms [<IP>]
 */
@Injectable()
export class HttpLoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    const { method, originalUrl, ip } = req;
    const startedAt = performance.now();

    // 'finish' спрацьовує, коли відповідь повністю передано клієнту
    res.on('finish', () => {
      const latency = (performance.now() - startedAt).toFixed(1);
      this.logger.log(
        `${method} ${originalUrl} ${res.statusCode} +${latency}ms [${ip}]`,
      );
    });

    next(); // обов'язково передаємо керування далі
  }
}
