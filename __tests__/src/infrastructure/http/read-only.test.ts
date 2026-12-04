import { describe, expect, it } from 'vitest'
import { isReadOnly } from '@/src/infrastructure/http/read-only'

describe('isReadOnly', () => {
    it('should be read only when READ_ONLY is true', () => {
        expect(isReadOnly({ READ_ONLY: 'true' })).toBe(true)
    })

    it.each([undefined, '', 'false', '1', 'TRUE'])('should accept writes when READ_ONLY is %s', (value) => {
        expect(isReadOnly({ READ_ONLY: value })).toBe(false)
    })
})
