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
    (first_name, last_name, nickname, blog_url, linkedin_url, biography, year_of_birth, tags, themes, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING id, first_name, last_name, nickname, blog_url, linkedin_url, biography, year_of_birth, tags, themes, created_at`

export const SELECT_ALL_PEOPLE = (schema: string) => `SELECT
    id, first_name, last_name, nickname, blog_url, linkedin_url, biography, year_of_birth, tags, themes, created_at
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

const FOOD_COLUMNS = 'id, title, url, description, author, media_type, tags, themes, created_at, updated_at'

const foodHasThumbnail = (schema: string, item: string) =>
    `EXISTS (SELECT 1 FROM ${schema}.food_thumbnails thumbnail WHERE thumbnail.food_id = ${item}.id)`

export const SELECT_ALL_FOOD = (schema: string) => `SELECT
    ${FOOD_COLUMNS}, ${foodHasThumbnail(schema, 'food')} AS has_thumbnail
    FROM ${schema}.food ORDER BY created_at DESC, id DESC`

export const SELECT_FOOD_BY_ID = (schema: string) => `SELECT
    ${FOOD_COLUMNS}, ${foodHasThumbnail(schema, 'food')} AS has_thumbnail
    FROM ${schema}.food WHERE id = $1`

// One statement: the item and its thumbnail are stored together or not at all
export const INSERT_FOOD = (schema: string) => `WITH item AS (
        INSERT INTO ${schema}.food (title, url, description, author, media_type, tags, themes, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING ${FOOD_COLUMNS}
    ), thumbnail AS (
        INSERT INTO ${schema}.food_thumbnails (food_id, content_type, bytes)
        SELECT id, $10::text, $11::bytea FROM item WHERE $10::text IS NOT NULL
        RETURNING food_id
    )
    SELECT item.*, EXISTS (SELECT 1 FROM thumbnail) AS has_thumbnail FROM item`

// $10 is keep, remove or replace; a statement never deletes and upserts the same thumbnail row
export const UPDATE_FOOD = (schema: string) => `WITH item AS (
        UPDATE ${schema}.food
        SET title = $2, url = $3, description = $4, author = $5, media_type = $6, tags = $7, themes = $8, updated_at = $9
        WHERE id = $1
        RETURNING ${FOOD_COLUMNS}
    ), removed AS (
        DELETE FROM ${schema}.food_thumbnails
        WHERE food_id IN (SELECT id FROM item) AND $10::text = 'remove'
        RETURNING food_id
    ), replaced AS (
        INSERT INTO ${schema}.food_thumbnails (food_id, content_type, bytes)
        SELECT id, $11::text, $12::bytea FROM item WHERE $10::text = 'replace'
        ON CONFLICT (food_id) DO UPDATE SET content_type = EXCLUDED.content_type, bytes = EXCLUDED.bytes
        RETURNING food_id
    )
    SELECT item.*, CASE $10::text
        WHEN 'keep' THEN ${foodHasThumbnail(schema, 'item')}
        WHEN 'replace' THEN true
        ELSE false
    END AS has_thumbnail
    FROM item`

export const DELETE_FOOD = (schema: string) => `DELETE FROM ${schema}.food WHERE id = $1`

export const SELECT_FOOD_THUMBNAIL = (schema: string) =>
    `SELECT content_type, bytes FROM ${schema}.food_thumbnails WHERE food_id = $1`

export const SEED_FOOD = (schema: string) => `INSERT INTO ${schema}.food
    (title, url, description, author, media_type, tags, themes, created_at, updated_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)`

export const SEED_BOOK = (schema: string) => `INSERT INTO ${schema}.books
    (isbn, title, subtitle, authors, publisher, published_year, page_count, note, tags, themes, created_at, updated_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11)`

const BOOK_COLUMNS =
    'id, isbn, title, subtitle, authors, publisher, published_year, page_count, note, tags, themes, created_at, updated_at'

const bookHasCover = (schema: string, book: string) =>
    `EXISTS (SELECT 1 FROM ${schema}.book_covers cover WHERE cover.book_id = ${book}.id)`

export const SELECT_ALL_BOOKS = (schema: string) => `SELECT
    ${BOOK_COLUMNS}, ${bookHasCover(schema, 'books')} AS has_cover
    FROM ${schema}.books ORDER BY created_at DESC, id DESC`

export const SELECT_BOOK_BY_ID = (schema: string) => `SELECT
    ${BOOK_COLUMNS}, ${bookHasCover(schema, 'books')} AS has_cover
    FROM ${schema}.books WHERE id = $1`

export const INSERT_BOOK = (schema: string) => `WITH book AS (
        INSERT INTO ${schema}.books
            (isbn, title, subtitle, authors, publisher, published_year, page_count, note, tags, themes, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING ${BOOK_COLUMNS}
    ), cover AS (
        INSERT INTO ${schema}.book_covers (book_id, content_type, bytes)
        SELECT id, $13::text, $14::bytea FROM book WHERE $13::text IS NOT NULL
        RETURNING book_id
    )
    SELECT book.*, EXISTS (SELECT 1 FROM cover) AS has_cover FROM book`

export const UPDATE_BOOK = (schema: string) => `WITH book AS (
        UPDATE ${schema}.books
        SET isbn = $2, title = $3, subtitle = $4, authors = $5, publisher = $6, published_year = $7,
            page_count = $8, note = $9, tags = $10, themes = $11, updated_at = $12
        WHERE id = $1
        RETURNING ${BOOK_COLUMNS}
    ), removed AS (
        DELETE FROM ${schema}.book_covers
        WHERE book_id IN (SELECT id FROM book) AND $13::text = 'remove'
        RETURNING book_id
    ), replaced AS (
        INSERT INTO ${schema}.book_covers (book_id, content_type, bytes)
        SELECT id, $14::text, $15::bytea FROM book WHERE $13::text = 'replace'
        ON CONFLICT (book_id) DO UPDATE SET content_type = EXCLUDED.content_type, bytes = EXCLUDED.bytes
        RETURNING book_id
    )
    SELECT book.*, CASE $13::text
        WHEN 'keep' THEN ${bookHasCover(schema, 'book')}
        WHEN 'replace' THEN true
        ELSE false
    END AS has_cover
    FROM book`

export const DELETE_BOOK = (schema: string) => `DELETE FROM ${schema}.books WHERE id = $1`

export const SELECT_BOOK_COVER = (schema: string) =>
    `SELECT content_type, bytes FROM ${schema}.book_covers WHERE book_id = $1`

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
    UNION ALL SELECT 'person' AS kind, tags, themes FROM ${schema}.people
    UNION ALL SELECT 'quote' AS kind, tags, themes FROM ${schema}.quotes`
