import type { NextApiRequest, NextApiResponse } from 'next'
import { PersistedFeedSubscription } from '@/src/core/domain/feed/FeedSubscription'
import {
    FeedAlreadySubscribed,
    FeedError,
    FeedInvalidUrl,
    FeedNotFound,
    FeedUnavailable
} from '@/src/core/domain/feed/feed-errors'
import { Feed } from '@/src/core/domain/models/Feed'
import { Result } from '@/src/core/shared/result'
import { toFeedSubscriptionDto } from '@/src/adapters/presenters/feed-subscription-presenter'
import { feedErrorStatus } from '@/src/adapters/api/feed-error-status'

type Deps = {
    subscribeToFeed: (url: string) => Promise<Result<PersistedFeedSubscription, FeedInvalidUrl | FeedAlreadySubscribed>>
    listFeedSubscriptions: () => Promise<PersistedFeedSubscription[]>
    unsubscribeFromFeed: (id: number) => Promise<void>
    readFeed: (id: number) => Promise<Result<Feed, FeedNotFound | FeedUnavailable>>
}

const LOG_PREFIX = '[code-gloss api]'

export const feedsController = ({ subscribeToFeed, listFeedSubscriptions, unsubscribeFromFeed, readFeed }: Deps) => ({
    list: (_req: NextApiRequest, res: NextApiResponse) =>
        orInternalError(res, async () => {
            const subscriptions = await listFeedSubscriptions()
            return res
                .status(200)
                .json({ message: 'Voici vos flux', subscriptions: subscriptions.map(toFeedSubscriptionDto) })
        }),

    subscribe: (req: NextApiRequest, res: NextApiResponse) => {
        const url = parseSubscribeInput(req.body)
        if (url === null) return invalidRequest(res, 'Le champ url est obligatoire')
        return orInternalError(res, async () => {
            const result = await subscribeToFeed(url)
            if (!result.ok) return feedError(res, result.error)
            return res
                .status(201)
                .json({ message: 'Flux ajouté avec succès', subscription: toFeedSubscriptionDto(result.value) })
        })
    },

    unsubscribe: (req: NextApiRequest, res: NextApiResponse) => {
        const id = parseId(req.query.id)
        if (id === null) return invalidRequest(res, 'Identifiant de flux invalide')
        return orInternalError(res, async () => {
            await unsubscribeFromFeed(id)
            return res.status(200).json({ message: 'Flux supprimé avec succès' })
        })
    },

    items: (req: NextApiRequest, res: NextApiResponse) => {
        const id = parseId(req.query.id)
        if (id === null) return invalidRequest(res, 'Identifiant de flux invalide')
        return orInternalError(res, async () => {
            const result = await readFeed(id)
            if (!result.ok) return feedError(res, result.error)
            return res.status(200).json(result.value)
        })
    }
})

const invalidRequest = (res: NextApiResponse, error: string) => res.status(400).json({ error, code: 'invalid-request' })

const feedError = (res: NextApiResponse, error: FeedError) => {
    // The reason (blocked address, timeout...) stays on the server: it would help probe the network
    if (error.kind === 'unavailable') console.warn(`${LOG_PREFIX} ${error.message} (${error.reason})`)
    return res.status(feedErrorStatus[error.kind]).json({ error: error.message, code: error.kind })
}

// Only the exceptional is left to catch (database down, bug): log it, never expose its message
const orInternalError = async (res: NextApiResponse, run: () => Promise<void>) => {
    try {
        return await run()
    } catch (error) {
        console.error(LOG_PREFIX, error)
        return res.status(500).json({ error: 'Erreur interne' })
    }
}

const parseSubscribeInput = (body: unknown): string | null => {
    let data: unknown = body
    if (typeof body === 'string') {
        try {
            data = JSON.parse(body)
        } catch {
            return null
        }
    }
    if (typeof data !== 'object' || data === null) return null
    const { url } = data as { url?: unknown }
    return typeof url === 'string' ? url : null
}

const parseId = (raw: string | string[] | undefined): number | null => {
    if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null
    return Number(raw)
}
