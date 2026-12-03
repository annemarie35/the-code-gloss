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
  pages/          # Next.js Pages Router (index, about, api/*)
  components/     # React components (card-grid, footer, header, navbar, theme-filter, gloss-terms-*)
  actions/        # legacy HTTP calls of the pages (gloses, people), not migrated yet
  lib/            # legacy services and utilities (rate limiter)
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

`ANTHROPIC_API_KEY` (server side only) is needed by the question box of the home page (`/api/ask`). Restart `npm run dev` after setting it: the server reads the environment when it starts.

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

The home page asks the gloses a question: Claude (`claude-opus-5-5`) answers through the `search_gloses` tool of the same MCP server, reached in process with `InMemoryTransport` (plan: `plans/done/question-gloses.md`).

- Wired in `src/composition/ask-container.ts`, loaded by `/api/ask` only: `src/composition/container.ts` must keep the MCP and Claude SDKs out of the other routes
- Only `search_gloses` is given to Claude: `read_feed` returns untrusted web pages, and the visitors are anonymous
- Every question spends API tokens: keep the guards (500 characters, `max_tokens`, 5 tool turns, 20 gloses per tool call, 5 questions a minute per IP on the `${ip}:ask` counter, origin check)
- Errors are values (ADR 003): `invalid-question` 400, `assistant-unavailable` 502 (its `reason` stays in the logs), `too-many-questions` 429
- The answer renders as plain text, never as HTML

## Testing

```bash
npm run test              # unit + component tests (Vitest, excludes integration)
npm run test:integration  # e2e tests (Playwright)
npm run test:coverage     # Vitest with coverage report
```

Tests use `jsdom` environment. Setup file: `setup-tests.ts`.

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

## Key Conventions

- **Domain logic** lives in `src/core/domain` (hexagonal architecture below)
- **Tests** mirror source paths under `__tests__/`
- **API routes** are in `src/pages/api/` with CSRF protection
- **CSP headers** are configured in `next.config.ts` — do not remove them
- No `.env` files should be committed; use `.envrc` with direnv

## Architecture Conventions

Before creating any new file, read an existing similar file to understand the pattern.

### Hexagonal architecture (ports and adapters) — for new code

New features follow `documentation/architecture-cible.md`. Feed subscriptions are the first slice built this way, then the MCP server and the question box (`/api/ask`): use the feeds slice as the reference. The layered flow further down describes the code not migrated yet (gloses, people); don't migrate it as a side effect of unrelated work.

```
pages/api/feeds.ts ─▶ adapters/api/ ─┐                      ┌─▶ ports/feed-subscription-repository ◀─ infrastructure/postgres/…
                                    ├─▶ usecases/feeds/* ──┼─▶ ports/feed-reader                  ◀─ infrastructure/rss/…
mcp/stdio.ts ──────▶ adapters/mcp/ ─┘   (domain/feed)      └─▶ ports/clock                        ◀─ infrastructure/system-clock
```

**Dependency rule.** Dependencies point inwards only.

- `src/core/` imports nothing from `next`, `react`, `pg`, `infra/`, `src/lib/`, `src/adapters/`, `src/infrastructure/` or `src/composition/`. It speaks to the outside world only through its ports. Calls no I/O (fetch, process.env). Known exceptions, don't copy them, in `src/core/usecases/gloses/search-gloses.ts`, `src/core/domain/usecases/add-person.ts`, `delete-person.ts`. ESLint enforces the rule (`no-restricted-imports` on `src/core/**` in `eslint.config.mjs`, these three files in its `ignores`, cases in `__tests__/eslint.config.test.ts`): once an exception is fixed, remove it from `ignores`.
- Adapters import the core, never the other way round. A driving adapter never imports a driven one: the container connects them.
- `src/client/api/` and `src/components/` run in the browser: they call the API over HTTP and import only domain types or DTOs from the core. Never a use case, a port implementation or a container.

**What goes where.**

| Folder                       | Role                                                                                                                                             | Feeds slice example                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `src/core/domain/<slice>/`   | Entities and their invariants, as pure functions (`createX` returns a `Result`); expected errors as `{ kind, … }` values with their factories    | `FeedSubscription.ts`, `feed-errors.ts`, `parse-feed.ts`        |
| `src/core/ports/`            | Interfaces the core needs from the outside world, named after the need, not the technology                                                       | `feed-subscription-repository.ts`, `feed-reader.ts`, `clock.ts` |
| `src/core/usecases/<slice>/` | One file per user intention: `(deps) => async (input) => output or Result`, dependencies given as ports                                          | `subscribe-to-feed.ts`, `read-feed.ts`                          |
| `src/core/shared/`           | `Result<T, E>`, `ok`, `err`                                                                                                                      | `result.ts`                                                     |
| `src/adapters/api/`          | Controllers: parse the request, call a use case, map the `Result` to an HTTP response                                                            | `feeds-controller.ts`, `feed-error-status.ts`                   |
| `src/adapters/presenters/`   | Entity → JSON DTO                                                                                                                                | `feed-subscription-presenter.ts`                                |
| `src/adapters/mcp/`          | MCP tools over the same use cases                                                                                                                | `create-mcp-server.ts`                                          |
| `src/infrastructure/<tech>/` | Driven adapters, each typed with its port: `pg<X>Repository(query): XRepository`                                                                 | `pg-feed-subscription-repository.ts`, `http-feed-reader.ts`     |
| `src/composition/`           | Builds the adapters, injects them into the use cases and the use cases into the controllers                                                      | `container.ts`                                                  |
| `src/pages/api/`             | Thin Next route: method, same origin for state-changing methods (POST/PUT/DELETE), rate limit, then `container.<x>Controller.<action>(req, res)` | `feeds.ts`, `feeds/[id]/items.ts`                               |
| `src/client/api/`            | Browser HTTP client over `httpRequest` (`http-client.ts`, which returns a `Result`); answers `{ <data>, error, code? }` to the page              | `feeds-api.ts`                                                  |

**Errors are values (ADR 003).**

- A use case, a port or an entity returns `Result<T, E>` for expected errors (invalid input, duplicate, not found, unavailable service). Exceptions are kept for the unexpected (database down, bug).
- `throw` is forbidden by ESLint (`no-restricted-syntax`) in the migrated core folders; extend the rule in `eslint.config.mjs` to each new slice, with a case in `__tests__/eslint.config.test.ts`.
- Each slice has one `<slice>-error-status.ts` table, `satisfies Record<Error['kind'], number>`: the only place where an error kind becomes an HTTP status, so a new kind without a status fails type-check.
- The controller answers `{ error, code }` with that status, and turns an exception into a logged generic 500.

**Composition.**

- Adapters are instantiated only in `src/composition/` (`container.ts`, plus a dedicated container per heavy SDK). Routes and pages never build an adapter themselves; the only exception is the `src/mcp/stdio.ts` entry point, which builds the MCP server from `createMcpDeps`.
- A route that needs a heavy SDK gets its own container loaded only by that route (`ask-container.ts`), so that `container.ts` keeps the MCP and Claude SDKs out of the other routes.

**Tests per layer.** Mirror paths under `__tests__/`, as below.

- Entities and use cases: plain Vitest, no `vi.mock` of modules. Use cases get in-memory fakes of their ports from `__tests__/fakes/` (`inMemoryFeedSubscriptionRepository`, `fakeFeedReader`, `fixedClock`), each typed with its port; check a command through the fake's state, not through call assertions.
- Controllers: use cases replaced by stubs; check the HTTP status and the `code`.
- Postgres adapters: against a real database with testcontainers (`npm run test:db`, `vitest.config.db.mts`).

**Adding a slice.** Write it inside out, in TDD:

1. Entity and errors.
2. Port.
3. Use case with a fake.
4. Driven adapter.
5. Controller and error-status table.
6. Container.
7. Thin route.
8. Client in `src/client/api/`.
9. Component.

Keep the plan in `plans/` as a checkbox list.

### Layered architecture — existing code:

```
Page (src/pages/)
  → Action (src/actions/*-actions.ts)        # wraps API calls using httpClient
    → API route (src/pages/api/<resource>.ts) # thin, delegates to service
      → Service (src/lib/service/get-*.ts)   # business logic
        → Repository (infra/repositories/)   # database access
```

### Naming rules

- **API routes**: named after the resource (`gloses.ts`, `people.ts`, `feeds.ts`) — never `fetch-something.ts` or `get-something.ts`
- **Services**: `src/lib/service/get-<resource>.ts` or `add-<resource>.ts`
- **Actions**: `src/actions/<resource>-actions.ts`
- **Domain types**: `src/core/domain/models/<Resource>.ts` or `Types/<Resource>.ts`

### Each layer's responsibility

- **API routes**: validate input, apply rate limiting, call service, return HTTP response — no business logic
- **Services**: fetch/transform data (server-side only; no `'use server'` directive — it has no effect in the Pages Router)
- **Actions**: call `httpClient` from `src/lib/http.ts`, handle errors, return typed result
- **Pages**: call actions in `useEffect`, manage local state with `useState`

### Tests — mandatory

Every new file must have a corresponding test file created at the same time. The one exception is a file that declares only types, such as a port (`src/core/ports/*`) or a domain type with no logic: `npm run type-check` covers it, and so do the tests of its implementations and of the use cases that consume it. Annotate each implementation with the port's type (`const systemClock: Clock`, `(): GloseRepository =>`) so that `tsc` checks it conforms. A test that only repeats a signature with `expectTypeOf` adds nothing: Vitest does not run it outside its `typecheck` mode, `tsc` already checks the annotated implementations, and the repeated signature cannot fail unless the declaration changes too.

Test files mirror the source path under `__tests__/`:

| Source file                       | Test file                                        |
| --------------------------------- | ------------------------------------------------ |
| `src/pages/about.tsx`             | `__tests__/src/pages/about.test.tsx`             |
| `src/pages/api/gloses.ts`         | `__tests__/src/api/gloses.test.ts`               |
| `src/lib/service/get-gloses.ts`   | `__tests__/src/lib/service/get-gloses.test.ts`   |
| `src/actions/gloses-actions.ts`   | `__tests__/src/actions/gloses-actions.test.ts`   |
| `src/components/navbar.tsx`       | `__tests__/src/components/navbar.test.tsx`       |
| `src/core/domain/models/Glose.ts` | `__tests__/src/core/domain/models/Glose.test.ts` |

Note: API routes map to `__tests__/src/api/` (not `__tests__/src/pages/api/`).

### Never

- Export types from API route files — put them in `src/core/domain/`
- Put parsing or business logic inside an API route
- Call `fetch()` directly from a page — use an action
- Import from `src/pages/api/` in pages or components
- In new code: import an adapter, `next`, `pg` or `src/lib/` from `src/core/`, instantiate an adapter outside `src/composition/`, or `throw` an expected error instead of returning a `Result`
- Create a source file without its test file, unless it declares only types (see above)

## Branch Strategy

- Main branch: `main`
- Feature branches are merged via PR

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
