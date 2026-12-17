import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { revisionSheetController } from '@/src/adapters/api/revision-sheet-controller'
import { gloseNotFound, invalidLanguage } from '@/src/core/domain/revision-sheet/revision-sheet-errors'
import { assistantUnavailable } from '@/src/core/domain/question/question-errors'
import { err, ok } from '@/src/core/shared/result'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

const SHEET = 'Définition en une phrase\nDDD modélise le logiciel au plus près du métier.'

const buildController = (generateRevisionSheet = vi.fn().mockResolvedValue(ok(SHEET))) => ({
    generateRevisionSheet,
    controller: revisionSheetController({ generateRevisionSheet })
})

describe('revisionSheetController', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    it.each([
        ['a JSON string', '{"language":"en"}'],
        ['an object parsed by Next', { language: 'en' }]
    ])('should return 200 with the sheet of the glose, for a body sent as %s', async (_label, body) => {
        const { controller, generateRevisionSheet } = buildController()
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.generate({ query: { id: '7' }, body }, res)

        expect(generateRevisionSheet).toHaveBeenCalledWith({ id: 7, language: 'en' })
        expect(res.status).toHaveBeenCalledWith(200)
        expect(json).toHaveBeenCalledWith({ revisionSheet: SHEET })
    })

    it('should leave the language to the use case when the body asks for none', async () => {
        const { controller, generateRevisionSheet } = buildController()
        const { res } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.generate({ query: { id: '7' }, body: '{}' }, res)

        expect(generateRevisionSheet).toHaveBeenCalledWith({ id: 7, language: undefined })
    })

    it.each([
        ['no id', undefined],
        ['an id that is not a number', 'ddd'],
        ['an id of 0', '0'],
        ['a negative id', '-1'],
        ['several ids', ['1', '2']]
    ])('should return 400 invalid-request for %s, without generating', async (_label, id) => {
        const { controller, generateRevisionSheet } = buildController()
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.generate({ query: { id }, body: '{"language":"fr"}' }, res)

        expect(generateRevisionSheet).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(400)
        expect(json).toHaveBeenCalledWith({ error: 'Identifiant de glose invalide', code: 'invalid-request' })
    })

    it.each([
        ['no body', undefined, 'Le corps de la requête doit être un objet JSON'],
        ['invalid JSON', '{"language":', 'Le corps de la requête doit être un objet JSON'],
        ['a language that is not a string', '{"language":42}', 'Champ invalide : language']
    ])('should return 400 invalid-request for %s, without generating', async (_label, body, message) => {
        const { controller, generateRevisionSheet } = buildController()
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.generate({ query: { id: '7' }, body }, res)

        expect(generateRevisionSheet).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(400)
        expect(json).toHaveBeenCalledWith({ error: message, code: 'invalid-request' })
    })

    it('should return 400 with the message and the code of a language the sheet cannot be written in', async () => {
        const { controller } = buildController(vi.fn().mockResolvedValue(err(invalidLanguage())))
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.generate({ query: { id: '7' }, body: '{"language":"de"}' }, res)

        expect(res.status).toHaveBeenCalledWith(400)
        expect(json).toHaveBeenCalledWith({
            error: 'La langue de la fiche doit être fr ou en',
            code: 'invalid-language'
        })
    })

    it('should return 404 when the glose does not exist', async () => {
        const { controller } = buildController(vi.fn().mockResolvedValue(err(gloseNotFound(42))))
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.generate({ query: { id: '42' }, body: '{}' }, res)

        expect(res.status).toHaveBeenCalledWith(404)
        expect(json).toHaveBeenCalledWith({ error: 'Glose introuvable : 42', code: 'glose-not-found' })
    })

    it('should return 502 when the assistant cannot write the sheet, and keep the reason in the logs only', async () => {
        const { controller } = buildController(
            vi.fn().mockResolvedValue(err(assistantUnavailable('stopped on max_tokens')))
        )
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.generate({ query: { id: '7' }, body: '{}' }, res)

        expect(res.status).toHaveBeenCalledWith(502)
        expect(json).toHaveBeenCalledWith({
            error: "L'assistant ne peut pas répondre pour le moment",
            code: 'assistant-unavailable'
        })
        expect(console.warn).toHaveBeenCalledWith(
            "[code-gloss revision-sheet-controller] L'assistant ne peut pas répondre pour le moment (stopped on max_tokens)"
        )
    })

    it('should return 500 and log the error on an unexpected error, without its message', async () => {
        const failure = new Error('database down')
        const { controller } = buildController(vi.fn().mockRejectedValue(failure))
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.generate({ query: { id: '7' }, body: '{}' }, res)

        expect(res.status).toHaveBeenCalledWith(500)
        expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
        expect(console.error).toHaveBeenCalledWith('[code-gloss revision-sheet-controller]', failure)
    })
})
