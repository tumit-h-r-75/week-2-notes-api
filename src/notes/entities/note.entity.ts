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

/** A class rather than an interface so the Swagger plugin can describe it. */
export class NotePage {
  items: Note[];
  /** how many notes match the filters, across all pages */
  total: number;
  limit: number;
  offset: number;
}
