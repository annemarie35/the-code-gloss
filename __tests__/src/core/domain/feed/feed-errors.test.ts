import { describe, expect, expectTypeOf, it } from 'vitest'
import {
    feedAlreadySubscribed,
    type FeedError,
    feedNotFound,
    feedUnavailable,
    feedInvalidUrl
} from '@/src/core/domain/feed/feed-errors'

describe('feed errors as values', () => {
    it('invalidUrl should carry the reason the url is refused', () => {
        expect(feedInvalidUrl('URL de flux invalide : x')).toEqual({
            kind: 'invalid-url',
            message: 'URL de flux invalide : x'
        })
    })

    it('alreadySubscribed should name the url already subscribed', () => {
        expect(feedAlreadySubscribed('https://blog.example.com/feed.xml')).toEqual({
            kind: 'already-subscribed',
            message: 'Flux déjà ajouté : https://blog.example.com/feed.xml',
            url: 'https://blog.example.com/feed.xml'
        })
    })

    it('feedNotFound should name the unknown id', () => {
        expect(feedNotFound(42)).toEqual({ kind: 'not-found', message: 'Flux introuvable : 42', id: 42 })
    })

    it('feedUnavailable should name the url and keep the reason for the logs, out of the message', () => {
        const error = feedUnavailable('https://blog.example.com/feed.xml', 'adresse interdite : 10.0.0.1')

        expect(error).toEqual({
            kind: 'unavailable',
            message: 'Flux inaccessible : https://blog.example.com/feed.xml',
            url: 'https://blog.example.com/feed.xml',
            reason: 'adresse interdite : 10.0.0.1'
        })
        expect(error.message).not.toContain('10.0.0.1')
    })

    it('FeedError should list exactly the four kinds of the feeds slice (ADR 003)', () => {
        //TODO Redondant ?
        expectTypeOf<FeedError['kind']>().toEqualTypeOf<
            'invalid-url' | 'already-subscribed' | 'not-found' | 'unavailable'
        >()
    })
})
