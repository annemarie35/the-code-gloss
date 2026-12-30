import { describe, expect, it } from 'vitest'
import { countLabels } from '@/src/core/domain/tag/count-labels'
import { LabelledItem } from '@/src/core/domain/tag/LabelledItem'

const glose = (tags: string | null, themes: LabelledItem['themes'] = []): LabelledItem => ({
    kind: 'glose',
    tags,
    themes
})
const person = (tags: string | null): LabelledItem => ({ kind: 'person', tags, themes: [] })
const quote = (tags: string | null, themes: LabelledItem['themes'] = []): LabelledItem => ({
    kind: 'quote',
    tags,
    themes
})

describe('countLabels', () => {
    it('should return an empty cloud when there is no item', () => {
        expect(countLabels([])).toEqual({ tags: [], themes: [] })
    })

    it('should count each tag with its number of uses for each kind of item', () => {
        const cloud = countLabels([glose('Design, Testing'), glose('Design'), person('Design'), quote('Testing')])

        expect(cloud.tags).toEqual([
            { name: 'Design', total: 3, gloses: 2, people: 1, quotes: 0 },
            { name: 'Testing', total: 2, gloses: 1, people: 0, quotes: 1 }
        ])
    })

    it('should trim the tags and leave out the empty ones', () => {
        const cloud = countLabels([glose('  Design ,, , Testing  '), person(' '), quote(null)])

        expect(cloud.tags.map(({ name }) => name)).toEqual(['Design', 'Testing'])
    })

    it('should count a tag once for an item that repeats it', () => {
        const cloud = countLabels([glose('Design, Design, design')])

        expect(cloud.tags).toEqual([{ name: 'Design', total: 1, gloses: 1, people: 0, quotes: 0 }])
    })

    it('should count together the tags that differ only by their case', () => {
        const cloud = countLabels([glose('Open source'), person('Open Source'), quote('open source')])

        expect(cloud.tags).toHaveLength(1)
        expect(cloud.tags[0]).toMatchObject({ total: 3, gloses: 1, people: 1, quotes: 1 })
    })

    it('should name a merged tag with its most used spelling', () => {
        const cloud = countLabels([glose('Open source'), glose('Open Source'), person('Open source')])

        expect(cloud.tags[0].name).toBe('Open source')
    })

    it('should name a merged tag with the first spelling in code order when two are used as much', () => {
        const cloud = countLabels([glose('Open source'), person('Open Source')])

        expect(cloud.tags[0].name).toBe('Open Source')
    })

    it('should sort the tags in alphabetical order, whatever their case and accents', () => {
        const cloud = countLabels([glose('testing, Élégance, agile, Design')])

        expect(cloud.tags.map(({ name }) => name)).toEqual(['agile', 'Design', 'Élégance', 'testing'])
    })

    it('should count each theme of the gloses and the quotes', () => {
        const cloud = countLabels([glose('A', ['CRAFT', 'TEST']), glose('A', ['CRAFT']), quote(null, ['CRAFT'])])

        expect(cloud.themes).toEqual([
            { theme: 'CRAFT', total: 3, gloses: 2, people: 0, quotes: 1 },
            { theme: 'TEST', total: 1, gloses: 1, people: 0, quotes: 0 }
        ])
    })

    it('should count a theme once for an item that repeats it', () => {
        const cloud = countLabels([glose('A', ['CRAFT', 'CRAFT'])])

        expect(cloud.themes).toEqual([{ theme: 'CRAFT', total: 1, gloses: 1, people: 0, quotes: 0 }])
    })

    it('should leave out the themes that no item uses', () => {
        const cloud = countLabels([glose('A', ['OPS'])])

        expect(cloud.themes.map(({ theme }) => theme)).toEqual(['OPS'])
    })

    it('should sort the themes in the alphabetical order of their label', () => {
        const cloud = countLabels([glose('A', ['TEST', 'SOFTWARE_ENGINEERING', 'AI', 'COMPUTER_SCIENCE'])])

        expect(cloud.themes.map(({ theme }) => theme)).toEqual([
            'AI',
            'COMPUTER_SCIENCE',
            'SOFTWARE_ENGINEERING',
            'TEST'
        ])
    })
})
