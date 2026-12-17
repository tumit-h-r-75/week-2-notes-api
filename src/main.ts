import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';

async function bootstrap() {
  const app = configureApp(await NestFactory.create(AppModule));
  // 3000 is taken on my machine, so the default is 3200
  await app.listen(process.env.PORT ?? 3200);
}
await bootstrap();
