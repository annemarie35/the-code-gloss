import { addQuote, NewQuoteRequest } from '@/src/client/api/quotes-api'

export type QuotesFormState = {
    message: string | null
    error: string | null
    refused: NewQuoteRequest | null
}

const textOf = (formData: FormData, name: string) => String(formData.get(name) ?? '')

const optionalTextOf = (formData: FormData, name: string) => textOf(formData, name) || null

const optionalNumberOf = (formData: FormData, name: string) => {
    const text = textOf(formData, name)
    return text ? Number(text) : null
}

export async function addQuoteAction(_previousState: QuotesFormState, formData: FormData): Promise<QuotesFormState> {
    const request: NewQuoteRequest = {
        text: textOf(formData, 'quote-text'),
        author: textOf(formData, 'quote-author'),
        source: optionalTextOf(formData, 'quote-source'),
        year: optionalNumberOf(formData, 'quote-year'),
        tags: optionalTextOf(formData, 'quote-tags'),
        themes: formData.getAll('quote-themes').map(String)
    }
    const response = await addQuote(request)
    if (response.quote === null) return { message: null, error: response.error, refused: request }
    return { message: `Citation de ${response.quote.author} ajoutée avec succès`, error: null, refused: null }
}
