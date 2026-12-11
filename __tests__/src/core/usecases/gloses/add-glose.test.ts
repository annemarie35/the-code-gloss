import { describe, expect, it } from 'vitest'
import { addGlose } from '@/src/core/usecases/gloses/add-glose'
import { invalidGlose } from '@/src/core/domain/glose/glose-errors'
import { err, ok } from '@/src/core/shared/result'
import { aGlose, inMemoryGloseRepository } from '@/__tests__/fakes/in-memory-glose-repository'
import { fixedClock } from '@/__tests__/fakes/fixed-clock'

describe('addGlose', () => {
    const now = new Date('2026-12-03T10:00:00.000Z')
    const input = {
        title: ' TDD ',
        description: 'Write a failing test first.',
        tags: 'tests',
        themes: ['CRAFT', 'TEST']
    }

    it('should save the glose with the date of the clock and return it with its id', async () => {
        const existing = aGlose({ id: 4 })
        const gloseRepository = inMemoryGloseRepository([existing])
        const add = addGlose({ gloseRepository, clock: fixedClock(now) })

        const glose = {
            id: 5,
            title: 'TDD',
            description: 'Write a failing test first.',
            tags: 'tests',
            themes: ['CRAFT', 'TEST'],
            created_at: '2026-12-03T10:00:00.000Z',
            introduction_year: null
        }

        expect(await add(input)).toEqual(ok(glose))
        expect(gloseRepository.gloses).toEqual([existing, glose])
    })

    it('should save the year the concept was introduced', async () => {
        const gloseRepository = inMemoryGloseRepository()
        const add = addGlose({ gloseRepository, clock: fixedClock(now) })

        await add({ ...input, introductionYear: 2002 })

        expect(gloseRepository.gloses).toEqual([expect.objectContaining({ title: 'TDD', introduction_year: 2002 })])
    })

    it('should not save an invalid glose', async () => {
        const existing = aGlose({ id: 4 })
        const gloseRepository = inMemoryGloseRepository([existing])
        const add = addGlose({ gloseRepository, clock: fixedClock(now) })

        expect(await add({ ...input, title: '' })).toEqual(err(invalidGlose('Le titre est obligatoire')))
        expect(gloseRepository.gloses).toEqual([existing])
    })
})
