import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addQuoteAction, QuotesFormState } from '@/src/components/quotes-form-action'
import { addQuote } from '@/src/client/api/quotes-api'
import { toQuoteDto } from '@/src/adapters/presenters/quote-presenter'
import { aQuote } from '@/__tests__/fakes/in-memory-quote-repository'

vi.mock('@/src/client/api/quotes-api', () => ({ addQuote: vi.fn() }))

const previousState: QuotesFormState = { message: null, error: null, refused: null }

const formDataOf = (fields: Record<string, string | string[]>) => {
    const formData = new FormData()
    for (const [name, value] of Object.entries(fields)) {
        for (const each of [value].flat()) formData.append(name, each)
    }
    return formData
}

const COMPLETE = {
    'quote-text': ' Talk is cheap. Show me the code. ',
    'quote-author': 'Linus Torvalds',
    'quote-source': 'linux-kernel mailing list',
    'quote-year': '2000',
    'quote-tags': ' Linux, Code ',
    'quote-themes': ['CRAFT', 'SOFTWARE_ENGINEERING']
}

describe('addQuoteAction', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.mocked(addQuote).mockResolvedValue({
            quote: toQuoteDto(aQuote({ author: 'Linus Torvalds' })),
            error: null
        })
    })

    it('should send the fields of the form as typed, and announce the saved quote with its author', async () => {
        const state = await addQuoteAction(previousState, formDataOf(COMPLETE))

        expect(addQuote).toHaveBeenCalledExactlyOnceWith({
            text: ' Talk is cheap. Show me the code. ',
            author: 'Linus Torvalds',
            source: 'linux-kernel mailing list',
            year: 2000,
            tags: ' Linux, Code ',
            themes: ['CRAFT', 'SOFTWARE_ENGINEERING']
        })
        expect(state).toEqual({ message: 'Citation de Linus Torvalds ajoutée avec succès', error: null, refused: null })
    })

    it('should send null for an empty source, year and tags', async () => {
        await addQuoteAction(
            previousState,
            formDataOf({ ...COMPLETE, 'quote-source': '', 'quote-year': '', 'quote-tags': '' })
        )

        expect(addQuote).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ source: null, year: null, tags: null })
        )
    })

    it('should send the checked themes as given, and leave an unknown one to the domain', async () => {
        await addQuoteAction(previousState, formDataOf({ ...COMPLETE, 'quote-themes': ['TEST', 'FOO'] }))

        expect(addQuote).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ themes: ['TEST', 'FOO'] }))
    })

    it('should send empty texts for missing required fields, and leave them to the domain', async () => {
        await addQuoteAction(previousState, formDataOf({}))

        expect(addQuote).toHaveBeenCalledExactlyOnceWith({
            text: '',
            author: '',
            source: null,
            year: null,
            tags: null,
            themes: []
        })
    })

    it('should give the error back with the refused fields, so that the form keeps them', async () => {
        vi.mocked(addQuote).mockResolvedValue({ quote: null, error: 'Le texte est obligatoire' })

        const state = await addQuoteAction(previousState, formDataOf(COMPLETE))

        expect(state).toEqual({
            message: null,
            error: 'Le texte est obligatoire',
            refused: {
                text: ' Talk is cheap. Show me the code. ',
                author: 'Linus Torvalds',
                source: 'linux-kernel mailing list',
                year: 2000,
                tags: ' Linux, Code ',
                themes: ['CRAFT', 'SOFTWARE_ENGINEERING']
            }
        })
    })
})
