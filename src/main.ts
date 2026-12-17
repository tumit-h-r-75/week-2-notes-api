import { ConsoleLogger, Logger, type LogLevel } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import type { Env } from './config/env.js';

const LEVELS: Record<Env['LOG_LEVEL'], LogLevel[]> = {
  debug: ['fatal', 'error', 'warn', 'log', 'debug'],
  log: ['fatal', 'error', 'warn', 'log'],
  warn: ['fatal', 'error', 'warn'],
  error: ['fatal', 'error'],
};

async function bootstrap() {
  // hold the startup logs until the logger below is set up from the config
  const app = configureApp(await NestFactory.create(AppModule, { bufferLogs: true }));
  const config = app.get(ConfigService<Env, true>);
  app.useLogger(
    new ConsoleLogger({
      json: config.get('LOG_FORMAT', { infer: true }) === 'json',
      logLevels: LEVELS[config.get('LOG_LEVEL', { infer: true })],
    }),
  );
  app.enableShutdownHooks();

  const docs = new DocumentBuilder()
    .setTitle('Notes API')
    .setDescription(
      'Week 2 build: notes CRUD with validation, plus the products practice module. ' +
        'Routes that change data need the x-api-key header (see .env.example). ' +
        'Every error has the shape { statusCode, error, message, path, timestamp, requestId }.',
    )
    .setVersion('1.0')
    .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header' }, 'api-key')
    .build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, docs));

  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  new Logger('Bootstrap').log(`Notes API on http://localhost:${port} (docs: /docs, health: /health)`);
}
await bootstrap();
