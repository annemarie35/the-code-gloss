import { describe, expect, it } from 'vitest'
import * as z from 'zod/v4'
import { ENGLISH_BODY_MESSAGES, parseBody } from '@/src/adapters/api/parse-body'
import { err, ok } from '@/src/core/shared/result'

const schema = z.object({
    name: z.string(),
    year: z.number().nullish(),
    address: z.object({ city: z.string() }).optional()
})

const invalidRequest = (message: string) => err({ kind: 'invalid-request', message })

describe('parseBody', () => {
    it.each([
        ['a JSON text', '{"name":"Ada","year":1815}'],
        ['an object already parsed by Next', { name: 'Ada', year: 1815 }]
    ])('should read %s', (_label, body) => {
        expect(parseBody(schema, body)).toEqual(ok({ name: 'Ada', year: 1815 }))
    })

    it('should leave out the fields that the schema does not know', () => {
        expect(parseBody(schema, { name: 'Ada', id: 12 })).toEqual(ok({ name: 'Ada' }))
    })

    it.each([
        ['an unreadable JSON', '{"name":'],
        ['an empty text', ''],
        ['a JSON null', 'null'],
        ['a JSON array', '[{"name":"Ada"}]'],
        ['a JSON number', '42'],
        ['a JSON text in a text', '"Ada"'],
        ['an array', [{ name: 'Ada' }]],
        ['null', null],
        ['no body', undefined]
    ])('should refuse %s, which is not a JSON object', (_label, body) => {
        expect(parseBody(schema, body)).toEqual(invalidRequest('Le corps de la requête doit être un objet JSON'))
    })

    it.each([
        ['a field of the wrong type', { name: 'Ada', year: '1815' }, 'Champ invalide : year'],
        ['a missing field', { year: 1815 }, 'Champ invalide : name'],
        ['a nested field', { name: 'Ada', address: { city: 42 } }, 'Champ invalide : address.city'],
        ['the first of several fields', { name: 42, year: '1815' }, 'Champ invalide : name']
    ])('should name %s, without the text of zod', (_label, body, message) => {
        expect(parseBody(schema, body)).toEqual(invalidRequest(message))
    })

    it.each([
        ['a body that is not a JSON object', '[]', 'The body of the request must be a JSON object'],
        ['a field of the wrong type', { name: 'Ada', year: '1815' }, 'Invalid field: year']
    ])('should name %s in English when asked', (_label, body, message) => {
        expect(parseBody(schema, body, ENGLISH_BODY_MESSAGES)).toEqual(invalidRequest(message))
    })
})
