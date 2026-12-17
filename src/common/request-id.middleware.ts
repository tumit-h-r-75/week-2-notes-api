import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** set by RequestIdMiddleware for every request */
      requestId: string;
    }
  }
}

// accept an id from a proxy or the client, but only a short, plain one
const SAFE_ID = /^[\w-]{1,64}$/;

/**
 * First step of every request: give it an id (also sent back as x-request-id)
 * and write one structured log line when the response is finished.
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const incoming = req.header('x-request-id');
    req.requestId = incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
    res.setHeader('x-request-id', req.requestId);
    this.logger.debug({ step: '1 middleware', requestId: req.requestId });

    const start = process.hrtime.bigint();
    res.on('finish', () => {
      const entry = {
        msg: 'request finished',
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Math.round(Number(process.hrtime.bigint() - start) / 1e4) / 100,
      };
      // 5xx is our fault: error. 4xx is the client's: warn. The rest: normal log.
      if (res.statusCode >= 500) this.logger.error(entry);
      else if (res.statusCode >= 400) this.logger.warn(entry);
      else this.logger.log(entry);
    });
    next();
  }
}
