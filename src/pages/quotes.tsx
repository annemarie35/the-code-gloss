import QuotesForm from '@/src/components/quotes-form'
import QuotesList from '@/src/components/quotes-list'
import PageLayout from '@/src/pages/pageLayout'
import { useEffect, useRef, useState } from 'react'
import { deleteQuote, listQuotes } from '@/src/client/api/quotes-api'
import type { QuoteDto } from '@/src/adapters/presenters/quote-presenter'

export default function QuotesPage() {
    const [quotes, setQuotes] = useState<QuoteDto[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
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
            <QuotesForm onSuccess={fetchQuotes} />
            <QuotesList loading={loading} quotes={quotes} error={error} onDelete={handleDelete} />
        </PageLayout>
    )
}
