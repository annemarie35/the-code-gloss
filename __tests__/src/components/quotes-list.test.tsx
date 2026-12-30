import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import QuotesList, { deletionName, tagsOf } from '@/src/components/quotes-list'
import type { QuoteDto } from '@/src/adapters/presenters/quote-presenter'

const RITCHIE: QuoteDto = {
    id: 1,
    text: "Le seul moyen d'apprendre un nouveau langage de programmation est d'écrire des programmes avec.",
    author: 'Dennis Ritchie, créateur du langage C',
    source: 'The C Programming Language',
    year: 1978,
    tags: 'C, Langage',
    themes: ['COMPUTER_SCIENCE', 'CRAFT'],
    createdAt: '2026-12-22T10:00:00.000Z'
}
const TORVALDS: QuoteDto = {
    id: 2,
    text: 'Talk is cheap. Show me the code.',
    author: 'Linus Torvalds',
    source: null,
    year: null,
    tags: null,
    themes: [],
    createdAt: '2026-12-22T11:00:00.000Z'
}
const RITCHIE_NAME =
    "la citation de Dennis Ritchie, créateur du langage C « Le seul moyen d'apprendre un nouveau lan… »"

const renderList = (props: Partial<Parameters<typeof QuotesList>[0]> = {}) =>
    render(<QuotesList loading={false} quotes={[RITCHIE, TORVALDS]} error="" {...props} />)

const quoteOf = (text: string) => screen.getByText(`« ${text} »`).closest('article') as HTMLElement

describe('QuotesList', () => {
    describe('Add a quote button', () => {
        it('should lead to the form of the quotes page, not to the one of the gloses', () => {
            renderList()

            expect(screen.getByRole('link', { name: 'Add a quote' })).toHaveAttribute('href', '/quotes#add-quote')
        })

        it('should stand on the line of the title, after it', () => {
            renderList()

            const addLink = screen.getByRole('link', { name: 'Add a quote' })
            const title = screen.getByRole('heading', { level: 1, name: 'Quotes (2)' })

            expect(addLink.parentElement).toBe(title.parentElement)
            expect(title.compareDocumentPosition(addLink) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        })

        it('should stay when there is no quote yet', () => {
            renderList({ quotes: [] })

            expect(screen.getByRole('link', { name: 'Add a quote' })).toBeInTheDocument()
        })
    })

    describe('while the quotes are read', () => {
        it('should tell they are loading, with no title nor list yet', () => {
            renderList({ loading: true, quotes: [] })

            expect(screen.getByText('Chargement des données en cours')).toBeInTheDocument()
            expect(screen.queryByRole('heading', { name: 'Quotes' })).not.toBeInTheDocument()
            expect(screen.queryByRole('list')).not.toBeInTheDocument()
        })
    })

    describe('when the quotes cannot be read', () => {
        it('should display the error, with no title over a list that could not be read', () => {
            renderList({ quotes: [], error: 'Une erreur est survenue en récupérant la liste des citations' })

            expect(screen.getByText('Une erreur est survenue en récupérant la liste des citations')).toBeInTheDocument()
            expect(screen.queryByRole('heading', { name: 'Quotes' })).not.toBeInTheDocument()
        })
    })

    describe('title', () => {
        it('should count the quotes in the title', () => {
            renderList()

            expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Quotes \(2\)$/)
        })

        it('should give no count to the title of an empty list', () => {
            renderList({ quotes: [] })

            expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Quotes$/)
        })
    })

    describe('when there is no quote', () => {
        it('should keep the title and say there is no quote yet', () => {
            renderList({ quotes: [] })

            expect(screen.getByRole('heading', { level: 1, name: 'Quotes' })).toBeInTheDocument()
            expect(screen.getByText('Aucune citation pour le moment')).toBeInTheDocument()
            expect(screen.queryByRole('list')).not.toBeInTheDocument()
        })

        it('should display the empty message it is given, such as that of a filter', () => {
            renderList({ quotes: [], emptyMessage: 'Aucune citation pour ces thèmes' })

            expect(screen.getByText('Aucune citation pour ces thèmes')).toBeInTheDocument()
            expect(screen.queryByText('Aucune citation pour le moment')).not.toBeInTheDocument()
        })
    })

    describe('when the quotes are read', () => {
        it('should display one item of a list per quote, in the given order', () => {
            renderList()

            const items = [...screen.getAllByRole('list')[0].children]
            expect(items).toHaveLength(2)
            expect(items[0]).toHaveTextContent(RITCHIE.author)
            expect(items[1]).toHaveTextContent(TORVALDS.author)
        })

        it('should display the text between French quotation marks in a blockquote, then the author after a dash', () => {
            renderList()

            const quote = quoteOf(RITCHIE.text)
            expect(quote.querySelector('figure > blockquote')).toHaveTextContent(`« ${RITCHIE.text} »`)
            expect(quote.querySelector('figure > figcaption')).toHaveTextContent(`— ${RITCHIE.author}`)
        })

        it('should display the source as a cited work, and the year as a time', () => {
            renderList()

            const caption = quoteOf(RITCHIE.text).querySelector('figcaption') as HTMLElement
            expect(caption.querySelector('cite')).toHaveTextContent('The C Programming Language')
            expect(caption.querySelector('time')).toHaveTextContent('1978')
            expect(caption.querySelector('time')).toHaveAttribute('datetime', '1978')
            expect(caption).toHaveTextContent('The C Programming Language, 1978')
        })

        it('should display nothing more than the author when the source and the year are missing', () => {
            renderList()

            const caption = quoteOf(TORVALDS.text).querySelector('figcaption') as HTMLElement
            expect(caption).toHaveTextContent(/^— Linus Torvalds$/)
            expect(caption.querySelector('cite')).toBeNull()
            expect(caption.querySelector('time')).toBeNull()
        })

        it.each([
            [{ source: 'Lettre à Robert Hooke', year: null }, 'Lettre à Robert Hooke', null],
            [{ source: null, year: 1675 }, null, '1675']
        ])('should display only what is given of %j', (given, cite, time) => {
            renderList({ quotes: [{ ...TORVALDS, ...given }] })

            const caption = quoteOf(TORVALDS.text).querySelector('figcaption') as HTMLElement
            expect(caption.querySelector('cite')?.textContent ?? null).toBe(cite)
            expect(caption.querySelector('time')?.textContent ?? null).toBe(time)
            expect(caption).not.toHaveTextContent(',')
        })

        it('should list the tags and the themes of a quote after its attribution, outside the figure', () => {
            renderList()

            const quote = within(quoteOf(RITCHIE.text))
            const tags = quote.getByRole('list', { name: 'Tags' })
            const themes = quote.getByRole('list', { name: 'Thèmes' })
            expect(
                within(tags)
                    .getAllByRole('listitem')
                    .map((item) => item.textContent)
            ).toEqual(['C', 'Langage'])
            expect(
                within(themes)
                    .getAllByRole('listitem')
                    .map((item) => item.textContent)
            ).toEqual(['COMPUTER SCIENCE', 'CRAFT'])
            expect(tags.closest('figure')).toBeNull()
            expect(themes.closest('figure')).toBeNull()
        })

        it('should list neither tags nor themes when a quote has none', () => {
            renderList()

            const quote = within(quoteOf(TORVALDS.text))
            expect(quote.queryByRole('list', { name: 'Tags' })).not.toBeInTheDocument()
            expect(quote.queryByRole('list', { name: 'Thèmes' })).not.toBeInTheDocument()
        })

        it('should give a year of less than four digits a valid datetime', () => {
            renderList({ quotes: [{ ...TORVALDS, year: 42 }] })

            expect(screen.getByText('42')).toHaveAttribute('datetime', '0042')
        })

        it('should render a text that looks like HTML as text', () => {
            renderList({ quotes: [{ ...TORVALDS, text: '<b>bold</b>', source: '<img src=x>' }] })

            expect(screen.getByText('« <b>bold</b> »')).toBeInTheDocument()
            expect(screen.getByText('<img src=x>')).toBeInTheDocument()
            expect(document.querySelector('b, img')).toBeNull()
        })
    })

    describe('deletion', () => {
        it('should show no delete button without onDelete', () => {
            renderList()

            expect(screen.queryByRole('button', { name: /Supprimer/ })).not.toBeInTheDocument()
        })

        it('should show a delete button per quote, named after its author and the start of its text', () => {
            renderList({ onDelete: vi.fn() })

            expect(screen.getAllByRole('button', { name: /^Supprimer la citation/ })).toHaveLength(2)
            expect(screen.getByRole('button', { name: `Supprimer ${RITCHIE_NAME}` })).toBeInTheDocument()
            expect(
                screen.getByRole('button', {
                    name: 'Supprimer la citation de Linus Torvalds « Talk is cheap. Show me the code. »'
                })
            ).toBeInTheDocument()
        })

        it('should put the delete button in the footer of its quote', () => {
            renderList({ onDelete: vi.fn() })

            expect(quoteOf(RITCHIE.text).querySelector('footer button')).toHaveAccessibleName(
                `Supprimer ${RITCHIE_NAME}`
            )
        })

        it('should call onDelete with the id of the quote once the deletion is confirmed', async () => {
            const onDelete = vi.fn(async (): Promise<string | null> => null)
            renderList({ onDelete })

            await userEvent.click(screen.getByRole('button', { name: `Supprimer ${RITCHIE_NAME}` }))
            expect(onDelete).not.toHaveBeenCalled()
            await userEvent.click(screen.getByRole('button', { name: `Supprimer définitivement ${RITCHIE_NAME}` }))

            expect(onDelete).toHaveBeenCalledExactlyOnceWith(1)
        })

        it('should give the title the focus once the quote is deleted', async () => {
            renderList({ onDelete: vi.fn(async (): Promise<string | null> => null) })

            await userEvent.click(screen.getByRole('button', { name: `Supprimer ${RITCHIE_NAME}` }))
            await userEvent.click(screen.getByRole('button', { name: `Supprimer définitivement ${RITCHIE_NAME}` }))

            expect(screen.getByRole('heading', { level: 1, name: /^Quotes/ })).toHaveFocus()
        })

        it('should display the deletion error in the confirmation of its quote, with the message of a quote when it throws', async () => {
            renderList({ onDelete: vi.fn(async (): Promise<string | null> => Promise.reject(new Error('bug'))) })

            await userEvent.click(screen.getByRole('button', { name: `Supprimer ${RITCHIE_NAME}` }))
            await userEvent.click(screen.getByRole('button', { name: `Supprimer définitivement ${RITCHIE_NAME}` }))

            expect(screen.getByRole('dialog', { name: `Supprimer ${RITCHIE_NAME} ?` })).toHaveTextContent(
                "Une erreur est survenue dans la suppression d'une citation"
            )
        })
    })

    describe('tagsOf', () => {
        it('should split the tags on commas, without the spaces around them nor the empty ones', () => {
            expect(tagsOf(' C , Langage,, ')).toEqual(['C', 'Langage'])
        })

        it.each([null, '', ' , '])('should give no tag for %j', (tags) => {
            expect(tagsOf(tags)).toEqual([])
        })
    })

    describe('deletionName', () => {
        it('should keep a text of 40 characters whole', () => {
            expect(deletionName({ author: 'A', text: 'a'.repeat(40) })).toBe(`la citation de A « ${'a'.repeat(40)} »`)
        })

        it('should cut a longer text at 40 characters, counting an emoji as one', () => {
            expect(deletionName({ author: 'A', text: '😀'.repeat(41) })).toBe(
                `la citation de A « ${'😀'.repeat(40)}… »`
            )
        })
    })
})
