import {
  applyDecorators,
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiSecurity, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import type { Env } from '../config/env.js';

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Lets the request through only with the right x-api-key header. */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly expected: Buffer;
  private readonly logger = new Logger('Lifecycle');

  constructor(config: ConfigService<Env, true>) {
    this.expected = digest(config.get('API_KEY', { infer: true }));
  }

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    this.logger.debug({ step: '2 guard', requestId: req.requestId });
    const header = req.header('x-api-key');
    // compare hashes with timingSafeEqual: same length, and the time taken
    // doesn't reveal how many characters were right
    if (header === undefined || !timingSafeEqual(digest(header), this.expected)) {
      throw new UnauthorizedException('Missing or wrong x-api-key header');
    }
    return true;
  }
}

/** Put on routes that change data: runs the guard and documents it in Swagger. */
export const RequireApiKey = () =>
  applyDecorators(
    UseGuards(ApiKeyGuard),
    ApiSecurity('api-key'),
    ApiUnauthorizedResponse({ description: 'Missing or wrong x-api-key header' }),
  );
