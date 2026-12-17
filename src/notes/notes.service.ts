import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CreateNoteDto } from './dto/create-note.dto.js';
import { ListNotesQuery } from './dto/list-notes.query.js';
import { UpdateNoteDto } from './dto/update-note.dto.js';
import { Note, NotePage } from './entities/note.entity.js';
import { NotesRepository } from './notes.repository.js';

@Injectable()
export class NotesService {
  constructor(private readonly repo: NotesRepository) {}

  list({ tag, q, pinned, limit, offset }: ListNotesQuery): NotePage {
    const text = q?.toLowerCase();
    const matching = this.repo
      .findAll()
      .filter((n) => tag === undefined || n.tags.includes(tag))
      .filter((n) => pinned === undefined || n.pinned === pinned)
      .filter(
        (n) =>
          text === undefined ||
          n.title.toLowerCase().includes(text) ||
          n.body.toLowerCase().includes(text),
      )
      // pinned first, then the most recently changed
      .sort(
        (a, b) =>
          Number(b.pinned) - Number(a.pinned) || b.updatedAt.getTime() - a.updatedAt.getTime(),
      );

    return {
      items: matching.slice(offset, offset + limit),
      total: matching.length,
      limit,
      offset,
    };
  }

  get(id: string): Note {
    const note = this.repo.findById(id);
    if (!note) throw new NotFoundException(`Note ${id} not found`);
    return note;
  }

  create(dto: CreateNoteDto): Note {
    const now = new Date();
    return this.repo.save(
      new Note({
        id: randomUUID(),
        title: dto.title,
        body: dto.body ?? '',
        tags: dto.tags ?? [],
        pinned: dto.pinned ?? false,
        createdAt: now,
        updatedAt: now,
      }),
    );
  }

  update(id: string, dto: UpdateNoteDto): Note {
    const note = this.get(id);
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    return this.repo.save(Object.assign(note, changes, { updatedAt: new Date() }));
  }

  remove(id: string): void {
    if (!this.repo.delete(id)) throw new NotFoundException(`Note ${id} not found`);
  }
}
