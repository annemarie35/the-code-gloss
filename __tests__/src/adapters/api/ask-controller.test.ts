import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { askController } from '@/src/adapters/api/ask-controller'
import { assistantUnavailable, questionInvalid } from '@/src/core/domain/question/question-errors'
import { err, ok } from '@/src/core/shared/result'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

const ANSWER = 'Your glose "Strangler fig" says to replace legacy code piece by piece.'

const buildController = (askGloses = vi.fn().mockResolvedValue(ok(ANSWER))) => ({
    askGloses,
    controller: askController({ askGloses })
})

describe('askController', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    it.each([
        ['a JSON string', '{"question":"What about legacy code?"}'],
        ['an object parsed by Next', { question: 'What about legacy code?' }]
    ])('should return 200 with the answer to the question sent as %s', async (_label, body) => {
        const { controller, askGloses } = buildController()
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.ask({ body }, res)

        expect(askGloses).toHaveBeenCalledWith('What about legacy code?')
        expect(res.status).toHaveBeenCalledWith(200)
        expect(json).toHaveBeenCalledWith({ answer: ANSWER })
    })

    it.each([
        ['no body', undefined],
        ['invalid JSON', '{"question":'],
        ['no question field', '{"text":"What about TDD?"}'],
        ['a question that is not a string', '{"question":42}']
    ])('should return 400 invalid-request for %s, without asking', async (_label, body) => {
        const { controller, askGloses } = buildController()
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.ask({ body }, res)

        expect(askGloses).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(400)
        expect(json).toHaveBeenCalledWith({ error: 'Le champ question est obligatoire', code: 'invalid-request' })
    })

    it('should return 400 with the message and the code of an invalid question', async () => {
        const { controller } = buildController(
            vi.fn().mockResolvedValue(err(questionInvalid('La question est obligatoire')))
        )
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.ask({ body: '{"question":"  "}' }, res)

        expect(res.status).toHaveBeenCalledWith(400)
        expect(json).toHaveBeenCalledWith({ error: 'La question est obligatoire', code: 'invalid-question' })
    })

    it('should return 502 when the assistant cannot answer, and keep the reason in the logs only', async () => {
        const { controller } = buildController(
            vi.fn().mockResolvedValue(err(assistantUnavailable('529 overloaded_error')))
        )
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.ask({ body: '{"question":"What about TDD?"}' }, res)

        expect(res.status).toHaveBeenCalledWith(502)
        expect(json).toHaveBeenCalledWith({
            error: "L'assistant ne peut pas répondre pour le moment",
            code: 'assistant-unavailable'
        })
        expect(console.warn).toHaveBeenCalledWith(
            "[code-gloss ask-controller] L'assistant ne peut pas répondre pour le moment (529 overloaded_error)"
        )
    })

    it('should return 500 and log the error on an unexpected error, without its message', async () => {
        const failure = new Error('mcp handshake failed')
        const { controller } = buildController(vi.fn().mockRejectedValue(failure))
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await controller.ask({ body: '{"question":"What about TDD?"}' }, res)

        expect(res.status).toHaveBeenCalledWith(500)
        expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
        expect(console.error).toHaveBeenCalledWith('[code-gloss ask-controller]', failure)
    })
})
