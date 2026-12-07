import { GloseComplete } from '@/src/core/domain/models/Glose'

const toPubDate = (createdAt: string) =>
    createdAt
        ? `
            <pubDate>${new Date(createdAt).toUTCString()}</pubDate>`
        : ''

const toItem = (glose: GloseComplete) => `
        <item>
            <title><![CDATA[${glose.title}]]></title>
            <description><![CDATA[${glose.description}]]></description>
            <category><![CDATA[${glose.tags}]]></category>${toPubDate(glose.created_at)}
        </item>`

export const toGlosesRss = (gloses: GloseComplete[]): string => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
    <channel>
        <title>Code Gloss</title>
        <link>http://localhost:3000</link>
        <description>Glossaire de termes du développement logiciel</description>
        ${gloses.map(toItem).join('')}
    </channel>
</rss>`
