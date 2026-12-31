import { Book } from '@/src/core/domain/book/Book'
import { BookRepository } from '@/src/core/ports/book-repository'

type Deps = { bookRepository: BookRepository }

export const listBooks =
    ({ bookRepository }: Deps) =>
    async (): Promise<Book[]> =>
        bookRepository.findAll()
