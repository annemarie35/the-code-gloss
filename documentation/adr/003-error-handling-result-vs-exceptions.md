# ADR 003 — Expected errors are values (`Result`), exceptions are for the unexpected

- **Date**: 2026-12-01
- **Status**: Accepted
- **Diagram**: [how an error goes through the feeds slice](../gestion-erreurs.md), layer by layer and end to end

## Context

code-gloss has no written rule for error handling. The feeds slice, the first one built with the target architecture (`documentation/architecture-cible.md`), uses exceptions everywhere:

- `src/core/domain/feed/feed-errors.ts` defines four classes that extend `Error`: `InvalidFeedSubscriptionError`, `FeedAlreadySubscribedError`, `FeedSubscriptionNotFoundError` and `FeedUnavailableError(url, reason)`.
- `createFeedSubscription` throws on an empty, malformed, non-http(s) or too long URL. `subscribeToFeed` throws on a duplicate, and `readFeed` throws on an unknown id. The `FeedReader` port says only in a comment that `read` throws `FeedUnavailableError`, and nothing in its type says so.
- `src/adapters/api/feeds-controller.ts` has one `try/catch` per action and maps errors to 400, 409, 404 or 502 with `instanceof`. Its four generic `catch` blocks return 500 **without logging the error**. The `reason` of an unavailable feed is kept away from the client on purpose, but it is not logged either, so it is lost.
- `src/adapters/mcp/create-mcp-server.ts` repeats the `instanceof` checks in `answer`.
- `src/client/api/feeds-api.ts` goes through `src/lib/http.ts`, which drops the status and the body of the response. The 400 and 409 messages of the API never reach `/feeds`. The page duplicates the duplicate check with its own text, and shows the same message for a 404 and a 502.

Two articles by Pierre Top (OCTO, 2024) framed the choice. They are summarized in `documentation/second-brain/30-sources/considered-harmful-octo.md` and `exceptions-retour-du-goto-octo.md`:

- there is no universal answer between throwing and returning. A team chooses for its context and writes the choice down so it can be revisited;
- the useful grid has three scenarios: **nominal**, **alternative** (expected, even if it is not the happy path) and **exceptional** (rare, unforeseen). A frequent case is not an exception;
- a call to an external system with no SLA should return a typed response rather than let an exception travel.

In this context, the "alternative" cases are not rare. Remote feeds go down, time out or return HTML. Users paste invalid or duplicate URLs. Treating these as exceptions hides them from the signatures: the compiler cannot tell a caller that `readFeed` may fail, and every adapter has to remember the list of classes to catch.

## Decision

**Expected failures are returned as values; exceptions are kept for the unexpected.**

```ts
// src/core/shared/result.ts
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }
export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value })
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error })
```

Rules:

1. **Domain errors are plain values discriminated by `kind`**, a stable code. Each one carries a default French `message` and the data it needs (`url`, `id`, `reason`). Factories build them (`feedNotFound(id)`, …) so the messages are written once. There are no error classes for alternative cases.
2. **Entities, use cases and ports return a `Result`** for alternative cases. The possible errors are part of their type.
3. **Exceptions are for the exceptional only**: database down, unexpected SQL error, broken invariant, bug. They are not caught in the core.
4. **Inside an adapter, a local exception is allowed if it is converted at the boundary.** `http-feed-reader.ts` keeps `ReadError` and `BlockedAddressError` internally, and only `read` returns `err(feedUnavailable(url, reason))`.
5. **The core does not know HTTP.** Only adapters translate an error. The controller reads the status from a single typed table:

    ```ts
    const feedErrorStatus = {
        'invalid-url': 400,
        'already-subscribed': 409,
        'not-found': 404,
        unavailable: 502
    } satisfies Record<FeedError['kind'], number>
    ```

    Adding a `kind` without a status fails `npm run type-check`.

6. **The API answers `{ error: message, code: kind }`.** Clients (`src/client/api`, the MCP agent, the page) decide on `code`, never on the text.
7. **Exceptional errors are always logged, and their message is never exposed**: a generic 500 for the API, a generic message for MCP. The `reason` of an unavailable feed is logged on the server and not sent to the client, because it would help probe the network.

Classification of the feeds slice:

| Case                                                                                                        | Raised by                | Category                                                                                | `kind`               | HTTP        |
| ----------------------------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------- | -------------------- | ----------- |
| Empty, malformed, non-http(s) or longer than 500 characters URL                                             | `createFeedSubscription` | alternative (input)                                                                     | `invalid-url`        | 400         |
| Feed already subscribed, found by `findByUrl` or by the `UNIQUE` constraint (`23505`)                       | use case, repository     | alternative                                                                             | `already-subscribed` | 409         |
| Unknown subscription when reading                                                                           | `readFeed`               | alternative                                                                             | `not-found`          | 404         |
| Remote feed down, timeout, non-2xx status, wrong content type, too big, too many redirects, blocked address | `http-feed-reader.ts`    | alternative (external, no SLA)                                                          | `unavailable`        | 502         |
| Body without `url`, non-numeric id                                                                          | controller               | alternative (input, adapter)                                                            | `invalid-request`    | 400         |
| Unsubscribing an unknown id                                                                                 | `unsubscribeFromFeed`    | nominal: `DELETE` is idempotent, and "not subscribed" is the state the caller asked for | —                    | 200         |
| Database down, SQL error other than `23505`, bug                                                            | anywhere                 | exceptional                                                                             | —                    | 500, logged |

`listFeedSubscriptions` only has exceptional failures, so it keeps returning a plain value.

### Options considered

- **Keep exceptions and map them in one place**, as Pix does (`api/src/shared/domain/errors.js` and `shared/application/errors/` at commit `bd8faa6`). A Hapi `onPreResponse` hook maps 126 `DomainError` classes to HTTP statuses through lists of `instanceof`. We keep two ideas from it: the stable `code` on each error, and one place that maps errors to statuses. We reject the rest. Errors stay invisible in signatures, and an unmapped domain error silently becomes a 400. One shared file ends up holding every error, and some errors build their own response body (`getErrorMessage()`), which leaks presentation into the domain.
- **`Result` everywhere, including exceptional failures.** Every repository call would return a `Result` for a database that is down, which the caller cannot handle anyway. This adds noise to every signature for no decision.
- **A library such as `neverthrow`.** The type and two helpers are about ten lines. A dependency is not worth it until we need combinators such as `map` or `andThen`.

## Consequences

**Positive**

- The type of each use case lists how it can fail. Forgetting a case is a compile error, not a 500 found in production.
- One status table replaces the `instanceof` chains in the controller and in the MCP adapter.
- The page can tell "already subscribed", "not found" and "unreachable" apart, so it no longer needs its own copy of the domain message.
- Unexpected errors and unavailable feed reasons are logged instead of disappearing.

**Negative / constraints**

- Callers must check `ok` before using a value, which makes the code slightly longer than letting an exception travel.
- Two styles coexist until the gloses and people slices migrate: exceptions and `src/lib/http.ts` there, `Result` and `src/client/api/http-client.ts` in feeds.
- The boundary between "alternative" and "exceptional" is a judgment call. This ADR's table is the reference, and a new case needs a new row.

**Enforcement**

An ESLint `no-restricted-syntax` rule forbids `throw` in `src/core/domain/feed/**` and `src/core/usecases/feeds/**`, with a message pointing to this ADR (step 13 of `plans/done/006_gestion-erreurs.md`). It also covers the question box (`src/core/domain/question/**` and `src/core/usecases/gloses/ask-gloses.ts`, `plans/done/007_question-gloses.md`), new code written with `Result` from the start. It will be extended to each slice when it migrates.

**When to revisit**

Revisit this decision if any of these becomes true:

- the gloses or people slice migrates to the target architecture: apply the same rules and extend the lint rule;
- a case classified as alternative becomes rare enough to be exceptional, or the reverse;
- chaining `Result`s becomes verbose enough to justify combinators or a library.

## Follow-up

- **2026-12-07**: the gloses and people slices are migrated with the same rules, and `src/lib/http.ts` is gone. A single style is left: `Result` in the core and `src/client/api/http-client.ts` in the browser. The lint rule covers `src/core/domain/person/**` and `src/core/usecases/people/**`. The cases of a person are listed in [gestion-erreurs.md](../gestion-erreurs.md).
