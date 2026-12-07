# ARCHITECTURE.md — code-gloss

Before creating any new file, read an existing similar file to understand the pattern.

### Hexagonal architecture (ports and adapters) — for new code

New features follow `documentation/architecture-cible.md`. Feed subscriptions are the first slice built this way, then the MCP server, the question box (`/api/ask`), adding a glose (`POST /api/gloses`, `plans/done/add-glose-refactoring.md`), reading the gloses (`GET /api/gloses`, `GET /api/rss`, `plans/done/get-gloses-refactoring.md`), reading the people (`GET /api/people`, `plans/done/get-people-refactoring.md`) and deleting a person (`DELETE /api/people`, `plans/done/delete-person-refactoring.md`): use the feeds slice as the reference. The layered flow further down describes the code not migrated yet (adding a person); don't migrate it as a side effect of unrelated work.

```
pages/api/feeds.ts ─▶ adapters/api/ ─┐                      ┌─▶ ports/feed-subscription-repository ◀─ infrastructure/postgres/…
                                    ├─▶ usecases/feeds/* ──┼─▶ ports/feed-reader                  ◀─ infrastructure/rss/…
mcp/stdio.ts ──────▶ adapters/mcp/ ─┘   (domain/feed)      └─▶ ports/clock                        ◀─ infrastructure/system-clock
```

**Dependency rule.** Dependencies point inwards only.

- `src/core/` imports nothing from `next`, `react`, `pg`, `infra/`, `src/lib/`, `src/adapters/`, `src/infrastructure/` or `src/composition/`. It speaks to the outside world only through its ports. Calls no I/O (fetch, process.env). Known exception, don't copy it: `src/core/domain/usecases/add-person.ts`. ESLint enforces the rule (`no-restricted-imports` on `src/core/**` in `eslint.config.mjs`, cases in `__tests__/eslint.config.test.ts`), for `@/` aliases, package names, relative paths that climb out of the core (`../../../lib/…`) and dynamic `import()`, the last through `no-restricted-syntax`. An exception is listed in `toleratedCoreImports` with the one import it may keep, and every other restriction still applies to it: once that import is gone, remove the file from the list.
- Adapters import the core, never the other way round. A driving adapter never imports a driven one: the container connects them.
- `src/client/api/`, `src/components/` and the pages (`src/pages/`, `api/` aside) run in the browser: they call the API over HTTP. From the core, they import only `src/core/domain/` (types, constants and pure functions, such as `THEMES`, `themeLabel` or `filterByThemes`) and `Result` from `src/core/shared/`; from the adapters, only the DTO types of the presenters, with `import type`. Never a use case, a port, its implementation or a container.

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
    → API route (src/pages/api/<resource>.ts) # thin, delegates to the use case
      → Use case (src/core/domain/usecases/) # business logic
        → Repository (infra/repositories/)   # database access
```

### Naming rules

- **API routes**: named after the resource (`gloses.ts`, `people.ts`, `feeds.ts`) — never `fetch-something.ts` or `get-something.ts`
- **Actions**: `src/actions/<resource>-actions.ts`
- **Domain types**: `src/core/domain/models/<Resource>.ts` or `Types/<Resource>.ts`

### Each layer's responsibility

- **API routes**: validate input, apply rate limiting, call the use case, return HTTP response — no business logic
- **Actions**: call `httpClient` from `src/lib/http.ts`, handle errors, return typed result
- **Pages**: call the API through a client of `src/client/api/`, in `useEffect` for the reads, and manage local state with `useState`; the only action left adds a person

### Tests — mandatory

Every new file must have a corresponding test file created at the same time. The one exception is a file that declares only types, such as a port (`src/core/ports/*`) or a domain type with no logic: `npm run type-check` covers it, and so do the tests of its implementations and of the use cases that consume it. Annotate each implementation with the port's type (`const systemClock: Clock`, `(): GloseRepository =>`) so that `tsc` checks it conforms. A test that only repeats a signature with `expectTypeOf` adds nothing: Vitest does not run it outside its `typecheck` mode, `tsc` already checks the annotated implementations, and the repeated signature cannot fail unless the declaration changes too.

Test files mirror the source path under `__tests__/`:

| Source file                       | Test file                                        |
| --------------------------------- | ------------------------------------------------ |
| `src/pages/about.tsx`             | `__tests__/src/pages/about.test.tsx`             |
| `src/pages/api/gloses.ts`         | `__tests__/src/api/gloses.test.ts`               |
| `src/lib/rate-limiter.ts`         | `__tests__/src/lib/rate-limiter.test.ts`         |
| `src/client/api/gloses-api.ts`    | `__tests__/src/client/api/gloses-api.test.ts`    |
| `src/components/navbar.tsx`       | `__tests__/src/components/navbar.test.tsx`       |
| `src/core/domain/models/Glose.ts` | `__tests__/src/core/domain/models/Glose.test.ts` |

Note: API routes map to `__tests__/src/api/` (not `__tests__/src/pages/api/`).

### Never

- Export types from API route files — put them in `src/core/domain/`
- Put parsing or business logic inside an API route
- Call `fetch()` directly from a page — use a client of `src/client/api/` (an action to add a person, not migrated yet)
- Import from `src/pages/api/` in pages or components
- In new code: import an adapter, `next`, `pg` or `src/lib/` from `src/core/`, instantiate an adapter outside `src/composition/`, or `throw` an expected error instead of returning a `Result`
- Create a source file without its test file, unless it declares only types (see above)
