import { Book } from '@/src/core/domain/book/Book'
import {
    BookNotFound,
    bookNotFound,
    CoverError,
    DuplicateIsbn,
    InvalidBook,
    InvalidIsbn
} from '@/src/core/domain/book/book-errors'
import { checkCoverUrl } from '@/src/core/domain/book/cover'
import { checkBookFields } from '@/src/core/domain/book/NewBook'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { BookRepository, CoverChange } from '@/src/core/ports/book-repository'
import { Clock } from '@/src/core/ports/clock'
import { ThumbnailFetcher } from '@/src/core/ports/thumbnail-fetcher'
import { err, Result } from '@/src/core/shared/result'
import { AddBookInput } from './add-book'
import { copyCover } from './copy-cover'

export type UpdateBookInput = AddBookInput & { removeCover?: boolean | null }

type Deps = { bookRepository: BookRepository; thumbnailFetcher: ThumbnailFetcher; clock: Clock }

const coverChange = (copied: Thumbnail | null, removeCover: boolean): CoverChange => {
    if (copied) return { kind: 'replace', cover: copied }
    return removeCover ? { kind: 'remove' } : { kind: 'keep' }
}

export const updateBook =
    ({ bookRepository, thumbnailFetcher, clock }: Deps) =>
    async (
        id: number,
        input: UpdateBookInput
    ): Promise<Result<Book, InvalidBook | InvalidIsbn | CoverError | BookNotFound | DuplicateIsbn>> => {
        const fields = checkBookFields(input)
        if (!fields.ok) return fields
        const coverUrl = checkCoverUrl(input.coverUrl)
        if (!coverUrl.ok) return coverUrl
        if ((await bookRepository.findById(id)) === null) return err(bookNotFound(id))
        const cover = await copyCover(thumbnailFetcher, coverUrl.value)
        if (!cover.ok) return cover

        return bookRepository.update(
            id,
            { ...fields.value, updatedAt: clock.now() },
            coverChange(cover.value, input.removeCover === true)
        )
    }
