import { describe, expect, it } from 'vitest'
import { invalidQuote } from '@/src/core/domain/quote/quote-errors'

describe('quote errors', () => {
    it('should build an invalid quote error with its message', () => {
        expect(invalidQuote('Le texte est obligatoire')).toEqual({
            kind: 'invalid-quote',
            message: 'Le texte est obligatoire'
        })
    })
})
