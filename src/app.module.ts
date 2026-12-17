import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RequestIdMiddleware } from './common/request-id.middleware.js';
import { validateEnv } from './config/env.js';
import { HealthModule } from './health/health.module.js';
import { NotesModule } from './notes/notes.module.js';
import { ProductsModule } from './products/products.module.js';

@Module({
  imports: [
    // reads .env (values already set in the real environment win) and checks them
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    ProductsModule,
    NotesModule,
    HealthModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('{*splat}');
  }
}
