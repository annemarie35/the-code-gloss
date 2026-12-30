export const SELECT_ALL_GLOSES_BY_ID = (schema: string) =>
    `SELECT id, title, description, tags, created_at, themes, introduction_year FROM ${schema}.gloses ORDER BY id`

export const SELECT_GLOSE_BY_ID = (schema: string) =>
    `SELECT id, title, description, tags, created_at, themes, introduction_year FROM ${schema}.gloses WHERE id = $1`

const INSERT_GLOSE = (schema: string) => `INSERT INTO ${schema}.gloses
                                                                    (description, title, tags, created_at, themes, introduction_year)
                                                                    VALUES ($1, $2, $3, $4, $5, $6)
                                                                    RETURNING id, title, description, tags, created_at, themes, introduction_year`
export default INSERT_GLOSE

export const INSERT_PERSON = (schema: string) => `INSERT INTO ${schema}.people
    (first_name, last_name, nickname, blog_url, linkedin_url, biography, year_of_birth, tags, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING id, first_name, last_name, nickname, blog_url, linkedin_url, biography, year_of_birth, tags, created_at`

export const SELECT_ALL_PEOPLE = (schema: string) => `SELECT
    id, first_name, last_name, nickname, blog_url, linkedin_url, biography, year_of_birth, tags, created_at
    FROM ${schema}.people ORDER BY created_at DESC NULLS LAST, id DESC`

export const DELETE_PERSON = (schema: string) => `DELETE FROM ${schema}.people WHERE id = $1`

export const INSERT_QUOTE = (schema: string) => `INSERT INTO ${schema}.quotes
    (text, author, source, year, tags, themes, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id, text, author, source, year, tags, themes, created_at`

export const SELECT_ALL_QUOTES = (schema: string) => `SELECT
    id, text, author, source, year, tags, themes, created_at
    FROM ${schema}.quotes ORDER BY created_at DESC, id DESC`

export const DELETE_QUOTE = (schema: string) => `DELETE FROM ${schema}.quotes WHERE id = $1`

export const INSERT_FEED_SUBSCRIPTION = (schema: string) => `INSERT INTO ${schema}.feed_subscriptions
    (url, created_at)
    VALUES ($1, $2)
    RETURNING id, url, created_at`

// Seeds run again on a database that may already hold these feeds: skip them instead of failing on the unique url
export const SEED_FEED_SUBSCRIPTION = (schema: string) => `INSERT INTO ${schema}.feed_subscriptions
    (url, created_at)
    VALUES ($1, $2)
    ON CONFLICT (url) DO NOTHING`

export const SELECT_ALL_FEED_SUBSCRIPTIONS = (schema: string) =>
    `SELECT id, url, created_at FROM ${schema}.feed_subscriptions ORDER BY created_at, id`

export const SELECT_FEED_SUBSCRIPTION_BY_URL = (schema: string) =>
    `SELECT id, url, created_at FROM ${schema}.feed_subscriptions WHERE url = $1`

export const SELECT_FEED_SUBSCRIPTION_BY_ID = (schema: string) =>
    `SELECT id, url, created_at FROM ${schema}.feed_subscriptions WHERE id = $1`

export const DELETE_FEED_SUBSCRIPTION = (schema: string) => `DELETE FROM ${schema}.feed_subscriptions WHERE id = $1`

export const SELECT_ALL_LABELLED_ITEMS = (schema: string) => `SELECT 'glose' AS kind, tags, themes FROM ${schema}.gloses
    UNION ALL SELECT 'person' AS kind, tags, '{}'::text[] AS themes FROM ${schema}.people
    UNION ALL SELECT 'quote' AS kind, tags, themes FROM ${schema}.quotes`
