import { describe, expectTypeOf, it } from 'vitest'
import { GloseRepository } from '@/src/core/ports/glose-repository'
import { GloseComplete } from '@/src/core/domain/models/Glose'
import { pgGloseRepository } from '@/src/infrastructure/postgres/pg-glose-repository'
import { inMemoryGloseRepository } from '@/__tests__/fakes/in-memory-glose-repository'

describe('GloseRepository', () => {
    it('should read every glose', () => {
        expectTypeOf<GloseRepository['findAll']>().parameters.toEqualTypeOf<[]>()
        expectTypeOf<GloseRepository['findAll']>().returns.resolves.toEqualTypeOf<GloseComplete[]>()
    })

    it('should be implemented by the postgres repository and the in-memory fake', () => {
        expectTypeOf(pgGloseRepository).returns.toEqualTypeOf<GloseRepository>()
        expectTypeOf(inMemoryGloseRepository).returns.toEqualTypeOf<GloseRepository>()
    })
})
