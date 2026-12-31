'use client'
import { useState } from 'react'
import BookForm, { ADD_BOOK_ID } from '@/src/components/book-form'
import BookLookupForm from '@/src/components/book-lookup-form'
import type { BookDto } from '@/src/adapters/presenters/book-presenter'
import type { NewBookRequest } from '@/src/client/api/books-api'
import type { BookMetadata } from '@/src/core/domain/book/BookMetadata'

export const prefillOf = (book: BookMetadata): Partial<NewBookRequest> => ({
    isbn: book.isbn,
    title: book.title,
    subtitle: book.subtitle,
    authors: book.authors,
    publisher: book.publisher,
    publishedYear: book.publishedYear,
    pageCount: book.pageCount,
    coverUrl: book.coverUrl
})

export default function BookAddSection({ onSaved }: { onSaved?: (book: BookDto) => void }) {
    const [prefill, setPrefill] = useState<Partial<NewBookRequest> | null>(null)
    const [formKey, setFormKey] = useState(0)
    const [message, setMessage] = useState('')

    const found = (book: BookMetadata) => {
        setMessage('')
        setPrefill(prefillOf(book))
        setFormKey((key) => key + 1)
    }

    const saved = (book: BookDto) => {
        setMessage(`Book “${book.title}” added`)
        setPrefill(null)
        setFormKey((key) => key + 1)
        onSaved?.(book)
    }

    return (
        <section className="mt-8" aria-labelledby={`${ADD_BOOK_ID}-section-heading`}>
            <h2 id={`${ADD_BOOK_ID}-section-heading`} className="py-4 text-xl">
                Add a book
            </h2>
            <BookLookupForm onFound={found} />
            <BookForm key={formKey} prefill={prefill} onSaved={saved} />
            <p role="status" className="mt-4">
                {message}
            </p>
        </section>
    )
}
