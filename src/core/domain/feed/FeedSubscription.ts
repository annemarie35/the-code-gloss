import { feedInvalidUrl, FeedInvalidUrl } from './feed-errors'
import { err, ok, Result } from '@/src/core/shared/result'

export type FeedSubscription = {
    id?: number
    url: string
    createdAt: Date
}

export type PersistedFeedSubscription = FeedSubscription & { id: number }

const MAX_URL_LENGTH = 500
const ALLOWED_PROTOCOLS = ['http:', 'https:']

export const normalizeFeedUrl = (rawUrl: string): string => {
    const url = rawUrl.trim()
    try {
        return new URL(url).href
    } catch {
        return url
    }
}

export const createFeedSubscription = (rawUrl: string, now: Date): Result<FeedSubscription, FeedInvalidUrl> => {
    const trimmed = rawUrl.trim()
    if (!trimmed) return err(feedInvalidUrl("L'URL du flux est obligatoire"))

    let parsed: URL
    try {
        parsed = new URL(trimmed)
    } catch {
        return err(feedInvalidUrl(`URL de flux invalide : ${trimmed}`))
    }
    if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) {
        return err(feedInvalidUrl('Seules les URLs http et https sont acceptées'))
    }

    const url = parsed.href
    if (url.length > MAX_URL_LENGTH) {
        return err(feedInvalidUrl(`L'URL du flux ne doit pas dépasser ${MAX_URL_LENGTH} caractères`))
    }

    return ok({ url, createdAt: now })
}
