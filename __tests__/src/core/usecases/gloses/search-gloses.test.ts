import { describe, expect, it } from 'vitest'
import { searchGloses } from '@/src/core/usecases/gloses/search-gloses'
import { aGlose, inMemoryGloseRepository } from '@/__tests__/fakes/in-memory-glose-repository'

const sympathy = aGlose({
    id: 1,
    title: 'Mechanical sympathy',
    description: 'Write code that works with the hardware.',
    tags: 'performance',
    themes: ['SOFTWARE_ENGINEERING']
})
const tdd = aGlose({
    id: 2,
    title: 'TDD',
    description: 'Write a failing test first.',
    tags: 'tests, red green refactor',
    themes: ['CRAFT']
})
const index = aGlose({
    id: 3,
    title: 'B-tree index',
    description: 'Speeds up reads on a column.',
    tags: 'postgres',
    themes: ['DATABASE', 'CRAFT']
})
const bare = aGlose({ id: 4, title: 'Bare glose', description: 'No tags, no themes.', tags: '', themes: [] })

const search = searchGloses({ gloseRepository: inMemoryGloseRepository([sympathy, tdd, index, bare]) })

describe('searchGloses', () => {
    it('should return every glose without criteria', async () => {
        expect(await search({})).toEqual([sympathy, tdd, index, bare])
    })

    it('should match the query in the title, the description or the tags', async () => {
        expect(await search({ query: 'sympathy' })).toEqual([sympathy])
        expect(await search({ query: 'failing test' })).toEqual([tdd])
        expect(await search({ query: 'postgres' })).toEqual([index])
    })

    it('should ignore the case of the query', async () => {
        expect(await search({ query: 'tDd' })).toEqual([tdd])
    })

    it('should ignore a blank query', async () => {
        expect(await search({ query: '   ' })).toEqual([sympathy, tdd, index, bare])
    })

    it('should keep gloses with at least one of the themes', async () => {
        expect(await search({ themes: ['CRAFT'] })).toEqual([tdd, index])
        expect(await search({ themes: ['DATABASE', 'SOFTWARE_ENGINEERING'] })).toEqual([sympathy, index])
    })

    it('should combine the query and the themes', async () => {
        expect(await search({ query: 'write', themes: ['CRAFT'] })).toEqual([tdd])
    })

    it('should return no glose when nothing matches', async () => {
        expect(await search({ query: 'kubernetes' })).toEqual([])
        expect(await search({ themes: ['OPS'] })).toEqual([])
    })

    it('should search a glose without tags nor themes', async () => {
        expect(await search({ query: 'bare' })).toEqual([bare])
    })
})
