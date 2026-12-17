import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RequireApiKey } from '../common/api-key.guard.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { ListProductsQuery } from './dto/list-products.query.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { Product } from './entities/product.entity.js';
import { ProductsService } from './products.service.js';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  // Nest creates ProductsService once and passes it in here (dependency injection).
  // A test can pass a fake instead, which `new ProductsService()` would not allow.
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(@Query() query: ListProductsQuery): Product[] {
    return this.productsService.findAll(query.maxPrice);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Product {
    return this.productsService.findOne(id);
  }

  @Post()
  @RequireApiKey()
  create(@Body() dto: CreateProductDto): Product {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  @RequireApiKey()
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProductDto): Product {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  @RequireApiKey()
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.productsService.remove(id);
  }
}
