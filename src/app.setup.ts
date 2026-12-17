import { ClassSerializerInterceptor, INestApplication, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

/** Used by main.ts and by the e2e tests, so both run the app the same way. */
export function configureApp(app: INestApplication) {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip fields that have no decorator in the DTO...
      forbidNonWhitelisted: true, // ...or rather, reject the request when there are any
      transform: true, // give the handler a real DTO instance, and "5" -> 5 where @Type says so
    }),
  );
  // turns returned class instances into JSON and applies @Exclude()
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  return app;
}
