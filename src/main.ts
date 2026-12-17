import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // 3000 is taken on my machine, so the default is 3200
  await app.listen(process.env.PORT ?? 3200);
}
await bootstrap();
