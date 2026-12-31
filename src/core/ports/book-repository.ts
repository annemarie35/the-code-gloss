import { Book, BookFields } from '@/src/core/domain/book/Book'
import { BookNotFound, DuplicateIsbn } from '@/src/core/domain/book/book-errors'
import { NewBook } from '@/src/core/domain/book/NewBook'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { Result } from '@/src/core/shared/result'

export type CoverChange = { kind: 'keep' } | { kind: 'remove' } | { kind: 'replace'; cover: Thumbnail }

export type BookRevision = BookFields & { updatedAt: Date }

export interface BookRepository {
    findAll(): Promise<Book[]>
    findById(id: number): Promise<Book | null>
    save(book: NewBook, cover: Thumbnail | null): Promise<Result<Book, DuplicateIsbn>>
    update(id: number, revision: BookRevision, cover: CoverChange): Promise<Result<Book, BookNotFound | DuplicateIsbn>>
    delete(id: number): Promise<void>
    findCover(id: number): Promise<Thumbnail | null>
}
