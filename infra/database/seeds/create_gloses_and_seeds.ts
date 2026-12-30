import { importJsonFile } from '../../import_json_file.ts'
import type { Seeds } from '../../import_json_file.ts'
import { pgConnectionPool, query } from '../connectionPool.ts'
import type { PgPoolQuery } from '../connectionPool.ts'
import INSERT_GLOSE, { INSERT_PERSON, INSERT_QUOTE, SEED_FEED_SUBSCRIPTION } from '../sql_queries.ts'
import { createFeedSubscription } from '@/src/core/domain/feed/FeedSubscription.ts'
import { createQuote } from '@/src/core/domain/quote/NewQuote.ts'

export async function createAndSeedDatabase({
    dataFilePath,
    importingFileFunction,
    poolDb,
    closePool
}: CreateAndSeedDatabaseDependencies): Promise<void> {
    try {
        const { gloses, people, feeds, quotes }: Seeds = importingFileFunction(dataFilePath)
        const created_at = new Date().toISOString()

        for (const glose of gloses) {
            await poolDb(INSERT_GLOSE('public'), [
                glose.description,
                glose.title,
                glose.tags,
                created_at,
                glose.themes,
                glose.introduction_year ?? null
            ])
        }
        for (const person of people) {
            await poolDb(INSERT_PERSON('public'), [
                person.first_name,
                person.last_name,
                person.nickname,
                person.blog_url,
                person.linkedin_url,
                person.biography,
                person.year_of_birth,
                person.tags,
                created_at
            ])
        }
        for (const feed of feeds) {
            const subscription = createFeedSubscription(feed.url, new Date(created_at))
            if (!subscription.ok) {
                throw new Error(`Flux de seed invalide (${feed.url}) : ${subscription.error.message}`)
            }
            await poolDb(SEED_FEED_SUBSCRIPTION('public'), [subscription.value.url, created_at])
        }
        for (const quote of quotes) {
            const created = createQuote(quote, new Date(created_at))
            if (!created.ok) {
                throw new Error(`Citation de seed invalide (${quote.author}) : ${created.error.message}`)
            }
            const { text, author, source, year, tags, themes } = created.value
            await poolDb(INSERT_QUOTE('public'), [text, author, source, year, tags, themes, created_at])
        }
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'unknown error'
        console.error(` ❌ Error while importing file: ${message}`)
        throw error
    } finally {
        await closePool()
    }
}

type CreateAndSeedDatabaseDependencies = {
    dataFilePath: string
    importingFileFunction: (dataFilePath: string) => Seeds
    poolDb: PgPoolQuery
    closePool: () => Promise<void>
}

await createAndSeedDatabase({
    dataFilePath: 'infra/database/seeds/seeds.json',
    importingFileFunction: importJsonFile,
    poolDb: query,
    closePool: () => pgConnectionPool.end()
})
