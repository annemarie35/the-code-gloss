import Image from 'next/image'
import type { BookDto } from '@/src/adapters/presenters/book-presenter'
import DeletionDialog from '@/src/components/deletion-dialog'
import { TagPill } from '@/src/components/ui/tag-pill'
import { ThemePill } from '@/src/components/ui/theme-pill'
import { tagsOf } from '@/src/components/quotes-list'
import { formatDate } from '@/src/helpers/date-formatter'

export const COVER_WIDTH = 400
export const COVER_HEIGHT = 600

const ACTION_CLASSES = 'min-h-6 min-w-6 px-2 text-sm'

type BookCardProps = {
    book: BookDto
    lazy: boolean
    onEdit?: (book: BookDto) => void
    onDelete?: (id: number) => Promise<string | null>
    onDeleted?: () => void
}

export const bookName = ({ title }: Pick<BookDto, 'title'>): string => `the book “${title}”`

const detailsOf = (book: BookDto): string =>
    [book.authors, book.publisher, book.publishedYear].filter((detail) => detail !== null).join(' · ')

function Cover({ book, lazy }: Pick<BookCardProps, 'book' | 'lazy'>) {
    if (book.coverUrl === null) {
        return (
            <div
                aria-hidden="true"
                data-testid="cover-placeholder"
                className="w-full aspect-[2/3] flex items-center justify-center bg-[#FFE9F3] text-6xl"
            >
                📘
            </div>
        )
    }
    return (
        <Image
            src={book.coverUrl}
            alt=""
            width={COVER_WIDTH}
            height={COVER_HEIGHT}
            unoptimized
            loading={lazy ? 'lazy' : 'eager'}
            className="w-full h-auto aspect-[2/3] object-contain bg-[#FFE9F3]"
        />
    )
}

function Dates({ createdAt, updatedAt }: Pick<BookDto, 'createdAt' | 'updatedAt'>) {
    return (
        <p className="mt-4 text-sm text-gray-600">
            Added on <time dateTime={createdAt}>{formatDate(createdAt, 'en-GB')}</time>
            {updatedAt !== createdAt && (
                <>
                    , updated on <time dateTime={updatedAt}>{formatDate(updatedAt, 'en-GB')}</time>
                </>
            )}
        </p>
    )
}

export default function BookCard({ book, lazy, onEdit, onDelete, onDeleted }: BookCardProps) {
    const tags = tagsOf(book.tags)
    const details = detailsOf(book)

    return (
        <article className="flex flex-col h-full bg-white rounded-lg shadow-md overflow-hidden">
            <Cover book={book} lazy={lazy} />
            <header className="px-6 pt-4">
                <h2 className="text-xl font-semibold text-gray-800">{book.title}</h2>
                {book.subtitle !== null && <p className="text-gray-800">{book.subtitle}</p>}
                {details && <p className="text-sm text-gray-600">{details}</p>}
            </header>
            <div className="px-6">
                <p className="mt-2 text-sm text-gray-600">
                    ISBN {book.isbn}
                    {book.pageCount !== null && ` · ${book.pageCount} pages`}
                </p>
                {book.note !== null && <p className="mt-2 text-gray-800 whitespace-pre-line">{book.note}</p>}
                {tags.length > 0 && (
                    <ul aria-label="Tags" className="flex flex-wrap gap-2 mt-4">
                        {tags.map((tag) => (
                            <li key={tag}>
                                <TagPill name={tag} color="bg-gray-600" />
                            </li>
                        ))}
                    </ul>
                )}
                {book.themes.length > 0 && (
                    <ul aria-label="Themes" className="flex flex-wrap gap-2 mt-4">
                        {book.themes.map((theme) => (
                            <li key={theme}>
                                <ThemePill theme={theme} />
                            </li>
                        ))}
                    </ul>
                )}
                <Dates createdAt={book.createdAt} updatedAt={book.updatedAt} />
            </div>
            {(onEdit || onDelete) && (
                <footer className="flex justify-end gap-2 mt-auto px-6 py-4">
                    {onEdit && (
                        <button
                            type="button"
                            onClick={() => onEdit(book)}
                            className={`${ACTION_CLASSES} text-[#A3216B] hover:text-[#6E0B5B]`}
                        >
                            Edit <span className="sr-only">{bookName(book)}</span>
                        </button>
                    )}
                    {onDelete && (
                        <DeletionDialog
                            name={bookName(book)}
                            failureMessage="The book could not be deleted"
                            onConfirm={() => onDelete(book.id)}
                            onDeleted={() => onDeleted?.()}
                            language="en"
                        />
                    )}
                </footer>
            )}
        </article>
    )
}
