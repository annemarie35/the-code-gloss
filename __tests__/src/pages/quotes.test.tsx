import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import QuotesPage from '@/src/pages/quotes'
import { addQuote, deleteQuote, listQuotes } from '@/src/client/api/quotes-api'
import { toQuoteDto } from '@/src/adapters/presenters/quote-presenter'
import { aQuote } from '@/__tests__/fakes/in-memory-quote-repository'
import { deletionName } from '@/src/components/quotes-list'
import type { PropsWithChildren } from 'react'

vi.mock('next/head', () => ({ default: ({ children }: PropsWithChildren) => <>{children}</> }))

const precedes = (first: HTMLElement, second: HTMLElement) =>
    Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

vi.mock('@/src/client/api/quotes-api', () => ({ listQuotes: vi.fn(), addQuote: vi.fn(), deleteQuote: vi.fn() }))

const ritchie = toQuoteDto(aQuote())
const torvalds = toQuoteDto(aQuote({ id: 2, text: 'Talk is cheap. Show me the code.', author: 'Linus Torvalds' }))
const knuth = toQuoteDto(
    aQuote({
        id: 3,
        text: 'Premature optimization is the root of all evil.',
        author: 'Donald Knuth',
        themes: ['CRAFT', 'COMPUTER_SCIENCE']
    })
)
const READ_ONLY = 'Le site est en lecture seule pour le moment'
const TOO_MANY_READS = 'Trop de lectures des citations, réessaie dans une minute'

type QuotesRead = Awaited<ReturnType<typeof listQuotes>>

const pendingRead = () => {
    let answer: (read: QuotesRead) => void = () => {}
    vi.mocked(listQuotes).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    return (quotes: QuotesRead['quotes']) => act(async () => answer({ quotes, error: null }))
}

const shown = (quote: typeof ritchie) => screen.queryByText(`« ${quote.text} »`)

const clickDelete = async (quote: typeof ritchie) => {
    await userEvent.click(screen.getByRole('button', { name: `Supprimer ${deletionName(quote)}` }))
    await userEvent.click(screen.getByRole('button', { name: `Supprimer définitivement ${deletionName(quote)}` }))
}

const addTorvalds = async () => {
    await userEvent.type(screen.getByRole('textbox', { name: 'Texte' }), torvalds.text)
    await userEvent.type(screen.getByRole('textbox', { name: 'Auteur' }), torvalds.author)
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
}

describe('Quotes page', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.mocked(listQuotes).mockResolvedValue({ quotes: [], error: null })
        vi.mocked(addQuote).mockResolvedValue({ quote: torvalds, error: null })
        vi.mocked(deleteQuote).mockResolvedValue({ error: null })
    })

    it('should name the page Quotes', () => {
        render(<QuotesPage />)

        expect(document.title).toBe('Quotes · The Code Gloss')
    })

    it('should open on the question box, then the theme filter', async () => {
        render(<QuotesPage />)
        await screen.findByRole('heading', { level: 1, name: 'Quotes' })

        const question = screen.getByRole('textbox', { name: 'Your question' })

        expect(precedes(question, screen.getByRole('button', { name: 'OPS' }))).toBe(true)
        expect(screen.getByRole('button', { name: 'Ask' })).toBeInTheDocument()
    })

    it('should put the form to add a quote after the quotes, where their Add a quote button leads', async () => {
        vi.mocked(listQuotes).mockResolvedValue({ quotes: [ritchie], error: null })
        render(<QuotesPage />)

        const quote = await screen.findByText(`« ${ritchie.text} »`)

        expect(precedes(quote, screen.getByTestId('quotes-form'))).toBe(true)
    })

    it('should display a loading message while reading the quotes', () => {
        render(<QuotesPage />)

        expect(screen.getByText('Chargement des données en cours')).toBeInTheDocument()
    })

    it('should display the quotes', async () => {
        vi.mocked(listQuotes).mockResolvedValue({ quotes: [ritchie], error: null })
        render(<QuotesPage />)

        expect(await screen.findByText(`« ${ritchie.text} »`)).toBeInTheDocument()
    })

    describe('theme filter', () => {
        const themeButton = (name: string) => screen.getByRole('button', { name })

        beforeEach(() => {
            vi.mocked(listQuotes).mockResolvedValue({ quotes: [ritchie, knuth], error: null })
        })

        it('should show every quote while no theme is selected', async () => {
            render(<QuotesPage />)

            await screen.findByText(`« ${ritchie.text} »`)
            expect(themeButton('CRAFT')).toHaveAttribute('aria-pressed', 'false')
            expect(shown(knuth)).toBeInTheDocument()
        })

        it('should show only the quotes of the selected theme, and all of them again once it is unselected', async () => {
            render(<QuotesPage />)
            await screen.findByText(`« ${ritchie.text} »`)

            await userEvent.click(themeButton('CRAFT'))

            expect(themeButton('CRAFT')).toHaveAttribute('aria-pressed', 'true')
            expect(shown(knuth)).toBeInTheDocument()
            expect(shown(ritchie)).not.toBeInTheDocument()

            await userEvent.click(themeButton('CRAFT'))

            expect(shown(ritchie)).toBeInTheDocument()
        })

        it('should say that no quote has the selected themes, not that there is no quote, and drop it once unselected', async () => {
            render(<QuotesPage />)
            await screen.findByText(`« ${ritchie.text} »`)

            await userEvent.click(themeButton('OPS'))

            expect(screen.getByText('Aucune citation pour ces thèmes')).toBeInTheDocument()
            expect(screen.queryByText('Aucune citation pour le moment')).not.toBeInTheDocument()

            await userEvent.click(themeButton('OPS'))

            expect(screen.queryByText('Aucune citation pour ces thèmes')).not.toBeInTheDocument()
            expect(shown(ritchie)).toBeInTheDocument()
        })

        it('should still say that there is no quote yet when there is none and no theme is selected', async () => {
            vi.mocked(listQuotes).mockResolvedValue({ quotes: [], error: null })
            render(<QuotesPage />)

            expect(await screen.findByText('Aucune citation pour le moment')).toBeInTheDocument()
        })

        it('should still say that there is no quote yet once a theme is selected, since the filter hides nothing', async () => {
            vi.mocked(listQuotes).mockResolvedValue({ quotes: [], error: null })
            render(<QuotesPage />)
            await screen.findByText('Aucune citation pour le moment')

            await userEvent.click(themeButton('OPS'))

            expect(screen.getByText('Aucune citation pour le moment')).toBeInTheDocument()
            expect(screen.queryByText('Aucune citation pour ces thèmes')).not.toBeInTheDocument()
        })
    })

    it('should display the error received when the quotes cannot be read', async () => {
        vi.mocked(listQuotes).mockResolvedValue({ quotes: [], error: TOO_MANY_READS })
        render(<QuotesPage />)

        expect(await screen.findByText(TOO_MANY_READS)).toBeInTheDocument()
        expect(screen.queryByText('Chargement des données en cours')).not.toBeInTheDocument()
    })

    it('should read the quotes again after each addition', async () => {
        render(<QuotesPage />)

        await addTorvalds()
        await waitFor(() => expect(listQuotes).toHaveBeenCalledTimes(2))
        await addTorvalds()

        await waitFor(() => expect(listQuotes).toHaveBeenCalledTimes(3))
    })

    it('should drop the error once the quotes can be read again', async () => {
        vi.mocked(listQuotes).mockResolvedValueOnce({ quotes: [], error: TOO_MANY_READS })
        render(<QuotesPage />)
        await screen.findByText(TOO_MANY_READS)
        vi.mocked(listQuotes).mockResolvedValueOnce({ quotes: [torvalds], error: null })

        await addTorvalds()

        expect(await screen.findByText(`« ${torvalds.text} »`)).toBeInTheDocument()
        expect(screen.queryByText(TOO_MANY_READS)).not.toBeInTheDocument()
    })

    it('should keep the quotes on screen when they cannot be read again', async () => {
        vi.mocked(listQuotes).mockResolvedValueOnce({ quotes: [ritchie], error: null })
        render(<QuotesPage />)
        await screen.findByText(`« ${ritchie.text} »`)
        vi.mocked(listQuotes).mockResolvedValueOnce({ quotes: [], error: TOO_MANY_READS })

        await addTorvalds()

        expect(await screen.findByText(TOO_MANY_READS)).toBeInTheDocument()
        expect(shown(ritchie)).toBeInTheDocument()
    })

    it('should ignore the answer of a read when a later one was sent', async () => {
        const answerFirstRead = pendingRead()
        render(<QuotesPage />)
        vi.mocked(listQuotes).mockResolvedValueOnce({ quotes: [ritchie, torvalds], error: null })
        await addTorvalds()
        await screen.findByText(`« ${torvalds.text} »`)

        await answerFirstRead([ritchie])

        expect(shown(torvalds)).toBeInTheDocument()
    })

    describe('deletion', () => {
        beforeEach(() => {
            vi.mocked(listQuotes).mockResolvedValueOnce({ quotes: [ritchie, torvalds], error: null })
        })

        it('should remove the deleted quote only, and give the focus to the title of the list', async () => {
            render(<QuotesPage />)
            await screen.findByText(`« ${ritchie.text} »`)

            await clickDelete(ritchie)

            expect(deleteQuote).toHaveBeenCalledExactlyOnceWith(ritchie.id)
            expect(shown(ritchie)).not.toBeInTheDocument()
            expect(shown(torvalds)).toBeInTheDocument()
            expect(screen.getByRole('heading', { level: 1, name: /^Quotes/ })).toHaveFocus()
        })

        it('should keep the quote and tell why when the deletion fails', async () => {
            vi.mocked(deleteQuote).mockResolvedValueOnce({ error: READ_ONLY })
            render(<QuotesPage />)
            await screen.findByText(`« ${ritchie.text} »`)

            await clickDelete(ritchie)

            expect(screen.getByRole('alert')).toHaveTextContent(READ_ONLY)
            expect(shown(ritchie)).toBeInTheDocument()
        })

        it('should not bring a deleted quote back with a late answer, nor lose an added one', async () => {
            render(<QuotesPage />)
            await screen.findByText(`« ${ritchie.text} »`)
            const answerLateRead = pendingRead()
            await addTorvalds()
            await waitFor(() => expect(listQuotes).toHaveBeenCalledTimes(2))

            await clickDelete(ritchie)
            await answerLateRead([knuth, ritchie, torvalds])

            expect(shown(knuth)).toBeInTheDocument()
            expect(shown(torvalds)).toBeInTheDocument()
            expect(shown(ritchie)).not.toBeInTheDocument()
        })
    })
})
