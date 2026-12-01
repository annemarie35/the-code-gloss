import { describe, expect, expectTypeOf, it } from 'vitest'
import {
    feedAlreadySubscribed,
    FeedAlreadySubscribedError,
    type FeedError,
    feedNotFound,
    FeedSubscriptionNotFoundError,
    feedUnavailable,
    FeedUnavailableError,
    InvalidFeedSubscriptionError,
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

// The classes stay until their last user moves to Result (steps 4 to 10 of plans/gestion-erreurs.md)
describe('feed error classes', () => {
    it('InvalidFeedSubscriptionError should carry its message and name', () => {
        const error = new InvalidFeedSubscriptionError('URL de flux invalide : x')

        expect(error).toBeInstanceOf(Error)
        expect(error.name).toBe('InvalidFeedSubscriptionError')
        expect(error.message).toBe('URL de flux invalide : x')
    })

    it('FeedAlreadySubscribedError should name the url already subscribed', () => {
        const error = new FeedAlreadySubscribedError('https://blog.example.com/feed.xml')

        expect(error).toBeInstanceOf(Error)
        expect(error.name).toBe('FeedAlreadySubscribedError')
        expect(error.message).toBe('Flux déjà ajouté : https://blog.example.com/feed.xml')
    })

    it('FeedSubscriptionNotFoundError should name the unknown id', () => {
        const error = new FeedSubscriptionNotFoundError(42)

        expect(error).toBeInstanceOf(Error)
        expect(error.name).toBe('FeedSubscriptionNotFoundError')
        expect(error.message).toBe('Flux introuvable : 42')
    })

    it('FeedUnavailableError should name the url and keep the reason for the logs', () => {
        const error = new FeedUnavailableError('https://blog.example.com/feed.xml', 'adresse interdite : 10.0.0.1')

        expect(error).toBeInstanceOf(Error)
        expect(error.name).toBe('FeedUnavailableError')
        expect(error.message).toBe('Flux inaccessible : https://blog.example.com/feed.xml')
        expect(error.reason).toBe('adresse interdite : 10.0.0.1')
    })
})
