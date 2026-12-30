import PageLayout from '@/src/pages/pageLayout'
import { useEffect, useRef, useState } from 'react'
import { getFeedItems, listFeedSubscriptions, subscribeToFeed, unsubscribeFromFeed } from '@/src/client/api/feeds-api'
import type { FeedSubscriptionDto } from '@/src/adapters/presenters/feed-subscription-presenter'
import type { FeedError } from '@/src/core/domain/feed/feed-errors'
import { Feed, FeedItem } from '@/src/core/domain/models/Feed'
import { normalizeFeedUrl } from '@/src/core/domain/feed/FeedSubscription'
import { feedAlreadySubscribed } from '@/src/core/domain/feed/feed-errors'
import GlossQuestion from '@/src/components/gloss-question.tsx'

type LoadedFeed = Feed & { url: string }

const LOAD_ERRORS: Partial<Record<FeedError['kind'], (url: string) => string>> = {
    'not-found': (url) => `Abonnement introuvable : ${url}`,
    unavailable: (url) => `Flux injoignable : ${url}`
}

export default function FeedsPage() {
    const [subscriptions, setSubscriptions] = useState<FeedSubscriptionDto[]>([])
    const [feeds, setFeeds] = useState<LoadedFeed[]>([])
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)
    const [listed, setListed] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        async function loadSubscriptions() {
            const { subscriptions, error } = await listFeedSubscriptions()
            setLoading(false)
            if (error) {
                setError(error)
                return
            }
            setListed(true)
            setSubscriptions(subscriptions)
            subscriptions.forEach(loadFeed)
        }
        loadSubscriptions()
    }, [])

    async function loadFeed({ id, url }: FeedSubscriptionDto) {
        const { feed, error, code } = await getFeedItems(id)

        if (error || !feed) {
            setError(feedLoadError(url, code))
            return
        }
        setFeeds((prev) => {
            if (prev.some((f) => f.url === url)) return prev
            return [...prev, { ...feed, url }]
        })
    }

    async function handleAdd(e: React.FormEvent) {
        e.preventDefault()
        const rawUrl = inputRef.current?.value.trim()
        if (!rawUrl) return
        const url = normalizeFeedUrl(rawUrl)
        setError('')
        if (subscriptions.some((s) => s.url === url)) {
            setError(feedAlreadySubscribed(url).message)
            return
        }
        const { subscription, error } = await subscribeToFeed(url)
        if (error || !subscription) {
            setError(error ?? "Une erreur est survenue dans l'ajout du flux")
            return
        }
        setSubscriptions((prev) => [...prev, subscription])
        if (inputRef.current) inputRef.current.value = ''
        loadFeed(subscription)
    }

    async function handleRemove(subscription: FeedSubscriptionDto) {
        const { error } = await unsubscribeFromFeed(subscription.id)
        if (error) {
            setError(error)
            return
        }
        setSubscriptions((prev) => prev.filter((s) => s.id !== subscription.id))
        setFeeds((prev) => prev.filter((f) => f.url !== subscription.url))
    }

    const subscribedFeeds = feeds.filter((feed) => subscriptions.some((s) => s.url === feed.url))
    const allItems: (FeedItem & { feedTitle: string })[] = subscribedFeeds.flatMap((feed) =>
        feed.items.map((item) => ({ ...item, feedTitle: feed.title }))
    )

    return (
        <div>
            <PageLayout title="Flux RSS importes">
                <GlossQuestion />
                <form onSubmit={handleAdd} className="mb-6 max-w-xl">
                    <label htmlFor="feed-url" className="block mb-1 text-sm">
                        Adresse du flux RSS
                    </label>
                    <div className="flex gap-2">
                        <input
                            ref={inputRef}
                            id="feed-url"
                            type="url"
                            placeholder="https://example.com/feed.xml"
                            required
                            className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-[#C4338E]"
                        />
                        <button
                            type="submit"
                            className="bg-[#D53815] text-white px-4 py-2 rounded text-sm hover:opacity-90"
                        >
                            Ajouter
                        </button>
                    </div>
                </form>

                {subscriptions.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-6">
                        {subscriptions.map((subscription) => (
                            <span
                                key={subscription.id}
                                className="flex items-center gap-1 bg-[#FFECF5] text-[#C4338E] text-xs px-3 py-1 rounded-full"
                            >
                                {subscription.url}
                                <button
                                    onClick={() => handleRemove(subscription)}
                                    className="ml-1 text-[#C4338E] hover:text-[#D53815] font-bold"
                                    aria-label={`Supprimer ${subscription.url}`}
                                >
                                    &times;
                                </button>
                            </span>
                        ))}
                    </div>
                )}

                {loading && <div>Chargement des données en cours</div>}

                {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

                {(listed || subscriptions.length > 0) && (
                    <div className="p-6 bg-gray-100 rounded-lg shadow-md">
                        <h1 className="text-3xl font-bold mb-8 text-center text-gray-800">
                            {subscriptions.length > 0 ? `Feeds (${subscriptions.length})` : 'Feeds'}
                        </h1>

                        {allItems.length === 0 && subscriptions.length > 0 && (
                            <p className="text-center text-gray-600">Chargement des articles...</p>
                        )}

                        {listed && subscriptions.length === 0 && (
                            <p className="text-center text-gray-600">Aucun flux pour le moment</p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {allItems.map((item, i) => (
                                <div
                                    key={i}
                                    className="border border-gray-200 rounded-lg p-4 bg-white flex flex-col gap-2"
                                >
                                    <span className="text-xs text-[#C4338E] font-medium">{item.feedTitle}</span>
                                    <h2 className="font-semibold text-gray-800 text-sm leading-snug">{item.title}</h2>
                                    {item.description && (
                                        <p className="text-gray-500 text-xs line-clamp-3">{item.description}</p>
                                    )}
                                    <div className="mt-auto flex items-center justify-between pt-2">
                                        {item.pubDate && (
                                            <span className="text-xs text-gray-400">
                                                {new Date(item.pubDate).toLocaleDateString('fr-FR')}
                                            </span>
                                        )}
                                        {item.link && (
                                            <a
                                                href={item.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-xs text-[#D53815] hover:underline"
                                            >
                                                Lire &rarr;
                                            </a>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </PageLayout>
        </div>
    )
}

const feedLoadError = (url: string, code?: string) => {
    return LOAD_ERRORS[code as FeedError['kind']]?.(url) ?? `Impossible de charger : ${url}`
}
