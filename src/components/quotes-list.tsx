import { useRef } from 'react'
import type { QuoteDto } from '@/src/adapters/presenters/quote-presenter'
import DeletionDialog from '@/src/components/deletion-dialog'

const EXCERPT_LENGTH = 40

type QuotesListProps = {
    loading: boolean
    quotes: QuoteDto[]
    error: string
    onDelete?: (id: number) => Promise<string | null>
}

export const deletionName = ({ author, text }: Pick<QuoteDto, 'author' | 'text'>): string => {
    const characters = [...text]
    const excerpt = characters.length > EXCERPT_LENGTH ? `${characters.slice(0, EXCERPT_LENGTH).join('')}…` : text
    return `la citation de ${author} « ${excerpt} »`
}

const yearDateTime = (year: number) => String(year).padStart(4, '0')

function QuoteDetails({ source, year }: Pick<QuoteDto, 'source' | 'year'>) {
    if (source === null && year === null) return null
    return (
        <span className="block text-sm text-gray-500">
            {source !== null && <cite>{source}</cite>}
            {source !== null && year !== null && ', '}
            {year !== null && <time dateTime={yearDateTime(year)}>{year}</time>}
        </span>
    )
}

export default function QuotesList({ loading, quotes, error, onDelete }: QuotesListProps) {
    const titleRef = useRef<HTMLHeadingElement>(null)
    const showQuotes = quotes.length > 0 || (!loading && !error)

    return (
        <>
            {loading && <div>Chargement des données en cours</div>}
            {error && <p>{error}</p>}
            {showQuotes && (
                <div className="p-6 bg-gray-100">
                    <h1 ref={titleRef} tabIndex={-1} className="text-3xl font-bold mb-8 text-center text-gray-800">
                        Quotes
                    </h1>
                    {quotes.length === 0 ? (
                        <p className="text-center text-gray-600">Aucune citation pour le moment</p>
                    ) : (
                        <ul className="flex flex-col gap-6">
                            {quotes.map((quote) => (
                                <li key={quote.id}>
                                    <article className="bg-white rounded-lg shadow-md p-6">
                                        <figure>
                                            <blockquote className="text-lg text-gray-800 whitespace-pre-line">
                                                <p>« {quote.text} »</p>
                                            </blockquote>
                                            <figcaption className="mt-2 text-gray-600">
                                                — {quote.author}
                                                <QuoteDetails source={quote.source} year={quote.year} />
                                            </figcaption>
                                        </figure>
                                        {onDelete && (
                                            <footer className="flex justify-end mt-4">
                                                <DeletionDialog
                                                    name={deletionName(quote)}
                                                    failureMessage="Une erreur est survenue dans la suppression d'une citation"
                                                    onConfirm={() => onDelete(quote.id)}
                                                    onDeleted={() => titleRef.current?.focus()}
                                                />
                                            </footer>
                                        )}
                                    </article>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </>
    )
}
