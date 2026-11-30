import { FeedItem } from '@/src/core/domain/models/Feed'

// Feed content is written by a third party and goes into an agent's context: keep it short and inert
export const MAX_TITLE_LENGTH = 200
export const MAX_DESCRIPTION_LENGTH = 500
export const MAX_LINK_LENGTH = 500
export const MAX_PUB_DATE_LENGTH = 64

const NAMED_ENTITIES: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' '
}

const decodeEntity = (entity: string, name: string): string => {
    const lower = name.toLowerCase()
    const codePoint = lower.startsWith('#x')
        ? parseInt(lower.slice(2), 16)
        : lower.startsWith('#')
          ? parseInt(lower.slice(1), 10)
          : undefined
    if (codePoint === undefined) return NAMED_ENTITIES[lower] ?? entity
    return Number.isInteger(codePoint) && codePoint > 0 && codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : entity
}

export const toPlainText = (html: string): string =>
    html
        .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<[^>]*>/g, ' ')
        // One pass, after the tags are gone: a decoded "&lt;b&gt;" stays text and "&amp;lt;" is not decoded twice
        .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, decodeEntity)
        .replace(/\s+/g, ' ')
        .trim()

const truncate = (text: string, max: number): string => {
    const characters = Array.from(text)
    return characters.length <= max ? text : `${characters.slice(0, max - 1).join('')}…`
}

// A link can carry any text up to the feed size limit: keep it only as a short http(s) url, never cut it
const safeLink = (link: string): string => {
    try {
        const url = new URL(link.trim())
        const isWeb = url.protocol === 'http:' || url.protocol === 'https:'
        return isWeb && url.href.length <= MAX_LINK_LENGTH ? url.href : ''
    } catch {
        return ''
    }
}

export const toFeedItemDto = (item: FeedItem): FeedItem => ({
    title: truncate(toPlainText(item.title), MAX_TITLE_LENGTH),
    description: truncate(toPlainText(item.description), MAX_DESCRIPTION_LENGTH),
    link: safeLink(item.link),
    pubDate: truncate(toPlainText(item.pubDate), MAX_PUB_DATE_LENGTH)
})

export const toFeedTitle = (title: string): string => truncate(toPlainText(title), MAX_TITLE_LENGTH)
