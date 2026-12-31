import * as z from 'zod/v4'
import { BookMetadata } from '@/src/core/domain/book/BookMetadata'
import { bookMetadataNotFound, bookMetadataUnavailable } from '@/src/core/domain/book/book-errors'
import { BookMetadataProvider } from '@/src/core/ports/book-metadata-provider'
import { err, ok } from '@/src/core/shared/result'
import { guardedDownload, GuardedDownloadOptions } from '@/src/infrastructure/http/guarded-download'

export const OPEN_LIBRARY_USER_AGENT = 'the-code-gloss (+https://github.com/annemarie35/the-code-gloss)'

const named = z.object({ name: z.string() })

const bookSchema = z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    authors: z.array(named).optional(),
    publishers: z.array(named).optional(),
    publish_date: z.string().optional(),
    number_of_pages: z.number().optional(),
    cover: z.object({ medium: z.string().optional() }).optional()
})

const answerSchema = z.record(z.string(), bookSchema)

type OpenLibraryBook = z.infer<typeof bookSchema>

type Options = { baseUrl?: string } & Partial<Pick<GuardedDownloadOptions, 'lookup' | 'isAllowedAddress' | 'timeoutMs'>>

const textOrNull = (value: string | undefined): string | null => value?.trim() || null

const yearOf = (publishDate: string | undefined): number | null => {
    const year = publishDate?.match(/\b\d{4}\b/)
    return year ? Number(year[0]) : null
}

const toMetadata = (isbn: string, book: OpenLibraryBook): BookMetadata => ({
    isbn,
    title: book.title.trim(),
    subtitle: textOrNull(book.subtitle),
    authors: textOrNull(book.authors?.map((author) => author.name.trim()).join(', ')),
    publisher: textOrNull(book.publishers?.[0]?.name),
    publishedYear: yearOf(book.publish_date),
    pageCount: book.number_of_pages ?? null,
    coverUrl: textOrNull(book.cover?.medium)
})

const parseJson = (body: Buffer): unknown => {
    try {
        return JSON.parse(body.toString('utf8'))
    } catch {
        return undefined
    }
}

export const openLibraryBookMetadataProvider = ({
    baseUrl = 'https://openlibrary.org',
    ...options
}: Options = {}): BookMetadataProvider => {
    const download = guardedDownload({
        ...options,
        maxBytes: 1024 * 1024,
        accept: 'application/json',
        userAgent: OPEN_LIBRARY_USER_AGENT
    })

    return {
        async findByIsbn(isbn13) {
            const url = new URL('/api/books', baseUrl)
            url.search = new URLSearchParams({ bibkeys: `ISBN:${isbn13}`, format: 'json', jscmd: 'data' }).toString()
            const downloaded = await download(url.href)
            if (!downloaded.ok) return err(bookMetadataUnavailable(isbn13, downloaded.error.reason))
            const json = parseJson(downloaded.value)
            if (json === undefined) return err(bookMetadataUnavailable(isbn13, 'Open Library answered invalid JSON'))
            const answer = answerSchema.safeParse(json)
            if (!answer.success) {
                return err(bookMetadataUnavailable(isbn13, 'Open Library answered an unexpected shape'))
            }
            const book = answer.data[`ISBN:${isbn13}`]
            return book ? ok(toMetadata(isbn13, book)) : err(bookMetadataNotFound(isbn13))
        }
    }
}
