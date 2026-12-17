import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { Product } from './entities/product.entity.js';

/** All the product rules live here; the controller only deals with HTTP. */
@Injectable()
export class ProductsService {
  // in memory for now: the data is gone when the app restarts
  private readonly products = new Map<number, Product>();
  private nextId = 1;

  constructor() {
    this.create({ name: 'Notebook', price: 120, stock: 40, supplierCost: 70 });
    this.create({ name: 'Pen', price: 20, stock: 200, supplierCost: 8 });
    this.create({ name: 'Desk lamp', price: 1450, stock: 5, supplierCost: 900 });
  }

  findAll(maxPrice?: number): Product[] {
    const all = [...this.products.values()];
    return maxPrice === undefined ? all : all.filter((p) => p.price <= maxPrice);
  }

  findOne(id: number): Product {
    const product = this.products.get(id);
    if (!product) throw new NotFoundException(`Product ${id} not found`);
    return product;
  }

  create(dto: CreateProductDto): Product {
    const product = new Product({
      id: this.nextId++,
      name: dto.name,
      price: dto.price,
      stock: dto.stock ?? 0,
      supplierCost: dto.supplierCost ?? null,
      createdAt: new Date(),
    });
    this.products.set(product.id, product);
    return product;
  }

  update(id: number, dto: UpdateProductDto): Product {
    const current = this.findOne(id);
    // only copy fields that were sent, so a missing field doesn't become undefined
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    return Object.assign(current, changes);
  }

  remove(id: number): void {
    this.findOne(id); // 404 if it doesn't exist
    this.products.delete(id);
  }
}
