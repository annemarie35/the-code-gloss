import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { httpRequest, messageOf } from '@/src/client/api/http-client'
import { err, ok } from '@/src/core/shared/result'

const mockResponse = (status: number, json: () => Promise<unknown>) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: status >= 200 && status < 300, status, json })
}
const mockJson = (status: number, body: unknown) => mockResponse(status, () => Promise.resolve(body))

describe('httpRequest', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    it('should send the method and the body, and give back the json of a success', async () => {
        mockJson(201, { subscription: { id: 1 } })

        const result = await httpRequest('/api/feeds', { method: 'POST', body: '{"url":"https://a.example.com"}' })

        expect(result).toEqual(ok({ subscription: { id: 1 } }))
        expect(fetch).toHaveBeenCalledWith(
            '/api/feeds',
            expect.objectContaining({ method: 'POST', mode: 'cors', body: '{"url":"https://a.example.com"}' })
        )
    })

    it('should give back the message and the code of an api error', async () => {
        mockJson(409, { error: 'Flux déjà ajouté : https://a.example.com/', code: 'already-subscribed' })

        expect(await httpRequest('/api/feeds', { method: 'POST' })).toEqual(
            err({
                kind: 'http',
                status: 409,
                code: 'already-subscribed',
                message: 'Flux déjà ajouté : https://a.example.com/'
            })
        )
    })

    it('should give back the message of an api error without code', async () => {
        mockJson(500, { error: 'Erreur interne' })

        expect(await httpRequest('/api/feeds', { method: 'GET' })).toEqual(
            err({ kind: 'http', status: 500, message: 'Erreur interne' })
        )
    })

    it.each([
        ['a body that is not json', () => Promise.reject(new SyntaxError('Unexpected token <'))],
        ['a body without error message', () => Promise.resolve({ code: 42 })],
        ['a json null body', () => Promise.resolve(null)]
    ])('should name the status of an error with %s', async (_label, json) => {
        mockResponse(502, json)

        expect(await httpRequest('/api/feeds/1/items', { method: 'GET' })).toEqual(
            err({ kind: 'http', status: 502, message: 'Erreur HTTP 502' })
        )
    })

    it('should refuse a success whose body cannot be read', async () => {
        mockResponse(200, () => Promise.reject(new SyntaxError('Unexpected end of JSON input')))

        expect(await httpRequest('/api/feeds', { method: 'GET' })).toEqual(
            err({ kind: 'http', status: 200, message: 'Réponse illisible du serveur' })
        )
    })

    it('should say when the server cannot be reached', async () => {
        global.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))

        expect(await httpRequest('/api/feeds', { method: 'GET' })).toEqual(err({ kind: 'network' }))
    })

    describe('logs', () => {
        it('should log the cause when the server cannot be reached', async () => {
            const failure = new TypeError('Failed to fetch')
            global.fetch = vi.fn().mockRejectedValue(failure)

            await httpRequest('/api/gloses', { method: 'GET' })

            expect(console.error).toHaveBeenCalledExactlyOnceWith('[code-gloss http-client] GET /api/gloses', failure)
        })

        it('should log the cause when the body of a success cannot be read', async () => {
            const failure = new SyntaxError('Unexpected end of JSON input')
            mockResponse(200, () => Promise.reject(failure))

            await httpRequest('/api/gloses', { method: 'GET' })

            expect(console.error).toHaveBeenCalledExactlyOnceWith('[code-gloss http-client] GET /api/gloses', failure)
        })

        it('should log a server error', async () => {
            mockJson(500, { error: 'Erreur interne' })

            await httpRequest('/api/gloses', { method: 'GET' })

            expect(console.error).toHaveBeenCalledExactlyOnceWith('[code-gloss http-client] GET /api/gloses', {
                kind: 'http',
                status: 500,
                message: 'Erreur interne'
            })
        })

        it.each([
            ['a success', 200, { gloses: [] }],
            ['an expected error', 429, { error: 'Trop de lectures', code: 'too-many-reads' }]
        ])('should log nothing for %s', async (_label, status, body) => {
            mockJson(status, body)

            await httpRequest('/api/gloses', { method: 'GET' })

            expect(console.error).not.toHaveBeenCalled()
        })
    })
})

describe('messageOf', () => {
    it('should give the message of the api for an error with a code', () => {
        const error = { kind: 'http', status: 429, code: 'too-many-reads', message: 'Trop de lectures' } as const

        expect(messageOf(error, 'Une erreur est survenue')).toBe('Trop de lectures')
    })

    it.each([
        ['an error without a code', { kind: 'http', status: 500, message: 'Erreur interne' } as const],
        ['a network error', { kind: 'network' } as const]
    ])('should give the fallback for %s', (_label, error) => {
        expect(messageOf(error, 'Une erreur est survenue')).toBe('Une erreur est survenue')
    })
})
