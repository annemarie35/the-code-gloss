import { Book } from '@/src/core/domain/book/Book'
import { CoverError, DuplicateIsbn, InvalidBook, InvalidIsbn } from '@/src/core/domain/book/book-errors'
import { checkCoverUrl } from '@/src/core/domain/book/cover'
import { BookInput, createBook } from '@/src/core/domain/book/NewBook'
import { BookRepository } from '@/src/core/ports/book-repository'
import { Clock } from '@/src/core/ports/clock'
import { ThumbnailFetcher } from '@/src/core/ports/thumbnail-fetcher'
import { Result } from '@/src/core/shared/result'
import { copyCover } from './copy-cover'

export type AddBookInput = BookInput & { coverUrl?: string | null }

type Deps = { bookRepository: BookRepository; thumbnailFetcher: ThumbnailFetcher; clock: Clock }

export const addBook =
    ({ bookRepository, thumbnailFetcher, clock }: Deps) =>
    async (input: AddBookInput): Promise<Result<Book, InvalidBook | InvalidIsbn | CoverError | DuplicateIsbn>> => {
        const created = createBook(input, clock.now())
        if (!created.ok) return created
        const coverUrl = checkCoverUrl(input.coverUrl)
        if (!coverUrl.ok) return coverUrl
        const cover = await copyCover(thumbnailFetcher, coverUrl.value)
        if (!cover.ok) return cover

        return bookRepository.save(created.value, cover.value)
    }
