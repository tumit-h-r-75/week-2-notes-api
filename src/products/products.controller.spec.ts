import { Test, TestingModule } from '@nestjs/testing';
import { ApiKeyGuard } from '../common/api-key.guard.js';
import { Product } from './entities/product.entity.js';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';

// Why inject the service instead of `new ProductsService()` inside the controller:
// here the controller gets a fake service, so the test checks only the controller.
describe('ProductsController', () => {
  let controller: ProductsController;
  const fakeService = {
    findAll: vi.fn(),
    findOne: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [{ provide: ProductsService, useValue: fakeService }],
    })
      // guards don't run when a handler is called directly, but Nest still has to build
      // them; this one needs ConfigService, so swap it for a dummy
      .overrideGuard(ApiKeyGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(ProductsController);
    vi.clearAllMocks();
  });

  it('passes maxPrice from the query to the service', () => {
    fakeService.findAll.mockReturnValue([]);
    controller.findAll({ maxPrice: 50 });
    expect(fakeService.findAll).toHaveBeenCalledWith(50);
  });

  it('returns what the service returns', () => {
    const lamp = new Product({
      id: 3,
      name: 'Desk lamp',
      price: 1450,
      stock: 5,
      supplierCost: 900,
      createdAt: new Date(),
    });
    fakeService.findOne.mockReturnValue(lamp);
    expect(controller.findOne(3)).toBe(lamp);
    expect(fakeService.findOne).toHaveBeenCalledWith(3);
  });
});
