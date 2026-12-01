import { describe, expect, it } from 'vitest'
import { createFeedSubscription, normalizeFeedUrl } from '@/src/core/domain/feed/FeedSubscription'
import { feedInvalidUrl } from '@/src/core/domain/feed/feed-errors'
import { err, ok } from '@/src/core/shared/result'

describe('createFeedSubscription', () => {
    const now = new Date('2026-11-25T10:00:00.000Z')

    it('should create a subscription with the url and the creation date', () => {
        expect(createFeedSubscription('https://blog.example.com/feed.xml', now)).toEqual(
            ok({ url: 'https://blog.example.com/feed.xml', createdAt: now })
        )
    })

    it('should accept an http url', () => {
        expect(createFeedSubscription('http://blog.example.com/rss', now)).toEqual(
            ok({ url: 'http://blog.example.com/rss', createdAt: now })
        )
    })

    it('should trim the url', () => {
        expect(createFeedSubscription('  https://blog.example.com/feed.xml \n', now)).toEqual(
            ok({ url: 'https://blog.example.com/feed.xml', createdAt: now })
        )
    })

    it.each([[''], ['   ']])('should refuse an empty url (%j)', (url) => {
        expect(createFeedSubscription(url, now)).toEqual(err(feedInvalidUrl("L'URL du flux est obligatoire")))
    })

    it('should refuse something that is not an url', () => {
        expect(createFeedSubscription('not an url', now)).toEqual(
            err(feedInvalidUrl('URL de flux invalide : not an url'))
        )
    })

    it.each([['ftp://example.com/feed.xml'], ['file:///etc/passwd'], ['javascript:alert(1)']])(
        'should refuse a non http(s) url (%s)',
        (url) => {
            expect(createFeedSubscription(url, now)).toEqual(
                err(feedInvalidUrl('Seules les URLs http et https sont acceptées'))
            )
        }
    )

    it('should refuse an url longer than 500 characters', () => {
        const url = `https://example.com/${'a'.repeat(481)}`

        expect(createFeedSubscription(url, now)).toEqual(
            err(feedInvalidUrl("L'URL du flux ne doit pas dépasser 500 caractères"))
        )
    })

    it('should accept an url of exactly 500 characters', () => {
        const url = `https://example.com/${'a'.repeat(480)}`

        const result = createFeedSubscription(url, now)

        expect(result.ok && result.value.url).toHaveLength(500)
    })

    it('should normalize the url so that equivalent urls are stored the same way', () => {
        expect(createFeedSubscription('HTTPS://Blog.Example.com:443', now)).toEqual(
            ok({ url: 'https://blog.example.com/', createdAt: now })
        )
    })
})

describe('normalizeFeedUrl', () => {
    it('should lowercase the scheme and the host, drop the default port and add the root path', () => {
        expect(normalizeFeedUrl(' HTTPS://Blog.Example.com:443 ')).toBe('https://blog.example.com/')
    })

    it('should keep the path as it is', () => {
        expect(normalizeFeedUrl('https://example.com/Feed.xml')).toBe('https://example.com/Feed.xml')
    })

    it('should return the trimmed input when it is not an url', () => {
        expect(normalizeFeedUrl(' not an url ')).toBe('not an url')
    })
})
