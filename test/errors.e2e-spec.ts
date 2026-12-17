import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

const KEY = { 'x-api-key': 'test-key-0123456789abcdef' };

describe('Error shape and request id (e2e)', () => {
  let app: INestApplication<App>;
  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configureApp(moduleRef.createNestApplication({ logger: false }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('an unknown route gets the same error shape', async () => {
    const res = await api().get('/nope').expect(404);
    expect(res.body).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'Cannot GET /nope',
      path: '/nope',
      timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      requestId: res.headers['x-request-id'],
    });
  });

  it('validation errors keep the list of messages', async () => {
    const res = await api().post('/notes').set(KEY).send({ title: '' }).expect(400);
    expect(res.body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      message: ['title should not be empty'],
      path: '/notes',
    });
  });

  it('401 from the guard has the same shape', async () => {
    const res = await api().delete('/products/1').expect(401);
    expect(res.body).toMatchObject({ statusCode: 401, error: 'Unauthorized', path: '/products/1' });
  });

  it('reuses a safe incoming x-request-id and ignores an unsafe one', async () => {
    const mine = await api().get('/health').set('x-request-id', 'abc-123').expect(200);
    expect(mine.headers['x-request-id']).toBe('abc-123');

    const unsafe = await api().get('/health').set('x-request-id', 'a b <script>').expect(200);
    expect(unsafe.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('adds x-response-time from the interceptor', async () => {
    const res = await api().get('/notes').expect(200);
    expect(res.headers['x-response-time']).toMatch(/^\d+\.\dms$/);
  });
});
