import { BookNotFound, bookNotFound } from '@/src/core/domain/book/book-errors'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { BookRepository } from '@/src/core/ports/book-repository'
import { err, ok, Result } from '@/src/core/shared/result'

type Deps = { bookRepository: BookRepository }

export const readBookCover =
    ({ bookRepository }: Deps) =>
    async (id: number): Promise<Result<Thumbnail, BookNotFound>> => {
        const cover = await bookRepository.findCover(id)
        return cover === null ? err(bookNotFound(id)) : ok(cover)
    }
