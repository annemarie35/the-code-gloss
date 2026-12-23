import { describe, expect, it } from 'vitest'
import { isReadOnly } from '@/src/infrastructure/http/read-only'

describe('isReadOnly', () => {
    it.each([undefined, '', 'true', '1', 'TRUE', 'flase'])('should be read only when READ_ONLY is %s', (value) => {
        expect(isReadOnly({ READ_ONLY: value })).toBe(true)
    })

    it('should be read only when READ_ONLY is not given', () => {
        expect(isReadOnly({})).toBe(true)
    })

    it('should accept writes only when READ_ONLY is false', () => {
        expect(isReadOnly({ READ_ONLY: 'false' })).toBe(false)
    })
})
