import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

const KEY = { 'x-api-key': 'test-key-0123456789abcdef' };

describe('Products (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configureApp(moduleRef.createNestApplication({ logger: false }));
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('creates a product and never returns supplierCost', async () => {
    const created = await request(app.getHttpServer())
      .post('/products').set(KEY)
      .send({ name: '  Marker ', price: 45, stock: 10, supplierCost: 20 })
      .expect(201);
    expect(created.body).toMatchObject({ id: 4, name: 'Marker', price: 45, stock: 10 });
    expect(created.body).not.toHaveProperty('supplierCost');

    const list = await request(app.getHttpServer()).get('/products?maxPrice=50').expect(200);
    expect(list.body.map((p: { name: string }) => p.name)).toEqual(['Pen', 'Marker']);
    expect(list.body[0]).not.toHaveProperty('supplierCost');
  });

  // the six bad requests from the Day 4 practice
  it.each([
    ['missing fields', {}, ['name should not be empty', 'price must be a positive number']],
    ['blank name', { name: '   ', price: 10 }, ['name should not be empty']],
    ['negative price', { name: 'Pen', price: -5 }, ['price must be a positive number']],
    [
      'price as a string',
      { name: 'Pen', price: '12' },
      ['price must be a number conforming to the specified constraints'],
    ],
    ['unknown field', { name: 'Pen', price: 12, discount: 50 }, ['property discount should not exist']],
    ['stock not whole', { name: 'Pen', price: 12, stock: 1.5 }, ['stock must be an integer number']],
  ])('rejects %s with 400', async (_label, body, messages) => {
    const res = await request(app.getHttpServer()).post('/products').set(KEY).send(body).expect(400);
    expect(res.body.error).toBe('Bad Request');
    for (const m of messages) expect(res.body.message).toContain(m);
  });

  it('rejects a non-numeric id and 404s a missing one', async () => {
    const bad = await request(app.getHttpServer()).get('/products/abc').expect(400);
    expect(bad.body.message).toBe('Validation failed (numeric string is expected)');
    await request(app.getHttpServer()).get('/products/999').expect(404);
  });

  it('updates and deletes', async () => {
    await request(app.getHttpServer()).patch('/products/2').set(KEY).send({ price: 25 }).expect(200);
    await request(app.getHttpServer()).delete('/products/2').set(KEY).expect(204);
    await request(app.getHttpServer()).get('/products/2').expect(404);
  });
});
