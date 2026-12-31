export const MEDIA_TYPES = ['ARTICLE', 'VIDEO', 'PODCAST', 'OTHER'] as const
export type MediaType = (typeof MEDIA_TYPES)[number]

const LABELS = {
    ARTICLE: 'Article',
    VIDEO: 'Video',
    PODCAST: 'Podcast',
    OTHER: 'Other'
} as const satisfies Record<MediaType, string>

export const mediaTypeLabel = (mediaType: MediaType): string => LABELS[mediaType]

export const isMediaType = (value: unknown): value is MediaType =>
    typeof value === 'string' && (MEDIA_TYPES as readonly string[]).includes(value)
