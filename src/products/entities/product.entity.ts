import { Exclude } from 'class-transformer';

export class Product {
  id: number;
  name: string;
  price: number;
  stock: number;

  /**
   * What we pay the supplier. Needed inside the app, but customers must not
   * see it. ClassSerializerInterceptor drops @Exclude() fields from responses.
   */
  @Exclude()
  supplierCost: number | null;

  createdAt: Date;

  constructor(data: Product) {
    Object.assign(this, data);
  }
}
