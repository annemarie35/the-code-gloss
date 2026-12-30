import { describe, expect, it } from 'vitest'
import { labelsToShow } from '@/src/core/domain/tag/labels-to-show'
import { TagCloud } from '@/src/core/domain/tag/TagCloud'

const cloud: TagCloud = {
    tags: [
        { name: 'Agile', total: 3, gloses: 2, people: 1, quotes: 0 },
        { name: 'Testing', total: 1, gloses: 1, people: 0, quotes: 0 }
    ],
    themes: [
        { theme: 'CRAFT', total: 5, gloses: 4, people: 0, quotes: 1 },
        { theme: 'SOFTWARE_ENGINEERING', total: 2, gloses: 2, people: 0, quotes: 0 }
    ]
}

describe('labelsToShow', () => {
    it('should show only the tags with the tags filter', () => {
        expect(labelsToShow(cloud, 'tags')).toEqual([
            { kind: 'tag', label: 'Agile', total: 3, gloses: 2, people: 1, quotes: 0 },
            { kind: 'tag', label: 'Testing', total: 1, gloses: 1, people: 0, quotes: 0 }
        ])
    })

    it('should show only the themes, by their label, with the themes filter', () => {
        expect(labelsToShow(cloud, 'themes')).toEqual([
            { kind: 'theme', label: 'CRAFT', total: 5, gloses: 4, people: 0, quotes: 1 },
            { kind: 'theme', label: 'SOFTWARE ENGINEERING', total: 2, gloses: 2, people: 0, quotes: 0 }
        ])
    })

    it('should mix the tags and the themes in alphabetical order with the all filter', () => {
        expect(labelsToShow(cloud, 'all').map(({ kind, label }) => `${kind}:${label}`)).toEqual([
            'tag:Agile',
            'theme:CRAFT',
            'theme:SOFTWARE ENGINEERING',
            'tag:Testing'
        ])
    })

    it('should show nothing for an empty cloud', () => {
        expect(labelsToShow({ tags: [], themes: [] }, 'all')).toEqual([])
    })
})
