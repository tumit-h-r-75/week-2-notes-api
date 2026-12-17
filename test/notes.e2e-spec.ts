import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

const KEY = { 'x-api-key': 'test-key-0123456789abcdef' };

describe('Notes (e2e)', () => {
  let app: INestApplication<App>;
  const api = () => request(app.getHttpServer());

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configureApp(moduleRef.createNestApplication({ logger: false }));
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('create, read, update, delete', async () => {
    const created = await api()
      .post('/notes').set(KEY)
      .send({ title: ' Week 2 ', tags: ['NestJS', 'nestjs ', 'git'] })
      .expect(201);
    expect(created.body).toMatchObject({
      title: 'Week 2',
      body: '',
      tags: ['nestjs', 'git'],
      pinned: false,
    });
    const { id } = created.body as { id: string };

    await api().get(`/notes/${id}`).expect(200);

    const updated = await api().patch(`/notes/${id}`).set(KEY).send({ pinned: true }).expect(200);
    expect(updated.body).toMatchObject({ title: 'Week 2', pinned: true });

    await api().delete(`/notes/${id}`).set(KEY).expect(204);
    await api().get(`/notes/${id}`).expect(404);
  });

  it('filters with query parameters converted to the right types', async () => {
    await api().post('/notes').set(KEY).send({ title: 'a', pinned: true, tags: ['work'] }).expect(201);
    await api().post('/notes').set(KEY).send({ title: 'b', tags: ['work'] }).expect(201);
    await api().post('/notes').set(KEY).send({ title: 'c' }).expect(201);

    const res = await api().get('/notes?tag=WORK&pinned=false&limit=5').expect(200);
    expect(res.body).toMatchObject({ total: 1, limit: 5, offset: 0 });
    expect(res.body.items[0].title).toBe('b');
  });

  it('needs the API key to change data, but not to read', async () => {
    await api().get('/notes').expect(200);
    const res = await api().post('/notes').send({ title: 'no key' }).expect(401);
    expect(res.body.message).toBe('Missing or wrong x-api-key header');
    await api().post('/notes').set('x-api-key', 'wrong-key-0123456789').send({ title: 'x' }).expect(401);
  });

  it('rejects bad input', async () => {
    await api().get('/notes/not-a-uuid').expect(400);
    await api().get('/notes?pinned=yes').expect(400);
    await api().get('/notes?limit=500').expect(400);
    const res = await api().post('/notes').set(KEY).send({ title: 'x', tags: 'work' }).expect(400);
    expect(res.body.message).toContain('tags must be an array');
  });
});
