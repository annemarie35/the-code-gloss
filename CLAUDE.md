# CLAUDE.md — code-gloss

Personal code glossary app built with Next.js, React, TypeScript, and PostgreSQL.

## Tech Stack

- **Framework**: Next.js 16 (Pages Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4
- **Database**: PostgreSQL via Docker (bitnami image), `pg` driver
- **Testing**: Vitest (unit/component), Playwright (integration/e2e)
- **Linting/Formatting**: ESLint + Prettier
- **Pre-commit hooks**: Husky + lint-staged (auto-formats and lints staged `.ts`/`.tsx` files)
- **Package manager**: npm

## Project Structure

```
src/
  core/           # hexagon: domain, ports, use cases, Result (see "Hexagonal architecture")
  core/domain/    # Domain models
  adapters/       # driving adapters (api controllers, mcp server) and presenters
  infrastructure/ # driven adapters (postgres, rss, claude, http, system clock)
  composition/    # wiring: the only place that instantiates adapters
  client/api/     # browser-side HTTP client of the API
  mcp/            # MCP server entry point (stdio)
  pages/          # Next.js Pages Router (index, about, api-documentation, people, quotes, food, books, tags, feeds, rss, frise, api/*)
  components/     # React components (card-grid, footer, header, navbar, theme-filter, gloss-terms-*)
  helpers/        # Helper functions
  styles/         # Global styles

infra/
  database/       # SQL scripts and seeds

__tests__/        # Tests mirroring src structure
  src/            # Unit/component tests
  infra/          # Infra tests

integration-tests/ # Playwright e2e tests
```

## Development Setup

### Prerequisites

- Docker (for PostgreSQL)
- Node.js (version in `.nvmrc`)
- [Direnv](https://direnv.net/)

### Environment variables

```bash
cp .envrc.sample .envrc
direnv allow
```

`ANTHROPIC_API_KEY` (server side only) is needed by the question box of the home page (`/api/ask`) and by the revision sheets of the glose cards (`/api/gloses/[id]/revision-sheet`). Restart `npm run dev` after setting it: the server reads the environment when it starts.

### Start database and run migrations

```bash
npm run start:database        # starts Docker PostgreSQL container
npm run database:migrations   # creates the tables (infra/database/scripts/migrations.sql)
npm run seed:database:pg      # seeds with SQL
# or
npm run seed:database:ts      # seeds with TypeScript script
```

### Run the app

```bash
npm run dev      # development server with Turbopack at http://localhost:3000
npm run build    # production build
npm run start    # production server
```

### MCP server

```bash
npm run --silent mcp   # read-only MCP server over stdio (search_gloses, list_feed_subscriptions, read_feed)
```

Declared in `.mcp.json`, so Claude Code started from the repository connects to it (`/mcp`). It reads `POSTGRESQL_*` from the environment: for a client that doesn't go through the repository's shell, use `direnv exec . npm run --silent mcp`. Logs go to stderr, since stdout carries the protocol.

The approval covers the name `code-gloss`, not the code: `claude` runs the current branch's `mcp` script with the direnv credentials. On a branch from an external PR, the only safe option is to review it without starting `claude` from the repository. Reading its whole diff first lowers the risk without removing it, configuration included (`.claude/settings.json`, `tsconfig.json` paths for the `@/*` alias, a project `.npmrc`), not only `package.json`, `.mcp.json`, `src/` and `infra/`.

### Question box (`POST /api/ask`)

The home page asks the gloses a question: Claude (`claude-opus-5-5`) answers through the `search_gloses` tool of the same MCP server, reached in process with `InMemoryTransport` (plan: `plans/done/007_question-gloses.md`).

- Wired in `src/composition/ask-container.ts`, loaded by `/api/ask` only: `src/composition/container.ts` must keep the MCP and Claude SDKs out of the other routes
- Only `search_gloses` is given to Claude: `read_feed` returns untrusted web pages, and the visitors are anonymous
- Every question spends API tokens: keep the guards (500 characters, `max_tokens`, 5 tool turns, 20 gloses per tool call, 5 questions a minute per IP on the `${ip}:ask` counter, origin check)
- Errors are values (ADR 003): `invalid-question` 400, `assistant-unavailable` 502 (its `reason` stays in the logs), `too-many-questions` 429
- The answer renders as plain text, never as HTML

### Revision sheet (`POST /api/gloses/[id]/revision-sheet`)

The Fiche de révision button of each glose card opens a dialog where Claude (`claude-opus-5-5`, effort `low`) writes an interview revision sheet on the concept of the glose, in French or English (plan: `plans/done/021_fiche-revision.md`).

- The server builds the prompt from the glose it reads by id (`claude-revision-sheet-writer.ts`), the glose going in a `<glose>` block as data; the browser sends only the language
- Wired in `src/composition/revision-sheet-container.ts`, loaded by that route only, for the same reason as `ask-container.ts`
- Every sheet spends API tokens: keep the guards (`max_tokens` 4000, 3 sheets a minute per IP on the `${ip}:revision-sheet` counter, origin check, `READ_ONLY`). Nothing is stored: each Générer regenerates the sheet
- Errors are values (ADR 003): `invalid-request` and `invalid-language` 400, `glose-not-found` 404, `too-many-revision-sheets` 429, `assistant-unavailable` 502 (its `reason` stays in the logs)
- The sheet renders as plain text, never as HTML

### Food (`/food`, `/api/food`)

The Food page lists links to read, watch or listen to (article, video, podcast, other), with tags, themes, an author and an optional thumbnail; it adds, edits and deletes them (plan: `plans/done/035_page-food.md`).

- The thumbnail is copied by the server from an image address (`http-thumbnail-fetcher.ts`), never hotlinked: `guardedDownload` (`src/infrastructure/http/guarded-download.ts`) checks every address and every redirect against the SSRF guard of the feeds, with a 5 s timeout and 1 MiB at most
- Only PNG, JPEG, WebP and GIF are kept, recognised from their first bytes, never from the `Content-Type` of the remote server: an SVG can carry scripts
- The bytes live in `food_thumbnails` (BYTEA) and `GET /api/food/[id]/thumbnail` serves them with `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'` and `Cache-Control: private, max-age=31536000, immutable`, never `public`: a shared cache would keep serving a removed thumbnail for a year; the `?v=` of the address changes with `updated_at`
- `FEED_READER_ALLOWED_ADDRESSES` lets the thumbnails through the guard too, and the Open Library requests and covers of Books
- Each write is one SQL statement with CTEs (`INSERT_FOOD`, `UPDATE_FOOD`), since `PgPoolQuery` has no transaction: the link and its thumbnail change together or not at all
- Counters: `${ip}:food-write` 10 a minute (POST, PUT), `${ip}:food-delete` 30, `${ip}:food-thumbnail` 300
- The form fields show their error only once edited and left, or after a failed submission (`src/components/ui/use-user-invalid.ts`), with `aria-invalid` and the error id in `aria-describedby` only then

### Books (`/books`, `/api/books`)

The Books page lists books, adds them from their ISBN, edits and deletes them, on the model of Food, in English (plan: `plans/done/039_books-page.md`).

- The ISBN is stored as an ISBN-13 (`src/core/domain/book/isbn.ts` checks the ISBN-10 and ISBN-13 check digits and converts 10 → 13), unique in `books`: the same book typed as an ISBN-10 is a `duplicate-isbn` (409)
- `GET /api/books/isbn/[isbn]` asks Open Library (`open-library-book-metadata-provider.ts`, behind the `BookMetadataProvider` port) through `guardedDownload`, the answer checked with zod; it saves nothing, and the page prefills the add form with it. An invalid ISBN never reaches Open Library. `book-metadata-not-found` 404 and `book-metadata-unavailable` 502 leave manual entry open
- The lookup is refused under `READ_ONLY`, like the writes: anonymous visitors of a public site must not make the server call Open Library. Counters: `${ip}:book-lookup` 10 a minute, `${ip}:book-write` 10 (POST, PUT), `${ip}:book-delete` 30, `${ip}:book-cover` 300
- The cover is copied by the Food thumbnail fetcher (`ThumbnailFetcher`), its errors turned into `invalid-cover` and `cover-unavailable`; `book_covers` (BYTEA) and `GET /api/books/[id]/cover` follow the thumbnails of Food, headers included
- `OPEN_LIBRARY_BASE_URL` points the app at another Open Library: only the `webServer` of the e2e sets it, to the fake of `integration-tests/support/open-library-server.ts` (port 4300). Never set it in `.envrc`
- The routes answer in English: `parseBody(schema, body, ENGLISH_BODY_MESSAGES)`, `orInternalError(…, 'Internal error')`, `ENGLISH_READ_ONLY_RESPONSE`, `DeletionDialog language="en"`

### API documentation (`/api-documentation`)

The page renders `documentation/api/openapi.yaml` with Swagger UI, linked from About (plan: `plans/done/024_api-docs-swagger-ui.md`).

- `getStaticProps` reads the spec at build time through `src/composition/api-documentation-container.ts` (reader: `src/infrastructure/open-api-file/file-openapi-specification-reader.ts`; plan: `plans/done/025_api-docs-hexagonale.md`): no route serves the file. An invalid spec throws and stops the build. Keep its path static: a path given as a parameter makes Turbopack trace the whole project
- Swagger UI comes from `swagger-ui-dist`, mounted in a `useEffect` and loaded by `next/dynamic` on that page only. Not `swagger-ui-react`: under the Turbopack build, it crashes when a route of an OpenAPI 3.1 spec is opened (`refract is not a function`)
- `swagger-ui-dist` never unmounts the React root it creates, and emptying its DOM node leaked about 3 MB per visit. `src/components/unmountable-swagger-ui.ts` wraps its `App` component in a plugin, so that the cleanup of the effect unmounts the whole tree. Each run of the effect mounts in its own node: two roots never share one
- The page replaces the `servers` of the spec with its own origin, in memory, so Try it out calls the site that serves it; the file keeps its servers for Bruno
- The page also removes the `Origin` header from the operations, in memory: the browser sends its own origin and ignores a typed one, but Swagger UI would refuse to execute a write while the required field is empty. The file keeps it for Bruno
- The CSP of `next.config.ts` is unchanged: the page sends nothing outside the site (`integration-tests/api-documentation.spec.ts`)
- `"scarfSettings": { "enabled": false }` in `package.json` turns off the install statistics that `@scarf/scarf`, a dependency of `swagger-ui-dist`, sends to scarf.sh

## Testing

```bash
npm run test                   # unit + component tests (Vitest, excludes the Playwright specs)
npm run test:db                # Postgres adapters and e2e database support (testcontainers, Docker)
npm run test:integration       # e2e tests (Playwright, Chromium)
npm run test:integration:ui    # e2e tests in the Playwright UI
npm run test:coverage          # Vitest with coverage report, fails under the thresholds of vitest.config.mts
```

Tests use `jsdom` environment. Setup file: `setup-tests.ts`.

`npm run test` never reaches a real database: `vitest.config.mts` sets `DATABASE_URL` to an address where nothing listens, so a forgotten mock fails the test instead of writing to the dev database. Keep it there.

### End to end tests (`integration-tests/`)

- Prerequisites: the Postgres container started (`npm run start:database`), `POSTGRESQL_*` loaded by direnv, Chromium installed (`npx playwright install chromium`)
- Playwright's `webServer` builds the app and runs `next start` on port 3100, next to `npm run dev`, never reusing a running server: Next 16 forbids a second `next dev` on the project, and the dev server's data must stay untouched
- The app reads its own `code_gloss_e2e` database (`integration-tests/support/prepare-database.ts`, run before each launch); `clearBooks`, `clearFeedSubscriptions`, `clearFood`, `clearGloses`, `clearPeople` and `clearQuotes` empty their tables before each test, `insertFood`, `insertGloses`, `insertPeople` and `insertQuotes` fill them without going through the form, and they all always connect to that database
- The specs run one at a time (`fullyParallel: false`, `workers: 1` in `playwright.config.ts`): they all share `code_gloss_e2e`, and a spec running in another worker would empty a table in the middle of a test. Keep it so as long as the specs share one database
- The specs import `test` and `expect` from `integration-tests/support/test.ts`, never from `@playwright/test`: its fixture sends a client address of its own in each test (`x-e2e-client-ip`), and `CLIENT_IP_HEADER=x-e2e-client-ip`, set by the `webServer` only, makes the rate limiter count each test apart. Without it, every spec reads from 127.0.0.1 on the one GET counter of 60 a minute, and the specs that run last get 429. `integration-tests/client-ip.spec.ts` checks both. Never set it in `.envrc`
- A local `node:http` server on port 4100 (`integration-tests/support/feed-server.ts`) serves the RSS fixtures of `integration-tests/fixtures/`, plus a PNG thumbnail and an SVG drawing for the Food page; `FEED_READER_ALLOWED_ADDRESSES=127.0.0.1`, set by the `webServer` only, lets the SSRF guard of the feeds and food routes accept it, and the container logs a warning when it is set. The MCP server never reads it: its `read_feed` keeps the public address rule. Never set it in `.envrc`
- A fake Claude API on port 4200 (`integration-tests/support/claude-server.ts`) answers `POST /v1/messages` with a fixed sheet naming the glose and the language read from the prompt, and refuses for a glose whose title contains `[refusal]`. `ANTHROPIC_BASE_URL` and a fake `ANTHROPIC_API_KEY`, set by the `webServer` only, point the app at it, so the e2e never reaches the real API even when direnv loads a real key. Never set `ANTHROPIC_BASE_URL` in `.envrc`
- A fake Open Library on port 4300 (`integration-tests/support/open-library-server.ts`) answers `GET /api/books` for one known ISBN (`9780321125217`, its cover the PNG of the fixture server), 503 for `9781680502398`, and knows no other book. `OPEN_LIBRARY_BASE_URL`, set by the `webServer` only, points the app at it, so the e2e never reach the real Open Library
- The `e2e-test` job of `.github/workflows/validate-pull-requests.yml` runs them on each pull request, against a `postgres:16-alpine` service whose credentials go in `POSTGRESQL_*`; the `database-test` job runs `npm run test:db` on the Docker of the runner
- The support modules have their tests under `__tests__/integration-tests/` (feed server, Claude server and Open Library server in `npm run test`, database in `npm run test:db`)

## Linting & Formatting

```bash
npm run lint        # ESLint
npm run lint:fix    # ESLint with auto-fix (cached)
npm run format      # Prettier write
npm run type-check  # TypeScript type check
```

Pre-commit hooks run `format` and `lint:fix` automatically on staged files.

## Database Migrations

No migration tool: the whole schema lives in `infra/database/scripts/migrations.sql` (`CREATE TABLE IF NOT EXISTS` plus `ALTER TABLE` statements), so it can run again on an existing database.

- Change the schema by editing `migrations.sql`, keeping each statement safe to run twice
- Apply it to an existing database with `npm run database:migrations`. A brand-new container runs it on its first start (see ADR 001); `docker compose up -d --build` alone does not re-run it on a database that already has data
- Seeds live in `infra/database/seeds/` (`seeds.json` for `seed:database:ts`, `gloses_seeds.sql` for `seed:database:pg`)
- `__tests__/infra/database/scripts/migrations.test.ts` (`npm run test:db`) applies `migrations.sql` twice to a testcontainers database, and checks the tables and the columns added or widened by its `ALTER TABLE`

## Production settings

The app has no deployment target (the Fly.io one is gone, plan: `plans/done/011_deploiement-fly.md`). These settings stay for any host:

- `DATABASE_URL`: `infra/database/connectionPool.ts` uses it instead of the `POSTGRESQL_*` variables when it is set, its `sslmode` included. `vitest.config.mts` sets it to an unreachable address for the unit tests
- `CLIENT_IP_HEADER`: `getIp` reads the client address from that header, set by a trusted proxy, and from the socket otherwise. `X-Forwarded-For` is never read: a client chooses it. Leave `CLIENT_IP_HEADER` unset anywhere a client can send the header itself
- The rate limiter keeps its counters in memory: run one instance as long as it does
- `READ_ONLY` makes every write, `/api/ask` and `/api/gloses/[id]/revision-sheet` answer 403 `read-only` unless it is exactly `false` (`src/infrastructure/http/read-only.ts`): a missing or mistyped value keeps the site read-only. `.envrc.sample`, `vitest.config.mts` and the `webServer` of `playwright.config.ts` set `READ_ONLY=false`, so the local app, the unit tests and the e2e write. Never set it to `false` on a public deployment until the passkey authentication lands (`plans/012_authentification-passkey.md`)
- Never set `FEED_READER_ALLOWED_ADDRESSES` in production
- Secrets (`DATABASE_URL`, `ANTHROPIC_API_KEY`) are never committed

## Key Conventions

- **Domain logic** lives in `src/core/domain` (hexagonal architecture below)
- **Tests** mirror source paths under `__tests__/`
- **API routes** are in `src/pages/api/` with CSRF protection
- **API reference**: `documentation/api/openapi.yaml` (OpenAPI 3.1) describes every route of `src/pages/api/`, with its statuses and `code`s: update it with each route change. `/api-documentation` renders it
- **CSP headers** are configured in `next.config.ts` — do not remove them
- No `.env` files should be committed; use `.envrc` with direnv
- **Browser support**: Safari 16 and Chrome 110 at least. Anything more recent needs a fallback, even when it is Baseline Widely available

## Modern Web Guidance

The `modern-web-guidance` skill of the Claude Code plugin is consulted by default when work on an issue starts (plan: `plans/done/018_modern-web-guidance.md`).
If the skill is not installed, say so in the plan and go on without it; do not run the CLI yourself to make up for it.

- Before writing the plan of an issue, run the skill: `search` for each browser-side need (HTML, CSS, client JavaScript, accessibility, forms, dialogs), then `retrieve` the matching guides. When no guide matches, or the issue has no browser side, the plan says so in one line
- In the plan, mark every point that comes from a guide with `(Modern Web Guidance : <guide id>)`, and name the guide a point departs from. A marked point is a proposal: it is applied only once the user accepts it
- The project rules come before the guides: `CLAUDE.md`, `ARCHITECTURE.md`, the CSP of `next.config.ts` and the supported browsers. A guide that contradicts them is discussed in the plan, never applied on its own
- Run the CLI from the repository root, where `.mwgrc` refuses the telemetry, and add `--telemetry=false` to every command anyway: a run from another folder does not read `.mwgrc`
- Run the CLI pinned to the version read for #210: replace `@latest` in the skill's commands with `@1.0.4`. `@latest` would run any newly published version, unread and unapproved. Raising the version is a decision: read what the new CLI sends, writes and runs, then change it here
- Allow at most `npx -y modern-web-guidance@1.0.4 search` and `npx -y modern-web-guidance@1.0.4 retrieve`, and only with `--telemetry=false`: a command without it is shown for approval, never run on the allowlist. Never allow `@latest` nor `npx -y modern-web-guidance@1.0.4 *`; `legacy-scan`, `install`, `update` and `set-baseline` are approved one by one
- `.claude/` is not shared: install the plugin per machine, in `local` scope

    ```bash
    claude plugin marketplace add GoogleChrome/modern-web-guidance
    claude plugin install modern-web-guidance@googlechrome --scope local
    ```

## Architecture Conventions

@ARCHITECTURE.md

## Branch Strategy

- Main branch: `main`
- Feature branches are merged via PR
- The ruleset of `main` requires the four jobs of `validate-pull-requests.yml` and one approval. It and the other GitHub settings are set by hand: `documentation/configuration-github.md` describes them. Renaming one of those jobs means updating the ruleset
- `@claude` on GitHub (`claude.yml`) writes the plan in `plans/` first, and the code only on a pull request labelled `plan-validé` by a person with write access; a step fails the job when the plan phase touches a file outside `plans/`

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
