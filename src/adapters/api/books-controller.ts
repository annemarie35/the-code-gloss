import type { NextApiRequest, NextApiResponse } from 'next'
import * as z from 'zod/v4'
import { Book } from '@/src/core/domain/book/Book'
import { BookMetadata } from '@/src/core/domain/book/BookMetadata'
import { BookError, BookMetadataError, BookNotFound, InvalidIsbn } from '@/src/core/domain/book/book-errors'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { AddBookInput } from '@/src/core/usecases/books/add-book'
import { UpdateBookInput } from '@/src/core/usecases/books/update-book'
import { Result } from '@/src/core/shared/result'
import { toBookDto } from '@/src/adapters/presenters/book-presenter'
import { bookErrorStatus } from '@/src/adapters/api/book-error-status'
import { orInternalError } from '@/src/adapters/api/or-internal-error'
import { ENGLISH_BODY_MESSAGES, parseBody } from '@/src/adapters/api/parse-body'
import { parseId } from '@/src/adapters/api/parse-id'

type Deps = {
    lookUpBook: (isbn: string) => Promise<Result<BookMetadata, InvalidIsbn | BookMetadataError>>
    listBooks: () => Promise<Book[]>
    addBook: (input: AddBookInput) => Promise<Result<Book, BookError>>
    updateBook: (id: number, input: UpdateBookInput) => Promise<Result<Book, BookError>>
    deleteBook: (id: number) => Promise<void>
    readBookCover: (id: number) => Promise<Result<Thumbnail, BookNotFound>>
}

const LOG_PREFIX = '[code-gloss books-controller]'
const INTERNAL_ERROR = 'Internal error'
const INVALID_ID = 'Invalid book id'
const INVALID_ISBN = 'Invalid ISBN'

const addBookSchema = z.object({
    isbn: z.string().nullish(),
    title: z.string().nullish(),
    subtitle: z.string().nullish(),
    authors: z.string().nullish(),
    publisher: z.string().nullish(),
    publishedYear: z.number().nullish(),
    pageCount: z.number().nullish(),
    note: z.string().nullish(),
    tags: z.string().nullish(),
    themes: z.array(z.string()).nullish(),
    coverUrl: z.string().nullish()
}) satisfies z.ZodType<AddBookInput>

const updateBookSchema = addBookSchema.extend({
    removeCover: z.boolean().nullish()
}) satisfies z.ZodType<UpdateBookInput>

const invalidRequest = (res: NextApiResponse, error: string) => res.status(400).json({ error, code: 'invalid-request' })

const bookError = (res: NextApiResponse, error: BookError) => {
    if (error.kind === 'cover-unavailable' || error.kind === 'book-metadata-unavailable') {
        console.warn(`${LOG_PREFIX} ${error.message} (${error.reason})`)
    }
    return res.status(bookErrorStatus[error.kind]).json({ error: error.message, code: error.kind })
}

const guarded = (res: NextApiResponse, run: () => Promise<void>) =>
    orInternalError(res, LOG_PREFIX, run, INTERNAL_ERROR)

export const booksController = ({ lookUpBook, listBooks, addBook, updateBook, deleteBook, readBookCover }: Deps) => ({
    lookUp: (req: NextApiRequest, res: NextApiResponse) => {
        const isbn = req.query.isbn
        if (typeof isbn !== 'string') return invalidRequest(res, INVALID_ISBN)
        return guarded(res, async () => {
            const result = await lookUpBook(isbn)
            if (!result.ok) return bookError(res, result.error)
            return res.status(200).json({ message: `Found: ${result.value.title}`, book: result.value })
        })
    },

    list: (_req: NextApiRequest, res: NextApiResponse) =>
        guarded(res, async () => {
            const books = await listBooks()
            return res.status(200).json({ message: 'Your books', books: books.map(toBookDto) })
        }),

    add: (req: NextApiRequest, res: NextApiResponse) => {
        const input = parseBody(addBookSchema, req.body, ENGLISH_BODY_MESSAGES)
        if (!input.ok) return invalidRequest(res, input.error.message)
        return guarded(res, async () => {
            const result = await addBook(input.value)
            if (!result.ok) return bookError(res, result.error)
            return res.status(201).json({ message: 'Book added', book: toBookDto(result.value) })
        })
    },

    update: (req: NextApiRequest, res: NextApiResponse) => {
        const id = parseId(req.query.id)
        if (id === null) return invalidRequest(res, INVALID_ID)
        const input = parseBody(updateBookSchema, req.body, ENGLISH_BODY_MESSAGES)
        if (!input.ok) return invalidRequest(res, input.error.message)
        return guarded(res, async () => {
            const result = await updateBook(id, input.value)
            if (!result.ok) return bookError(res, result.error)
            return res.status(200).json({ message: 'Book updated', book: toBookDto(result.value) })
        })
    },

    delete: (req: NextApiRequest, res: NextApiResponse) => {
        const id = parseId(req.query.id)
        if (id === null) return invalidRequest(res, INVALID_ID)
        return guarded(res, async () => {
            await deleteBook(id)
            return res.status(200).json({ message: 'Book deleted' })
        })
    },

    cover: (req: NextApiRequest, res: NextApiResponse) => {
        const id = parseId(req.query.id)
        if (id === null) return invalidRequest(res, INVALID_ID)
        return guarded(res, async () => {
            const result = await readBookCover(id)
            if (!result.ok) return bookError(res, result.error)
            const bytes = Buffer.from(result.value.bytes)
            res.setHeader('Content-Type', result.value.contentType)
            res.setHeader('Content-Length', bytes.length)
            res.setHeader('X-Content-Type-Options', 'nosniff')
            res.setHeader('Content-Security-Policy', "default-src 'none'")
            res.setHeader('Cache-Control', 'private, max-age=31536000, immutable')
            return res.status(200).send(bytes)
        })
    }
})
