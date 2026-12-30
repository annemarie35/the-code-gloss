import QuotesForm from '@/src/components/quotes-form'
import QuotesList from '@/src/components/quotes-list'
import PageLayout from '@/src/pages/pageLayout'
import { useEffect, useRef, useState } from 'react'
import { deleteQuote, listQuotes } from '@/src/client/api/quotes-api'
import type { QuoteDto } from '@/src/adapters/presenters/quote-presenter'
import ThemeFilter from '@/src/components/theme-filter'
import { filterByThemes, toggleTheme } from '@/src/core/domain/theme/filter-by-themes'
import { Theme } from '@/src/core/domain/theme/Theme'
import GlossQuestion from '@/src/components/gloss-question.tsx'

export default function QuotesPage() {
    const [quotes, setQuotes] = useState<QuoteDto[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [selectedThemes, setSelectedThemes] = useState<Theme[]>([])
    const lastRead = useRef(0)
    const deletedIds = useRef(new Set<number>())

    const fetchQuotes = async () => {
        const read = ++lastRead.current
        const { quotes, error } = await listQuotes()
        if (read !== lastRead.current) return
        setLoading(false)
        setError(error ?? '')
        if (!error) setQuotes(quotes.filter(({ id }) => !deletedIds.current.has(id)))
    }

    useEffect(() => {
        fetchQuotes()
    }, [])

    const handleDelete = async (id: number) => {
        const { error } = await deleteQuote(id)
        if (error) return error
        deletedIds.current.add(id)
        setQuotes((previous) => previous.filter((quote) => quote.id !== id))
        return null
    }

    return (
        <PageLayout title="Quotes">
            <GlossQuestion />
            <ThemeFilter
                selectedThemes={selectedThemes}
                onToggle={(theme) => setSelectedThemes((previous) => toggleTheme(previous, theme))}
            />
            <QuotesList
                loading={loading}
                quotes={filterByThemes(quotes, selectedThemes)}
                error={error}
                onDelete={handleDelete}
                emptyMessage={
                    quotes.length > 0 && selectedThemes.length > 0 ? 'Aucune citation pour ces thèmes' : undefined
                }
            />
            <QuotesForm onSuccess={fetchQuotes} />
        </PageLayout>
    )
}
