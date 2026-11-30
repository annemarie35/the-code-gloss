import { describe, expect, it } from 'vitest'
import {
    MAX_DESCRIPTION_LENGTH,
    MAX_TITLE_LENGTH,
    toFeedItemDto,
    toFeedTitle,
    toPlainText
} from '@/src/adapters/presenters/feed-item-presenter'

const anItem = (overrides = {}) => ({
    title: 'A title',
    description: 'A description',
    link: 'https://a.example.com/1',
    pubDate: '2026-11-24',
    ...overrides
})

describe('toPlainText', () => {
    it('should remove the tags and keep the text between them', () => {
        expect(toPlainText('<p>Hello <a href="https://x.example.com"><u>world</u></a></p><p>again</p>')).toBe(
            'Hello world again'
        )
    })

    it('should drop scripts, styles and comments with their content', () => {
        expect(toPlainText('a<script>alert(1)</script>b<style>p{}</style>c<!-- hidden -->d')).toBe('a b c d')
    })

    it('should decode named and numeric entities', () => {
        expect(toPlainText('I&#x2019;m &amp; &lt;b&gt; &quot;q&quot; &#36;7&nbsp;now')).toBe('I’m & <b> "q" $7 now')
    })

    it('should decode entities only once', () => {
        expect(toPlainText('&amp;lt;script&amp;gt;')).toBe('&lt;script&gt;')
    })

    it('should collapse whitespace', () => {
        expect(toPlainText('  one\n\n\ttwo   three ')).toBe('one two three')
    })
})

describe('toFeedItemDto', () => {
    it('should keep a short item as plain text', () => {
        expect(toFeedItemDto(anItem({ title: '<b>Bold</b> title', description: '<p>Short</p>' }))).toEqual(
            anItem({ title: 'Bold title', description: 'Short' })
        )
    })

    it('should truncate a long description and mark the cut', () => {
        const description = toFeedItemDto(anItem({ description: `<p>${'word '.repeat(1_000)}</p>` })).description

        expect(description).toHaveLength(MAX_DESCRIPTION_LENGTH)
        expect(description.endsWith('…')).toBe(true)
    })

    it('should truncate a long title', () => {
        expect(toFeedItemDto(anItem({ title: 'x'.repeat(1_000) })).title).toHaveLength(MAX_TITLE_LENGTH)
    })

    it('should count characters, not UTF-16 units, so no emoji is cut in half', () => {
        const description = toFeedItemDto(anItem({ description: '😀'.repeat(1_000) })).description

        expect(Array.from(description)).toHaveLength(MAX_DESCRIPTION_LENGTH)
        expect(description).toBe(`${'😀'.repeat(MAX_DESCRIPTION_LENGTH - 1)}…`)
    })
})

describe('toFeedTitle', () => {
    it('should return the feed title as short plain text', () => {
        expect(toFeedTitle('<b>A</b> blog &amp; more')).toBe('A blog & more')
        expect(Array.from(toFeedTitle('x'.repeat(1_000)))).toHaveLength(MAX_TITLE_LENGTH)
    })
})
