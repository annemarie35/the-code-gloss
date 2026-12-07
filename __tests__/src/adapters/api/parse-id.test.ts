import { describe, expect, it } from 'vitest'
import { parseId } from '@/src/adapters/api/parse-id'

const LARGEST_POSTGRES_INTEGER = 2147483647

describe('parseId', () => {
    it.each([
        ['1', 1],
        ['345', 345],
        [String(LARGEST_POSTGRES_INTEGER), LARGEST_POSTGRES_INTEGER]
    ])('should read the id %j', (raw, id) => {
        expect(parseId(raw)).toBe(id)
    })

    it.each([
        ['letters', 'abc'],
        ['letters after the digits', '12abc'],
        ['zero', '0'],
        ['a leading zero', '01'],
        ['a negative number', '-1'],
        ['a decimal number', '1.5'],
        ['an exponent', '1e3'],
        ['spaces around the number', ' 1 '],
        ['an empty text', ''],
        ['a number too large for a Postgres integer', String(LARGEST_POSTGRES_INTEGER + 1)],
        ['a missing parameter', undefined],
        ['a repeated parameter', ['1', '2']]
    ])('should refuse %s', (_label, raw) => {
        expect(parseId(raw)).toBeNull()
    })
})
