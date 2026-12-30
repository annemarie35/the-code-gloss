import { useRef } from 'react'
import type { QuoteDto } from '@/src/adapters/presenters/quote-presenter'
import DeletionDialog from '@/src/components/deletion-dialog'
import { TagPill } from '@/src/components/ui/tag-pill'
import { ThemePill } from '@/src/components/ui/theme-pill'
import { ADD_QUOTE_ID } from '@/src/components/quotes-form.tsx'
import { ListHeading } from '@/src/components/ui/list-heading'

const EXCERPT_LENGTH = 40

type QuotesListProps = {
    loading: boolean
    quotes: QuoteDto[]
    error: string
    onDelete?: (id: number) => Promise<string | null>
    emptyMessage?: string
}

export const deletionName = ({ author, text }: Pick<QuoteDto, 'author' | 'text'>): string => {
    const characters = [...text]
    const excerpt = characters.length > EXCERPT_LENGTH ? `${characters.slice(0, EXCERPT_LENGTH).join('')}…` : text
    return `la citation de ${author} « ${excerpt} »`
}

export const tagsOf = (tags: string | null): string[] =>
    (tags ?? '')
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean)

function QuoteLabels({ tags, themes }: Pick<QuoteDto, 'tags' | 'themes'>) {
    const tagNames = tagsOf(tags)
    return (
        <>
            {tagNames.length > 0 && (
                <ul aria-label="Tags" className="flex flex-wrap gap-2 mt-4">
                    {tagNames.map((tag) => (
                        <li key={tag}>
                            <TagPill name={tag} color="bg-gray-600" />
                        </li>
                    ))}
                </ul>
            )}
            {themes.length > 0 && (
                <ul aria-label="Thèmes" className="flex flex-wrap gap-2 mt-4">
                    {themes.map((theme) => (
                        <li key={theme}>
                            <ThemePill theme={theme} />
                        </li>
                    ))}
                </ul>
            )}
        </>
    )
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

export default function QuotesList({
    loading,
    quotes,
    error,
    onDelete,
    emptyMessage = 'Aucune citation pour le moment'
}: QuotesListProps) {
    const titleRef = useRef<HTMLHeadingElement>(null)
    const showQuotes = quotes.length > 0 || (!loading && !error)

    return (
        <>
            {loading && <div>Chargement des données en cours</div>}
            {error && <p>{error}</p>}
            {showQuotes && (
                <div className="p-6 bg-gray-100 rounded-lg shadow-md">
                    <ListHeading
                        title={quotes.length > 0 ? `Quotes (${quotes.length})` : 'Quotes'}
                        addHref={`/quotes#${ADD_QUOTE_ID}`}
                        addLabel="Add a quote"
                        titleRef={titleRef}
                    />
                    {quotes.length === 0 ? (
                        <p className="text-center text-gray-600">{emptyMessage}</p>
                    ) : (
                        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {quotes.map((quote) => (
                                <li key={quote.id}>
                                    <article className="flex flex-col h-full bg-white rounded-lg shadow-md p-6">
                                        <figure>
                                            <blockquote className="text-lg text-gray-800 whitespace-pre-line">
                                                <p>« {quote.text} »</p>
                                            </blockquote>
                                            <figcaption className="mt-2 text-gray-600">
                                                — {quote.author}
                                                <QuoteDetails source={quote.source} year={quote.year} />
                                            </figcaption>
                                        </figure>
                                        <QuoteLabels tags={quote.tags} themes={quote.themes} />
                                        {onDelete && (
                                            <footer className="flex justify-end mt-auto pt-4">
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
