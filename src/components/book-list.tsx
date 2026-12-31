import { useRef, useState } from 'react'
import type { BookDto } from '@/src/adapters/presenters/book-presenter'
import BookCard from '@/src/components/book-card'
import BookEditDialog from '@/src/components/book-edit-dialog'
import { ADD_BOOK_ID } from '@/src/components/book-form'
import ThemeFilter from '@/src/components/theme-filter'
import { ListHeading } from '@/src/components/ui/list-heading'
import { filterByThemes, toggleTheme } from '@/src/core/domain/theme/filter-by-themes'
import { Theme } from '@/src/core/domain/theme/Theme'

export const EAGER_COVERS = 3

type BookListProps = {
    loading: boolean
    books: BookDto[]
    error: string
    onDelete?: (id: number) => Promise<string | null>
    onSaved?: (book: BookDto) => void
}

export const shownCount = (count: number): string =>
    count === 0 ? 'No books shown' : `${count} book${count > 1 ? 's' : ''} shown`

export default function BookList({ loading, books, error, onDelete, onSaved }: BookListProps) {
    const titleRef = useRef<HTMLHeadingElement>(null)
    const [themes, setThemes] = useState<Theme[]>([])
    const [editing, setEditing] = useState<BookDto | null>(null)
    const [announcement, setAnnouncement] = useState('')
    const showBooks = books.length > 0 || (!loading && !error)
    const visible = filterByThemes(books, themes)

    const changeThemes = (theme: Theme) => {
        const selected = toggleTheme(themes, theme)
        setThemes(selected)
        setAnnouncement(shownCount(filterByThemes(books, selected).length))
    }

    const saved = (book: BookDto) => {
        setEditing(null)
        setAnnouncement(`Book “${book.title}” updated`)
        onSaved?.(book)
    }

    return (
        <>
            {loading && <div>Loading the books</div>}
            {error && <p>{error}</p>}
            {showBooks && (
                <div className="p-6 bg-gray-100 rounded-lg shadow-md">
                    <ListHeading
                        title={visible.length > 0 ? `Books (${visible.length})` : 'Books'}
                        addHref={`/books#${ADD_BOOK_ID}-section-heading`}
                        addLabel="Add a book"
                        titleRef={titleRef}
                    />
                    <ThemeFilter selectedThemes={themes} onToggle={changeThemes} />
                    <p role="status" className="sr-only">
                        {announcement}
                    </p>
                    {visible.length === 0 ? (
                        <p className="text-center text-gray-600">
                            {themes.length > 0 && books.length > 0 ? 'No books for these themes' : 'No books yet'}
                        </p>
                    ) : (
                        <ul role="list" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {visible.map((book, index) => (
                                <li key={book.id}>
                                    <BookCard
                                        book={book}
                                        lazy={index >= EAGER_COVERS}
                                        onEdit={onSaved ? setEditing : undefined}
                                        onDelete={onDelete}
                                        onDeleted={() => titleRef.current?.focus()}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                    {onSaved && <BookEditDialog book={editing} onClose={() => setEditing(null)} onSaved={saved} />}
                </div>
            )}
        </>
    )
}
