import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

/** Runs around the handler: before it, and after it returns. Adds X-Response-Time. */
@Injectable()
export class TimingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Lifecycle');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const start = performance.now();
    this.logger.debug({ step: '3 interceptor (before)', requestId: req.requestId });

    return next.handle().pipe(
      tap(() => {
        const ms = (performance.now() - start).toFixed(1);
        res.setHeader('x-response-time', `${ms}ms`);
        this.logger.debug({ step: '6 interceptor (after)', requestId: req.requestId, handlerMs: Number(ms) });
      }),
    );
  }
}
