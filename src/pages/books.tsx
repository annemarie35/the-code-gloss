import { useEffect, useRef, useState } from 'react'
import PageLayout from '@/src/pages/pageLayout'
import BookAddSection from '@/src/components/book-add-section'
import BookList from '@/src/components/book-list'
import { deleteBook, listBooks } from '@/src/client/api/books-api'
import type { BookDto } from '@/src/adapters/presenters/book-presenter'

export default function BooksPage() {
    const [books, setBooks] = useState<BookDto[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const lastRead = useRef(0)
    const deletedIds = useRef(new Set<number>())

    const fetchBooks = async () => {
        const read = ++lastRead.current
        const { books, error } = await listBooks()
        if (read !== lastRead.current) return
        setLoading(false)
        setError(error ?? '')
        if (!error) setBooks(books.filter(({ id }) => !deletedIds.current.has(id)))
    }

    useEffect(() => {
        fetchBooks()
    }, [])

    const handleDelete = async (id: number) => {
        const { error } = await deleteBook(id)
        if (error) return error
        deletedIds.current.add(id)
        setBooks((previous) => previous.filter((book) => book.id !== id))
        return null
    }

    const handleSaved = (saved: BookDto) =>
        setBooks((previous) => previous.map((book) => (book.id === saved.id ? saved : book)))

    return (
        <PageLayout title="Books">
            <BookList loading={loading} books={books} error={error} onDelete={handleDelete} onSaved={handleSaved} />
            <BookAddSection onSaved={() => fetchBooks()} />
        </PageLayout>
    )
}
