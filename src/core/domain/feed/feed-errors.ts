export type FeedInvalidUrl = { readonly kind: 'invalid-url'; readonly message: string }
export type FeedAlreadySubscribed = {
    readonly kind: 'already-subscribed'
    readonly message: string
    readonly url: string
}
export type FeedNotFound = { readonly kind: 'not-found'; readonly message: string; readonly id: number }
export type FeedUnavailable = {
    readonly kind: 'unavailable'
    readonly message: string
    readonly url: string
    readonly reason: string
}
export type FeedError = FeedInvalidUrl | FeedAlreadySubscribed | FeedNotFound | FeedUnavailable

export const feedInvalidUrl = (message: string): FeedInvalidUrl => ({ kind: 'invalid-url', message })

export const feedAlreadySubscribed = (url: string): FeedAlreadySubscribed => ({
    kind: 'already-subscribed',
    message: `Flux déjà ajouté : ${url}`,
    url
})

export const feedNotFound = (id: number): FeedNotFound => ({
    kind: 'not-found',
    message: `Flux introuvable : ${id}`,
    id
})

export const feedUnavailable = (url: string, reason: string): FeedUnavailable => ({
    kind: 'unavailable',
    message: `Flux inaccessible : ${url}`,
    url,
    reason
})
