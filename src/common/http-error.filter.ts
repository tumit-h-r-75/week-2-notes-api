import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';

export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
  requestId: string | null;
}

/**
 * Catches everything, so every error has the same shape. Unknown errors become
 * a 500 with a generic message: the stack goes to the log, never to the client.
 */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpErrorFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    let statusCode = 500;
    let message: string | string[] = 'Something went wrong on our side';
    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      message =
        typeof body === 'string'
          ? body
          : ((body as { message?: string | string[] }).message ?? exception.message);
    } else {
      this.logger.error(
        { msg: 'unhandled error', requestId: req.requestId ?? null, path: req.originalUrl },
        exception instanceof Error ? exception.stack : String(exception),
      );
    }
    this.logger.debug({ step: '7 filter', requestId: req.requestId ?? null, statusCode });

    const body: ErrorBody = {
      statusCode,
      error: STATUS_CODES[statusCode] ?? 'Error',
      message,
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
      requestId: req.requestId ?? null,
    };
    res.status(statusCode).json(body);
  }
}
