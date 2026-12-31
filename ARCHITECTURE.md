# ARCHITECTURE.md — code-gloss

Before creating any new file, read an existing similar file to understand the pattern.

### Hexagonal architecture (ports and adapters)

The whole application follows `documentation/architecture-cible.md`: gloses, people, feed subscriptions, the question box (`/api/ask`) and the MCP server. Use the feeds slice as the reference. The plans of each migration are in `plans/done/`.

```
pages/api/feeds.ts ─▶ adapters/api/ ─┐                      ┌─▶ ports/feed-subscription-repository ◀─ infrastructure/postgres/…
                                    ├─▶ usecases/feeds/* ──┼─▶ ports/feed-reader                  ◀─ infrastructure/rss/…
mcp/stdio.ts ──────▶ adapters/mcp/ ─┘   (domain/feed)      └─▶ ports/clock                        ◀─ infrastructure/system-clock
```

**Dependency rule.** Dependencies point inwards only.

- `src/core/` imports nothing from `next`, `react`, `pg`, the Node modules (`node:fs`, `path`…), `infra/`, `src/adapters/`, `src/infrastructure/` or `src/composition/`. It speaks to the outside world only through its ports. Calls no I/O (fetch, process.env). There is no exception. ESLint enforces the rule (`no-restricted-imports` on `src/core/**` in `eslint.config.mjs`, cases in `__tests__/eslint.config.test.ts`), for `@/` aliases, package names, relative paths that climb out of the core (`../../../infrastructure/…`) and dynamic `import()`, the last through `no-restricted-syntax`.
- Adapters import the core, never the other way round. A driving adapter never imports a driven one: the container connects them.
- `src/client/api/`, `src/components/` and the pages (`src/pages/`, `api/` aside) run in the browser: they call the API over HTTP. From the core, they import only `src/core/domain/` (types, constants and pure functions, such as `THEMES`, `themeLabel` or `filterByThemes`) and `Result` from `src/core/shared/`; from the adapters, only the DTO types of the presenters, with `import type`. Never a use case, a port, its implementation or a container. One exception: `getStaticProps` runs on the server at build time and Next strips it from the browser bundle, so it may call a container (`src/pages/api-documentation.tsx`), never an adapter. ESLint enforces the rule in these folders and in `src/helpers/`, cases in `__tests__/eslint.config.test.ts`; a new page that calls a container from `getStaticProps` is added to the exception in `eslint.config.mjs`.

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

**Validating an input: zod for the shape, the domain for the rules.**

- The controller checks the shape with zod: `parseId` (`parse-id.ts`) for an id, `parseBody(schema, req.body)` (`parse-body.ts`) for a body. A wrong shape answers 400 `invalid-request`, with a French message and never the text of zod. `people-controller.ts` is the example; the gloses, the feeds and the questions still parse their body by hand (#204).
- The domain checks the business rules (required fields, lengths, allowed addresses) and returns its own error, such as `invalid-person`. It never imports zod, so that its rules hold for every entry point. Leave a missing field optional in the schema when the domain has a message for it.
- Use `safeParse`, never `parse`: an invalid input is an expected error. Zod stays on the server, out of the code of the browser.

**Composition.**

- Adapters are instantiated only in `src/composition/` (`container.ts`, plus a dedicated container per heavy SDK). Routes and pages never build an adapter themselves; the only exception is the `src/mcp/stdio.ts` entry point, which builds the MCP server from `createMcpDeps`.
- A route that needs a heavy SDK gets its own container loaded only by that route (`ask-container.ts`), so that `container.ts` keeps the MCP and Claude SDKs out of the other routes. `api-documentation-container.ts` does the same for `yaml`.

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

Keep the plan in `plans/` as a checkbox list, named `NNN_<topic>.md`: the next number after the highest one of `plans/` and `plans/done/` (`000` is the oldest). A plan keeps its number when it moves to `plans/done/`.

### Naming rules

- **API routes**: named after the resource (`gloses.ts`, `people.ts`, `feeds.ts`) — never `fetch-something.ts` or `get-something.ts`
- **API clients**: `src/client/api/<resource>-api.ts`
- **Form actions**: `<form>-action.ts` next to its form in `src/components/`, such as `people-form-action.ts`
- **Domain types**: `src/core/domain/<slice>/<Entity>.ts` (`models/` holds older ones)

### Each layer's responsibility

- **API routes**: check the method, read-only mode and origin, apply rate limiting, then delegate to the controller — no parsing, no business logic
- **Form actions** (`useActionState`): turn the `FormData` into a request, call the client of `src/client/api/`, return the message or the error to display
- **Pages**: call the API through a client of `src/client/api/`, in `useEffect` for the reads, and manage local state with `useState`

### Tests — mandatory

Every new file must have a corresponding test file created at the same time. The one exception is a file that declares only types, such as a port (`src/core/ports/*`) or a domain type with no logic: `npm run type-check` covers it, and so do the tests of its implementations and of the use cases that consume it. Annotate each implementation with the port's type (`const systemClock: Clock`, `(): GloseRepository =>`) so that `tsc` checks it conforms. A test that only repeats a signature with `expectTypeOf` adds nothing: Vitest does not run it outside its `typecheck` mode, `tsc` already checks the annotated implementations, and the repeated signature cannot fail unless the declaration changes too.

Test files mirror the source path under `__tests__/`:

| Source file                               | Test file                                                |
| ----------------------------------------- | -------------------------------------------------------- |
| `src/pages/about.tsx`                     | `__tests__/src/pages/about.test.tsx`                     |
| `src/pages/api/gloses.ts`                 | `__tests__/src/api/gloses.test.ts`                       |
| `src/infrastructure/http/rate-limiter.ts` | `__tests__/src/infrastructure/http/rate-limiter.test.ts` |
| `src/client/api/gloses-api.ts`            | `__tests__/src/client/api/gloses-api.test.ts`            |
| `src/components/navbar.tsx`               | `__tests__/src/components/navbar.test.tsx`               |
| `src/core/domain/theme/Theme.ts`          | `__tests__/src/core/domain/theme/Theme.test.ts`          |

Note: API routes map to `__tests__/src/api/` (not `__tests__/src/pages/api/`).

### Never

- Export types from API route files — put them in `src/core/domain/`
- Put parsing or business logic inside an API route
- Call `fetch()` directly from a page — use a client of `src/client/api/`
- Import from `src/pages/api/` in pages or components
- Import an adapter, `next` or `pg` from `src/core/`, instantiate an adapter outside `src/composition/`, or `throw` an expected error instead of returning a `Result`
- Create a source file without its test file, unless it declares only types (see above)
