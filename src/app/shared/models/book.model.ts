import {User} from './user.model';

export type ReadingStatus = 'TO_READ' | 'READING' | 'COMPLETED' | 'WISHLIST';
export type BookFormat = 'PHYSICAL' | 'EBOOK';

export interface CreateBookRequest {
  title: string;
  author: string;
  isbn: string;
  readingStatus: ReadingStatus;
  format: BookFormat;
  available: boolean;
}

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string;
  readingStatus: ReadingStatus;
  format: BookFormat;
  available: boolean;
  user?: User; // Relación relacional mapeada si tu backend la incluye
}