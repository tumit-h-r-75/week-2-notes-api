import { Module } from '@nestjs/common';
import { ProductsModule } from './products/products.module.js';
import { NotesModule } from './notes/notes.module.js';

@Module({
  imports: [ProductsModule, NotesModule],
})
export class AppModule {}
