import { describe, expect, it } from 'vitest'
import { quoteErrorStatus } from '@/src/adapters/api/quote-error-status'

describe('quoteErrorStatus', () => {
    it('should answer invalid-quote with 400', () => {
        expect(quoteErrorStatus['invalid-quote']).toBe(400)
    })
})
