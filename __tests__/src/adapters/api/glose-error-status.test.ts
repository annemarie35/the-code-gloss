import { describe, expect, expectTypeOf, it } from 'vitest'
import { gloseErrorStatus } from '@/src/adapters/api/glose-error-status'
import { GloseError } from '@/src/core/domain/glose/glose-errors'

describe('gloseErrorStatus', () => {
    it('should answer invalid-glose with 400', () => {
        expect(gloseErrorStatus['invalid-glose']).toBe(400)
    })

    it('should give a status to every kind of glose error, and to nothing else', () => {
        expectTypeOf<keyof typeof gloseErrorStatus>().toEqualTypeOf<GloseError['kind']>()
    })
})
