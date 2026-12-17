import { ClassSerializerInterceptor, INestApplication } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { HttpErrorFilter } from './common/http-error.filter.js';
import { TimingInterceptor } from './common/timing.interceptor.js';
import { AppValidationPipe } from './common/validation.pipe.js';

/**
 * Used by main.ts and by the e2e tests, so both run the app the same way.
 * Order for one request: middleware -> guard -> interceptor (before) -> pipe
 * -> handler -> interceptor (after); a thrown error goes to the filter.
 * The middleware is registered in AppModule because it is a Nest class.
 */
export function configureApp(app: INestApplication) {
  app.useGlobalPipes(new AppValidationPipe());
  // interceptors wrap each other: the first one listed is the outermost
  app.useGlobalInterceptors(
    new TimingInterceptor(),
    // turns returned class instances into JSON and applies @Exclude()
    new ClassSerializerInterceptor(app.get(Reflector)),
  );
  app.useGlobalFilters(new HttpErrorFilter());
  return app;
}
