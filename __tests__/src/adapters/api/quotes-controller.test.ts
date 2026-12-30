import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { quotesController } from '@/src/adapters/api/quotes-controller'
import { invalidQuote } from '@/src/core/domain/quote/quote-errors'
import { toQuoteDto } from '@/src/adapters/presenters/quote-presenter'
import { err, ok } from '@/src/core/shared/result'
import { aQuote } from '@/__tests__/fakes/in-memory-quote-repository'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

const TORVALDS = aQuote({ id: 7, text: 'Talk is cheap. Show me the code.', author: 'Linus Torvalds' })
const INPUT = {
    text: 'Talk is cheap. Show me the code.',
    author: 'Linus Torvalds',
    source: 'linux-kernel mailing list',
    year: 2000,
    tags: 'Linux, Code',
    themes: ['CRAFT']
}

const buildController = ({
    listQuotes = vi.fn().mockResolvedValue([]),
    addQuote = vi.fn().mockResolvedValue(ok(TORVALDS)),
    deleteQuote = vi.fn().mockResolvedValue(undefined)
} = {}) => ({
    addQuote,
    deleteQuote,
    controller: quotesController({ listQuotes, addQuote, deleteQuote })
})

describe('quotesController', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('list', () => {
        it('should return 200 with the quotes as DTOs', async () => {
            const { controller } = buildController({ listQuotes: vi.fn().mockResolvedValue([aQuote({ id: 5 })]) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({
                message: 'Voici vos citations',
                quotes: [
                    {
                        id: 5,
                        text: "Le seul moyen d'apprendre un nouveau langage de programmation est d'écrire des programmes avec.",
                        author: 'Dennis Ritchie, créateur du langage C',
                        source: 'The C Programming Language',
                        year: 1978,
                        tags: 'C, Langage',
                        themes: ['COMPUTER_SCIENCE'],
                        createdAt: '2026-12-22T10:00:00.000Z'
                    }
                ]
            })
        })

        it('should return 500 and log the error when the quotes cannot be read, without its message', async () => {
            const failure = new Error('connection refused')
            const { controller } = buildController({ listQuotes: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss quotes-controller]', failure)
        })
    })

    describe('add', () => {
        it.each([
            ['a JSON text', JSON.stringify(INPUT)],
            ['an object parsed by Next', INPUT]
        ])('should return 201 with the saved quote for a body sent as %s', async (_label, body) => {
            const { controller, addQuote } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body }, res)

            expect(addQuote).toHaveBeenCalledExactlyOnceWith(INPUT)
            expect(res.status).toHaveBeenCalledWith(201)
            expect(json).toHaveBeenCalledWith({ message: 'Citation ajoutée avec succès', quote: toQuoteDto(TORVALDS) })
        })

        it('should accept a null source, year, tags and themes', async () => {
            const { controller, addQuote } = buildController()
            const { res } = createMockApiResponse()
            const textAndAuthor = { ...INPUT, source: null, year: null, tags: null, themes: null }

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: textAndAuthor }, res)

            expect(addQuote).toHaveBeenCalledExactlyOnceWith(textAndAuthor)
            expect(res.status).toHaveBeenCalledWith(201)
        })

        it('should leave the missing fields to the domain, which names them', async () => {
            const { controller, addQuote } = buildController({
                addQuote: vi.fn().mockResolvedValue(err(invalidQuote('Le texte est obligatoire')))
            })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: '{}' }, res)

            expect(addQuote).toHaveBeenCalledExactlyOnceWith({})
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error: 'Le texte est obligatoire', code: 'invalid-quote' })
        })

        it('should give the use case neither the id nor the date that a client would choose', async () => {
            const { controller, addQuote } = buildController()
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: { ...INPUT, id: 1, createdAt: '1990-01-01' } }, res)

            expect(addQuote).toHaveBeenCalledExactlyOnceWith(INPUT)
        })

        it.each([
            ['an unreadable JSON', '{', 'Le corps de la requête doit être un objet JSON'],
            ['a JSON null', 'null', 'Le corps de la requête doit être un objet JSON'],
            ['no body', undefined, 'Le corps de la requête doit être un objet JSON'],
            ['a text that is not a text', { ...INPUT, text: 42 }, 'Champ invalide : text'],
            ['an author that is not a text', { ...INPUT, author: ['Linus'] }, 'Champ invalide : author'],
            ['a year that is not a number', { ...INPUT, year: '2000' }, 'Champ invalide : year'],
            ['tags that are not a text', { ...INPUT, tags: ['Linux'] }, 'Champ invalide : tags'],
            ['themes that are not a list', { ...INPUT, themes: 'CRAFT' }, 'Champ invalide : themes'],
            ['a theme that is not a text', { ...INPUT, themes: ['CRAFT', 42] }, 'Champ invalide : themes.1']
        ])('should return 400 for %s, without adding any quote', async (_label, body, error) => {
            const { controller, addQuote } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body }, res)

            expect(addQuote).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error, code: 'invalid-request' })
        })

        it('should return 500 and log the error when the quote cannot be saved, without its message', async () => {
            const failure = new Error('connection refused')
            const { controller } = buildController({ addQuote: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: INPUT }, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss quotes-controller]', failure)
        })
    })

    describe('delete', () => {
        it('should delete the quote and return 200', async () => {
            const { controller, deleteQuote } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.delete({ query: { id: '12' } }, res)

            expect(deleteQuote).toHaveBeenCalledExactlyOnceWith(12)
            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({ message: 'Citation supprimée avec succès' })
        })

        it.each([['12abc'], ['0'], ['99999999999'], [undefined], [['1', '2']]])(
            'should return 400 for the invalid id %j, without deleting any quote',
            async (id) => {
                const { controller, deleteQuote } = buildController()
                const { res, json } = createMockApiResponse()

                // @ts-expect-error -- partial request and response mocks
                await controller.delete({ query: { id } }, res)

                expect(deleteQuote).not.toHaveBeenCalled()
                expect(res.status).toHaveBeenCalledWith(400)
                expect(json).toHaveBeenCalledWith({
                    error: 'Identifiant de citation invalide',
                    code: 'invalid-request'
                })
            }
        )

        it('should return 500 and log the error when the deletion fails, without its message', async () => {
            const failure = new Error('connection refused')
            const { controller } = buildController({ deleteQuote: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.delete({ query: { id: '12' } }, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss quotes-controller]', failure)
        })
    })
})
