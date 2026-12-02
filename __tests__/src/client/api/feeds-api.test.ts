import { describe, expect, it, vi } from 'vitest'
import { getFeedItems, listFeedSubscriptions, subscribeToFeed, unsubscribeFromFeed } from '@/src/client/api/feeds-api'
import { Feed } from '@/src/core/domain/models/Feed'

const feed: Feed = {
    title: 'Test Feed',
    items: [
        {
            title: 'Article 1',
            description: 'Description 1',
            link: 'https://example.com/1',
            pubDate: 'Mon, 01 Jan 2025 00:00:00 UTC'
        }
    ]
}
const subscription = { id: 1, url: 'https://example.com/feed.xml', createdAt: '2026-11-25T10:00:00.000Z' }

const mockFetchOk = (body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) })
}
const mockApiError = (status: number, error: string, code?: string) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status, json: () => Promise.resolve({ error, code }) })
}
const mockNetworkError = () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('network error'))
}

describe('Feeds API client', () => {
    describe('getFeedItems', () => {
        it('should return the feed of the subscription on success', async () => {
            mockFetchOk(feed)

            const response = await getFeedItems(12)

            expect(response).toEqual({ feed, error: null })
            expect(fetch).toHaveBeenCalledWith(
                '/api/feeds/12/items',
                expect.objectContaining({ method: 'GET', mode: 'cors' })
            )
        })

        it('should return the message of the api when the feed is unavailable', async () => {
            mockApiError(502, 'Flux inaccessible : https://example.com/feed.xml', 'unavailable')

            expect(await getFeedItems(12)).toEqual({
                feed: null,
                error: 'Flux inaccessible : https://example.com/feed.xml',
                code: 'unavailable'
            })
        })

        it('should return the message of the api when the subscription does not exist', async () => {
            mockApiError(404, 'Flux introuvable : 12', 'not-found')

            expect(await getFeedItems(12)).toEqual({ feed: null, error: 'Flux introuvable : 12', code: 'not-found' })
        })

        it('should return an error message on network error', async () => {
            mockNetworkError()

            expect(await getFeedItems(12)).toEqual({
                feed: null,
                error: 'Une erreur est survenue en récupérant le flux'
            })
        })
    })

    describe('listFeedSubscriptions', () => {
        it('should return the saved subscriptions', async () => {
            mockFetchOk({ message: 'Voici vos flux', subscriptions: [subscription] })

            const response = await listFeedSubscriptions()

            expect(response).toEqual({ subscriptions: [subscription], error: null })
            expect(fetch).toHaveBeenCalledWith('/api/feeds', expect.objectContaining({ method: 'GET', mode: 'cors' }))
        })

        // Only the errors of the feeds slice have a code: the others (route guards, proxy pages) are not for the user
        it.each([
            ['a generic server error', 500, { error: 'Erreur interne' }],
            ['a rate limit', 429, { error: 'Too Many Requests' }],
            ['a refused origin', 403, { error: 'Forbidden' }],
            ['an error page that is not json', 502, undefined]
        ])('should return an empty list and its own message for %s', async (_label, status, body) => {
            global.fetch = vi.fn().mockResolvedValue({
                ok: false,
                status,
                json: () => (body ? Promise.resolve(body) : Promise.reject(new SyntaxError('Unexpected token <')))
            })

            expect(await listFeedSubscriptions()).toEqual({
                subscriptions: [],
                error: 'Une erreur est survenue en récupérant vos flux'
            })
        })

        it('should return an empty list and an error message on network error', async () => {
            mockNetworkError()

            expect(await listFeedSubscriptions()).toEqual({
                subscriptions: [],
                error: 'Une erreur est survenue en récupérant vos flux'
            })
        })
    })

    describe('subscribeToFeed', () => {
        it('should post the url and return the created subscription', async () => {
            mockFetchOk({ message: 'Flux ajouté avec succès', subscription })

            const response = await subscribeToFeed('https://example.com/feed.xml')

            expect(response).toEqual({ subscription, error: null })
            expect(fetch).toHaveBeenCalledWith(
                '/api/feeds',
                expect.objectContaining({
                    method: 'POST',
                    mode: 'cors',
                    body: JSON.stringify({ url: 'https://example.com/feed.xml' })
                })
            )
        })

        it('should return the message of the api when the feed is already subscribed', async () => {
            mockApiError(409, 'Flux déjà ajouté : https://example.com/feed.xml', 'already-subscribed')

            expect(await subscribeToFeed('https://example.com/feed.xml')).toEqual({
                subscription: null,
                error: 'Flux déjà ajouté : https://example.com/feed.xml'
            })
        })

        it('should return the message of the api when the url is invalid', async () => {
            mockApiError(400, 'Seules les URLs http et https sont acceptées', 'invalid-url')

            expect(await subscribeToFeed('ftp://example.com')).toEqual({
                subscription: null,
                error: 'Seules les URLs http et https sont acceptées'
            })
        })

        it('should return an error message on network error', async () => {
            mockNetworkError()

            expect(await subscribeToFeed('https://example.com/feed.xml')).toEqual({
                subscription: null,
                error: "Une erreur est survenue dans l'ajout du flux"
            })
        })
    })

    describe('unsubscribeFromFeed', () => {
        it('should delete the subscription by id', async () => {
            mockFetchOk({ message: 'Flux supprimé avec succès' })

            const response = await unsubscribeFromFeed(12)

            expect(response).toEqual({ error: null })
            expect(fetch).toHaveBeenCalledWith(
                '/api/feeds?id=12',
                expect.objectContaining({ method: 'DELETE', mode: 'cors' })
            )
        })

        it('should return the message of the api when the request fails', async () => {
            mockApiError(400, 'Identifiant de flux invalide', 'invalid-request')

            expect(await unsubscribeFromFeed(12)).toEqual({ error: 'Identifiant de flux invalide' })
        })

        it('should return an error message on network error', async () => {
            mockNetworkError()

            expect(await unsubscribeFromFeed(12)).toEqual({
                error: 'Une erreur est survenue dans la suppression du flux'
            })
        })
    })
})
