import { describe, expectTypeOf, it } from 'vitest'
import { GloseReader } from '@/src/core/ports/glose-reader'
import { GloseComplete } from '@/src/core/domain/models/Glose'
import { inMemoryGloseReader } from '@/__tests__/fakes/in-memory-glose-reader'

describe('GloseReader', () => {
    it('should read every glose', () => {
        expectTypeOf<GloseReader['findAll']>().parameters.toEqualTypeOf<[]>()
        expectTypeOf<GloseReader['findAll']>().returns.resolves.toEqualTypeOf<GloseComplete[]>()
    })

    it('should be implemented by the in-memory fake', () => {
        expectTypeOf(inMemoryGloseReader).returns.toEqualTypeOf<GloseReader>()
    })
})
