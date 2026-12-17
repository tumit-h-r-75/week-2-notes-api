import { ArgumentMetadata, Logger, ValidationPipe } from '@nestjs/common';

/**
 * The normal ValidationPipe plus one debug line, so the lifecycle log shows
 * that pipes run once per argument (@Body, @Param, @Query) before the handler.
 */
export class AppValidationPipe extends ValidationPipe {
  private readonly logger = new Logger('Lifecycle');

  constructor() {
    super({
      whitelist: true, // strip fields that have no decorator in the DTO...
      forbidNonWhitelisted: true, // ...or rather, reject the request when there are any
      transform: true, // give the handler a real DTO instance, and "5" -> 5 where @Type says so
    });
  }

  override async transform(value: unknown, metadata: ArgumentMetadata): Promise<unknown> {
    this.logger.debug({ step: `4 pipe (${metadata.type}${metadata.data ? ` ${metadata.data}` : ''})` });
    return super.transform(value, metadata);
  }
}
