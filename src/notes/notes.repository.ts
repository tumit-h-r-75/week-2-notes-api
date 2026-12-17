import { Injectable } from '@nestjs/common';
import { Note } from './entities/note.entity.js';

/**
 * Where notes are stored. Only this class knows it is a Map; in week 3 it can
 * become a database without the service or controller changing.
 */
@Injectable()
export class NotesRepository {
  private readonly notes = new Map<string, Note>();

  findAll(): Note[] {
    return [...this.notes.values()];
  }

  findById(id: string): Note | undefined {
    return this.notes.get(id);
  }

  save(note: Note): Note {
    this.notes.set(note.id, note);
    return note;
  }

  delete(id: string): boolean {
    return this.notes.delete(id);
  }
}
