import { describe, expect, it } from 'vitest'
import { listGloses } from '@/src/core/usecases/gloses/list-gloses'
import { aGlose, inMemoryGloseRepository } from '@/__tests__/fakes/in-memory-glose-repository'

describe('listGloses', () => {
    it('should return every glose of the repository, in its order', async () => {
        const tdd = aGlose({ id: 1, title: 'TDD' })
        const mechanicalSympathy = aGlose({ id: 2, title: 'Mechanical sympathy' })
        const gloseRepository = inMemoryGloseRepository([tdd, mechanicalSympathy])

        expect(await listGloses({ gloseRepository })()).toEqual([tdd, mechanicalSympathy])
    })

    it('should return an empty list when there is no glose', async () => {
        expect(await listGloses({ gloseRepository: inMemoryGloseRepository() })()).toEqual([])
    })
})
