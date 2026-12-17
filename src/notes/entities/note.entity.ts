export class Note {
  id: string;
  title: string;
  body: string;
  tags: string[];
  pinned: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Note) {
    Object.assign(this, data);
  }
}

export interface NotePage {
  items: Note[];
  total: number;
  limit: number;
  offset: number;
}
