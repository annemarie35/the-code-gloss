import { httpRequest, HttpError } from '@/src/client/api/http-client'
import { Feed } from '@/src/core/domain/models/Feed'
import type { FeedSubscriptionDto } from '@/src/adapters/presenters/feed-subscription-presenter'

const FEEDS_API_URL = '/api/feeds'

const messageOf = (error: HttpError, fallback: string) =>
    error.kind === 'http' && error.code ? error.message : fallback

export async function getFeedItems(id: number): Promise<FeedResponse> {
    const result = await httpRequest<Feed>(`${FEEDS_API_URL}/${id}/items`, { method: 'GET' })
    if (!result.ok) {
        const error = messageOf(result.error, 'Une erreur est survenue en récupérant le flux')
        const code = result.error.kind === 'http' ? result.error.code : undefined
        return code ? { feed: null, error, code } : { feed: null, error }
    }
    return { feed: result.value, error: null }
}

export async function listFeedSubscriptions(): Promise<FeedSubscriptionsResponse> {
    const result = await httpRequest<{ subscriptions: FeedSubscriptionDto[] }>(FEEDS_API_URL, { method: 'GET' })
    if (!result.ok) {
        return { subscriptions: [], error: messageOf(result.error, 'Une erreur est survenue en récupérant vos flux') }
    }
    return { subscriptions: result.value.subscriptions, error: null }
}

export async function subscribeToFeed(url: string): Promise<SubscribeResponse> {
    const result = await httpRequest<{ subscription: FeedSubscriptionDto }>(FEEDS_API_URL, {
        method: 'POST',
        body: JSON.stringify({ url })
    })
    if (!result.ok) {
        return { subscription: null, error: messageOf(result.error, "Une erreur est survenue dans l'ajout du flux") }
    }
    return { subscription: result.value.subscription, error: null }
}

export async function unsubscribeFromFeed(id: number): Promise<UnsubscribeResponse> {
    const result = await httpRequest(`${FEEDS_API_URL}?id=${id}`, { method: 'DELETE' })
    if (!result.ok) return { error: messageOf(result.error, 'Une erreur est survenue dans la suppression du flux') }
    return { error: null }
}

// code tells the page why a feed cannot be loaded: it decides on it, never on the message
export type FeedResponse = { feed: Feed | null; error: null | string; code?: string }
export type FeedSubscriptionsResponse = { subscriptions: FeedSubscriptionDto[]; error: null | string }
export type SubscribeResponse = { subscription: FeedSubscriptionDto | null; error: null | string }
export type UnsubscribeResponse = { error: null | string }
