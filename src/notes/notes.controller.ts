import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RequireApiKey } from '../common/api-key.guard.js';
import { CreateNoteDto } from './dto/create-note.dto.js';
import { ListNotesQuery } from './dto/list-notes.query.js';
import { UpdateNoteDto } from './dto/update-note.dto.js';
import { Note, NotePage } from './entities/note.entity.js';
import { NotesService } from './notes.service.js';

@ApiTags('notes')
@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  list(@Query() query: ListNotesQuery): NotePage {
    return this.notesService.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Note {
    return this.notesService.get(id);
  }

  @Post()
  @RequireApiKey()
  create(@Body() dto: CreateNoteDto): Note {
    return this.notesService.create(dto);
  }

  @Patch(':id')
  @RequireApiKey()
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateNoteDto): Note {
    return this.notesService.update(id, dto);
  }

  @Delete(':id')
  @RequireApiKey()
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string): void {
    this.notesService.remove(id);
  }
}
