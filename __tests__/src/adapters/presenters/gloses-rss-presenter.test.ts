import { describe, expect, it } from 'vitest'
import { toGlosesRss } from '@/src/adapters/presenters/gloses-rss-presenter'
import { aGlose } from '@/__tests__/fakes/in-memory-glose-repository'

const parse = (xml: string) => new DOMParser().parseFromString(xml, 'application/xml')
const textOf = (parent: ParentNode, selector: string) => parent.querySelector(selector)?.textContent

describe('toGlosesRss', () => {
    it('should start with the XML declaration and describe the channel', () => {
        const xml = toGlosesRss([])

        expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">')).toBe(true)
        const feed = parse(xml)
        expect(textOf(feed, 'channel > title')).toBe('Code Gloss')
        expect(textOf(feed, 'channel > link')).toBe('http://localhost:3000')
        expect(textOf(feed, 'channel > description')).toBe('Glossaire de termes du développement logiciel')
    })

    it('should have no item when there is no glose', () => {
        expect(parse(toGlosesRss([])).querySelectorAll('item')).toHaveLength(0)
    })

    it('should give one item per glose, in order', () => {
        const feed = parse(toGlosesRss([aGlose({ title: 'TDD' }), aGlose({ title: 'Mechanical sympathy' })]))

        expect([...feed.querySelectorAll('item')].map((item) => textOf(item, 'title'))).toEqual([
            'TDD',
            'Mechanical sympathy'
        ])
    })

    it('should give the fields of the glose, markup characters included', () => {
        const glose = aGlose({
            title: 'Map<string, number>',
            description: 'Keys & values',
            tags: 'types, <T>',
            created_at: '2026-11-24T10:00:00.000Z'
        })

        const item = parse(toGlosesRss([glose])).querySelector('item')!

        expect(textOf(item, 'title')).toBe('Map<string, number>')
        expect(textOf(item, 'description')).toBe('Keys & values')
        expect(textOf(item, 'category')).toBe('types, <T>')
        expect(textOf(item, 'pubDate')).toBe('Tue, 24 Nov 2026 10:00:00 GMT')
    })

    it('should leave the publication date out when the glose has none', () => {
        const item = parse(toGlosesRss([aGlose({ created_at: '' })])).querySelector('item')!

        expect(item.querySelector('pubDate')).toBeNull()
        expect(textOf(item, 'title')).toBe('Mechanical sympathy')
    })
})
