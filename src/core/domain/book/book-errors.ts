export type InvalidBook = { readonly kind: 'invalid-book'; readonly message: string }
export type InvalidIsbn = { readonly kind: 'invalid-isbn'; readonly message: string }
export type BookNotFound = { readonly kind: 'book-not-found'; readonly message: string; readonly id: number }
export type DuplicateIsbn = { readonly kind: 'duplicate-isbn'; readonly message: string; readonly isbn: string }
export type BookMetadataNotFound = {
    readonly kind: 'book-metadata-not-found'
    readonly message: string
    readonly isbn: string
}
export type BookMetadataUnavailable = {
    readonly kind: 'book-metadata-unavailable'
    readonly message: string
    readonly isbn: string
    readonly reason: string
}
export type InvalidCover = { readonly kind: 'invalid-cover'; readonly message: string }
export type CoverUnavailable = {
    readonly kind: 'cover-unavailable'
    readonly message: string
    readonly url: string
    readonly reason: string
}
export type CoverError = InvalidCover | CoverUnavailable
export type BookMetadataError = BookMetadataNotFound | BookMetadataUnavailable
export type BookError = InvalidBook | InvalidIsbn | BookNotFound | DuplicateIsbn | BookMetadataError | CoverError

export const invalidBook = (message: string): InvalidBook => ({ kind: 'invalid-book', message })

export const invalidIsbn = (message: string): InvalidIsbn => ({ kind: 'invalid-isbn', message })

export const bookNotFound = (id: number): BookNotFound => ({
    kind: 'book-not-found',
    message: `Book not found: ${id}`,
    id
})

export const duplicateIsbn = (isbn: string): DuplicateIsbn => ({
    kind: 'duplicate-isbn',
    message: `A book with the ISBN ${isbn} already exists`,
    isbn
})

export const bookMetadataNotFound = (isbn: string): BookMetadataNotFound => ({
    kind: 'book-metadata-not-found',
    message: `Open Library does not know the ISBN ${isbn}: fill in the book yourself`,
    isbn
})

export const bookMetadataUnavailable = (isbn: string, reason: string): BookMetadataUnavailable => ({
    kind: 'book-metadata-unavailable',
    message: 'Open Library does not answer: fill in the book yourself',
    isbn,
    reason
})

export const invalidCover = (message: string): InvalidCover => ({ kind: 'invalid-cover', message })

export const coverUnavailable = (url: string, reason: string): CoverUnavailable => ({
    kind: 'cover-unavailable',
    message: `Cover unavailable: ${url}`,
    url,
    reason
})
