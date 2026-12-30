import { httpRequest, messageOf } from '@/src/client/api/http-client'
import type { QuoteDto } from '@/src/adapters/presenters/quote-presenter'

const QUOTES_API_URL = '/api/quotes'

export async function listQuotes(): Promise<QuotesResponse> {
    const result = await httpRequest<{ quotes: QuoteDto[] }>(QUOTES_API_URL, { method: 'GET' })
    if (!result.ok) {
        return {
            quotes: [],
            error: messageOf(result.error, 'Une erreur est survenue en récupérant la liste des citations')
        }
    }
    return { quotes: result.value.quotes, error: null }
}

export async function addQuote(input: NewQuoteRequest): Promise<AddQuoteResponse> {
    const result = await httpRequest<{ quote: QuoteDto }>(QUOTES_API_URL, {
        method: 'POST',
        body: JSON.stringify(input)
    })
    if (!result.ok) {
        return { quote: null, error: messageOf(result.error, "Une erreur est survenue dans l'ajout d'une citation") }
    }
    return { quote: result.value.quote, error: null }
}

export async function deleteQuote(id: number): Promise<DeleteQuoteResponse> {
    const result = await httpRequest(`${QUOTES_API_URL}?id=${id}`, { method: 'DELETE' })
    if (!result.ok)
        return { error: messageOf(result.error, "Une erreur est survenue dans la suppression d'une citation") }
    return { error: null }
}

export type QuotesResponse = { quotes: QuoteDto[]; error: string | null }
export type NewQuoteRequest = Omit<QuoteDto, 'id' | 'createdAt' | 'themes'> & { themes: string[] }
export type AddQuoteResponse = { quote: QuoteDto; error: null } | { quote: null; error: string }
export type DeleteQuoteResponse = { error: string | null }
