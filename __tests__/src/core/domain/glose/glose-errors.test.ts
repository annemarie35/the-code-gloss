import { describe, expect, it } from 'vitest'
import { invalidGlose } from '@/src/core/domain/glose/glose-errors'

describe('glose errors as values', () => {
    it('invalidGlose should carry the reason the glose is refused', () => {
        expect(invalidGlose('Le titre est obligatoire')).toEqual({
            kind: 'invalid-glose',
            message: 'Le titre est obligatoire'
        })
    })
})
