import { NotFoundException } from '@nestjs/common';
import { ListNotesQuery } from './dto/list-notes.query.js';
import { NotesRepository } from './notes.repository.js';
import { NotesService } from './notes.service.js';

const query = (q: Partial<ListNotesQuery> = {}): ListNotesQuery => ({ limit: 20, offset: 0, ...q });

describe('NotesService', () => {
  let service: NotesService;

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-15T09:00:00Z') });
    service = new NotesService(new NotesRepository());
    service.create({ title: 'Shopping', body: 'eggs, rice', tags: ['home'] });
    vi.advanceTimersByTime(1000);
    service.create({ title: 'Standup', body: 'demo the notes API', tags: ['work'], pinned: true });
    vi.advanceTimersByTime(1000);
    service.create({ title: 'Read', body: 'Nest docs: request lifecycle', tags: ['work', 'study'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lists pinned first, then newest', () => {
    expect(service.list(query()).items.map((n) => n.title)).toEqual(['Standup', 'Read', 'Shopping']);
  });

  it('filters by tag, pinned and text', () => {
    expect(service.list(query({ tag: 'work' })).total).toBe(2);
    expect(service.list(query({ pinned: false })).items.map((n) => n.title)).toEqual(['Read', 'Shopping']);
    expect(service.list(query({ q: 'NEST' })).items.map((n) => n.title)).toEqual(['Read']);
  });

  it('paginates and reports the total', () => {
    const page = service.list(query({ limit: 2, offset: 2 }));
    expect(page).toMatchObject({ total: 3, limit: 2, offset: 2 });
    expect(page.items.map((n) => n.title)).toEqual(['Shopping']);
  });

  it('update changes updatedAt but not createdAt', () => {
    const shopping = service.list(query({ tag: 'home' })).items[0]!;
    vi.advanceTimersByTime(60_000);
    const updated = service.update(shopping.id, { body: 'eggs, rice, tea' });
    expect(updated.body).toBe('eggs, rice, tea');
    expect(updated.createdAt.toISOString()).toBe('2026-12-15T09:00:00.000Z');
    expect(updated.updatedAt.toISOString()).toBe('2026-12-15T09:01:02.000Z');
  });

  it('throws NotFoundException for unknown ids', () => {
    expect(() => service.get('00000000-0000-4000-8000-000000000000')).toThrow(NotFoundException);
    expect(() => service.remove('00000000-0000-4000-8000-000000000000')).toThrow(NotFoundException);
  });
});
