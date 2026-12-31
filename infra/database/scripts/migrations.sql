-- This sql scripts are used at db creation with Docker
CREATE TABLE IF NOT EXISTS people
(
    id               SERIAL                   NOT NULL PRIMARY KEY,
    first_name       VARCHAR(100),
    last_name        VARCHAR(100),
    nickname         VARCHAR(100),
    blog_url         VARCHAR(500),
    linkedin_url     VARCHAR(500),
    biography        TEXT,
    year_of_birth    SMALLINT,
    tags             VARCHAR(200),
    created_at       TIMESTAMP WITH TIME ZONE
);

ALTER TABLE people
    ADD COLUMN IF NOT EXISTS themes text[] NOT NULL DEFAULT '{}';

-- Keep in sync with THEMES in src/core/domain/theme/Theme.ts, like gloses_themes_check and quotes_themes_check
DO $$
BEGIN
    ALTER TABLE people
        DROP CONSTRAINT IF EXISTS people_themes_check;
    ALTER TABLE people
        ADD CONSTRAINT people_themes_check
            CHECK (themes <@ ARRAY['OPS', 'CRAFT', 'DATABASE', 'DDD', 'AGILE', 'DESIGN', 'TEST', 'WEB', 'ARCHITECTURE', 'SOFTWARE_ENGINEERING', 'AI', 'COMPUTER_SCIENCE']::text[]);
END
$$;

CREATE TABLE IF NOT EXISTS gloses
(
    id                        SERIAL             not null primary key,
    description                      varchar(500),
    title                            varchar(100),
    tags                             varchar(200),
    created_at                timestamp with time zone
);

ALTER TABLE gloses
    ADD COLUMN IF NOT EXISTS themes text[] DEFAULT '{}';

-- Keep in sync with THEMES in src/core/domain/theme/Theme.ts, like quotes_themes_check
-- One DO block = one statement: if ADD fails on existing rows, the DROP is rolled back too
DO $$
BEGIN
    ALTER TABLE gloses
        DROP CONSTRAINT IF EXISTS gloses_themes_check;
    -- SOFTWARE ENGINEERING was first stored with a space
    UPDATE gloses
    SET themes = array_replace(themes, 'SOFTWARE ENGINEERING', 'SOFTWARE_ENGINEERING')
    WHERE 'SOFTWARE ENGINEERING' = ANY (themes);
    ALTER TABLE gloses
        ADD CONSTRAINT gloses_themes_check
            CHECK (themes <@ ARRAY['OPS', 'CRAFT', 'DATABASE', 'DDD', 'AGILE', 'DESIGN', 'TEST', 'WEB', 'ARCHITECTURE', 'SOFTWARE_ENGINEERING', 'AI', 'COMPUTER_SCIENCE']::text[]);
END
$$;

ALTER TABLE gloses
    ADD COLUMN IF NOT EXISTS introduction_year SMALLINT;

DO $$
BEGIN
    ALTER TABLE gloses
        DROP CONSTRAINT IF EXISTS gloses_introduction_year_check;
    ALTER TABLE gloses
        ADD CONSTRAINT gloses_introduction_year_check
            CHECK (introduction_year > 0);
END
$$;

CREATE TABLE IF NOT EXISTS urls
(
    id          SERIAL                   NOT NULL PRIMARY KEY,
    url         VARCHAR(500),
    description TEXT,
    tags        VARCHAR(200),
    themes      text[]                   DEFAULT '{}',
    created_at  TIMESTAMP WITH TIME ZONE
);


CREATE TABLE IF NOT EXISTS feed_subscriptions
(
    id          SERIAL                   NOT NULL PRIMARY KEY,
    url         VARCHAR(500)             NOT NULL UNIQUE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS quotes
(
    id          SERIAL                   NOT NULL PRIMARY KEY,
    text        VARCHAR(2000)            NOT NULL,
    author      VARCHAR(200)             NOT NULL,
    source      VARCHAR(500),
    year        SMALLINT                 CONSTRAINT quotes_year_check CHECK (year > 0),
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL
);

ALTER TABLE quotes
    ALTER COLUMN text TYPE VARCHAR(2000);

ALTER TABLE quotes
    ADD COLUMN IF NOT EXISTS tags VARCHAR(200);

ALTER TABLE quotes
    ADD COLUMN IF NOT EXISTS themes text[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
    ALTER TABLE quotes
        DROP CONSTRAINT IF EXISTS quotes_themes_check;
    ALTER TABLE quotes
        ADD CONSTRAINT quotes_themes_check
            CHECK (themes <@ ARRAY['OPS', 'CRAFT', 'DATABASE', 'DDD', 'AGILE', 'DESIGN', 'TEST', 'WEB', 'ARCHITECTURE', 'SOFTWARE_ENGINEERING', 'AI', 'COMPUTER_SCIENCE']::text[]);
END
$$;

CREATE TABLE IF NOT EXISTS food
(
    id          SERIAL                   NOT NULL PRIMARY KEY,
    title       VARCHAR(300)             NOT NULL,
    url         VARCHAR(2000)            NOT NULL,
    description VARCHAR(2000),
    author      VARCHAR(200),
    media_type  VARCHAR(20)              NOT NULL DEFAULT 'ARTICLE',
    tags        VARCHAR(200),
    themes      text[]                   NOT NULL DEFAULT '{}',
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Keep in sync with MEDIA_TYPES in src/core/domain/food/MediaType.ts and THEMES in src/core/domain/theme/Theme.ts
DO $$
BEGIN
    ALTER TABLE food
        DROP CONSTRAINT IF EXISTS food_media_type_check;
    ALTER TABLE food
        ADD CONSTRAINT food_media_type_check
            CHECK (media_type = ANY (ARRAY['ARTICLE', 'VIDEO', 'PODCAST', 'OTHER']::text[]));
    ALTER TABLE food
        DROP CONSTRAINT IF EXISTS food_themes_check;
    ALTER TABLE food
        ADD CONSTRAINT food_themes_check
            CHECK (themes <@ ARRAY['OPS', 'CRAFT', 'DATABASE', 'DDD', 'AGILE', 'DESIGN', 'TEST', 'WEB', 'ARCHITECTURE', 'SOFTWARE_ENGINEERING', 'AI', 'COMPUTER_SCIENCE']::text[]);
END
$$;

-- Keep in sync with THUMBNAIL_CONTENT_TYPES and MAX_THUMBNAIL_BYTES in src/core/domain/food/thumbnail.ts
CREATE TABLE IF NOT EXISTS food_thumbnails
(
    food_id      INTEGER     NOT NULL PRIMARY KEY REFERENCES food (id) ON DELETE CASCADE,
    content_type VARCHAR(20) NOT NULL
        CONSTRAINT food_thumbnails_content_type_check
            CHECK (content_type = ANY (ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']::text[])),
    bytes        BYTEA       NOT NULL
        CONSTRAINT food_thumbnails_size_check CHECK (octet_length(bytes) <= 1048576)
);

CREATE TABLE IF NOT EXISTS books
(
    id             SERIAL                   NOT NULL PRIMARY KEY,
    isbn           CHAR(13)                 NOT NULL
        CONSTRAINT books_isbn_key UNIQUE
        CONSTRAINT books_isbn_check CHECK (isbn ~ '^97[89][0-9]{10}$'),
    title          VARCHAR(300)             NOT NULL,
    subtitle       VARCHAR(300),
    authors        VARCHAR(300),
    publisher      VARCHAR(200),
    published_year SMALLINT,
    page_count     INTEGER,
    note           VARCHAR(2000),
    tags           VARCHAR(200),
    themes         text[]                   NOT NULL DEFAULT '{}',
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

DO $$
BEGIN
    ALTER TABLE books
        DROP CONSTRAINT IF EXISTS books_themes_check;
    ALTER TABLE books
        ADD CONSTRAINT books_themes_check
            CHECK (themes <@ ARRAY['OPS', 'CRAFT', 'DATABASE', 'DDD', 'AGILE', 'DESIGN', 'TEST', 'WEB', 'ARCHITECTURE', 'SOFTWARE_ENGINEERING', 'AI', 'COMPUTER_SCIENCE']::text[]);
END
$$;

CREATE TABLE IF NOT EXISTS book_covers
(
    book_id      INTEGER     NOT NULL PRIMARY KEY REFERENCES books (id) ON DELETE CASCADE,
    content_type VARCHAR(20) NOT NULL
        CONSTRAINT book_covers_content_type_check
            CHECK (content_type = ANY (ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']::text[])),
    bytes        BYTEA       NOT NULL
        CONSTRAINT book_covers_size_check CHECK (octet_length(bytes) <= 1048576)
);
