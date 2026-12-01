import { httpRequest, HttpError } from '@/src/client/api/http-client'
import { Feed } from '@/src/core/domain/models/Feed'
import type { FeedSubscriptionDto } from '@/src/adapters/presenters/feed-subscription-presenter'

// Relative: called from the browser on the same origin, so it works outside localhost
const FEEDS_API_URL = '/api/feeds'

// The API says what went wrong; only an unreachable server needs a message of our own
const messageOf = (error: HttpError, whenUnreachable: string) =>
    error.kind === 'http' ? error.message : whenUnreachable

export async function getFeedItems(id: number): Promise<FeedResponse> {
    const result = await httpRequest<Feed>(`${FEEDS_API_URL}/${id}/items`, { method: 'GET' })
    if (!result.ok)
        return { feed: null, error: messageOf(result.error, 'Une erreur est survenue en récupérant le flux') }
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

export type FeedResponse = { feed: Feed | null; error: null | string }
export type FeedSubscriptionsResponse = { subscriptions: FeedSubscriptionDto[]; error: null | string }
export type SubscribeResponse = { subscription: FeedSubscriptionDto | null; error: null | string }
export type UnsubscribeResponse = { error: null | string }
