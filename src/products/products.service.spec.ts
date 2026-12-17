import { NotFoundException } from '@nestjs/common';
import { ProductsService } from './products.service.js';

describe('ProductsService', () => {
  let service: ProductsService;

  beforeEach(() => {
    // the service has no dependencies, so a plain `new` is fine in a unit test
    service = new ProductsService();
  });

  it('starts with three products and filters by max price', () => {
    expect(service.findAll()).toHaveLength(3);
    expect(service.findAll(100).map((p) => p.name)).toEqual(['Pen']);
  });

  it('creates a product with the next id and stock 0 by default', () => {
    const p = service.create({ name: 'Ruler', price: 35 });
    expect(p).toMatchObject({ id: 4, name: 'Ruler', price: 35, stock: 0, supplierCost: null });
  });

  it('updates only the fields that were sent', () => {
    const p = service.update(2, { price: 25 });
    expect(p).toMatchObject({ id: 2, name: 'Pen', price: 25, stock: 200 });
  });

  it('throws NotFoundException for a missing id', () => {
    expect(() => service.findOne(99)).toThrow(NotFoundException);
    service.remove(1);
    expect(() => service.findOne(1)).toThrow('Product 1 not found');
  });
});
