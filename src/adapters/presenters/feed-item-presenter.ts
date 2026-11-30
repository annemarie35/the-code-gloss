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

const stripTags = (html: string): string =>
    html
        .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<[^>]*>/g, ' ')

const decodeEntities = (text: string): string => text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, decodeEntity)

// parseFeed returns the raw text between the XML tags: outside CDATA (WordPress RSS, Atom type="html"),
// the HTML arrives escaped once, so its tags only show up after decoding. Strip, decode once, strip again:
// "&amp;lt;" is still decoded only once, and a literal "<b>" written as text is dropped like a tag
export const toPlainText = (html: string): string =>
    stripTags(decodeEntities(stripTags(html)))
        .replace(/\s+/g, ' ')
        .trim()

const truncate = (text: string, max: number): string => {
    const characters = Array.from(text)
    return characters.length <= max ? text : `${characters.slice(0, max - 1).join('')}…`
}

// A link can carry any text up to the feed size limit: keep it only as a short http(s) url, never cut it.
// Outside CDATA, the & of a query string is written &amp;: decode once, or "amp;utm" becomes a parameter
const safeLink = (link: string): string => {
    try {
        const url = new URL(decodeEntities(link.trim()))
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
