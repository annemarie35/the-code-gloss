# Plan — Books page, added by ISBN

> Issue [#286](https://github.com/annemarie35/the-code-gloss/issues/286) · branch `feat/books-page`

## Context

The gloses, quotes and people often point to a book, and `documentation/RESSOURCES.md` lists 37 of them, but the app has nowhere to keep them. The Books page follows the Food slice (`plans/done/035_page-food.md`): list, add, edit, delete, a cover copied by the server, zod in the controller. The new page, its form and its messages are in English.

## Decisions (validated on 2026-12-31)

1. **Open Library only**, behind a `BookMetadataProvider` port (`findByIsbn(isbn13)`), so that Google Books or the BnF can be added later without touching the core. No API key.
2. **Two steps**: a small "Find a book" form (ISBN, "Look up" button) calls `GET /api/books/isbn/[isbn]` and prefills the "Add a book" form; the user reviews, completes and saves with `POST /api/books`. The add form keeps its own ISBN field, so manual entry works when Open Library does not know the book or does not answer.
3. **No cache** of the Open Library answers: one lookup per click, under its own rate limit.
4. **No links** to `people` or to the gloses here: a separate issue (with #280).
5. **User-Agent** sent to Open Library: `the-code-gloss (+https://github.com/annemarie35/the-code-gloss)`, no personal address.
6. **The Open Library request goes through `guardedDownload`** (5 s, 1 MiB, SSRF guard), and its JSON is checked with zod in the adapter before being read: it is external data.
7. **The cover reuses the Food thumbnail fetcher** (`ThumbnailFetcher`, `httpThumbnailFetcher`): the lookup returns the `cover.medium` address of Open Library, kept in a "Cover address" field of the form, and the server copies it on save. PNG, JPEG, WebP or GIF recognised from their first bytes, `book_covers` (BYTEA), `GET /api/books/[id]/cover` with the Food headers (`nosniff`, `default-src 'none'`, `private, max-age=31536000, immutable`, `?v=`). The thumbnail errors become `invalid-cover` (400) and `cover-unavailable` (502) with English messages. The CSP is unchanged.
8. **Fields**: ISBN (required, stored as ISBN-13, unique), title (required, 300), subtitle (300), authors (one text, such as `Kent Beck, Cynthia Andres`, 300, like the `author` of Food; Open Library's list joined with `, `), publisher (200), year (integer), page count (integer), note (2000), tags, themes. `created_at` and `updated_at` set by the server.
9. **Routes**, on the Food model: `GET` and `POST /api/books`, `PUT` and `DELETE /api/books/[id]` (as in the issue, chosen on 2026-12-31 over the `?id=` of `/api/food`), `GET /api/books/isbn/[isbn]`, `GET /api/books/[id]/cover`.
10. **Errors**: `invalid-request`, `invalid-book`, `invalid-isbn`, `invalid-cover` 400; `book-not-found`, `book-metadata-not-found` 404; `duplicate-isbn` 409; `too-many-*` 429; `book-metadata-unavailable`, `cover-unavailable` 502 (reason in the logs). An invalid ISBN never reaches Open Library.
11. **Guards**: `${ip}:book-lookup` 10 a minute, `${ip}:book-write` 10 (POST, PUT), `${ip}:book-delete` 30, `${ip}:book-cover` 300. `READ_ONLY` refuses the writes **and the lookup**: on a public read-only site, anonymous visitors must not use the server to call Open Library.
12. **Seeds** from the `BOOKS` section of `RESSOURCES.md`: a later plan, each ISBN having to be checked one by one.
13. **e2e**: a fake Open Library on port 4300 (`integration-tests/support/open-library-server.ts`), like the fake Claude; `OPEN_LIBRARY_BASE_URL` set by the `webServer` only, never in `.envrc`. Its cover is the PNG of the fixture server (port 4100), let through by `FEED_READER_ALLOWED_ADDRESSES=127.0.0.1`.

## Modern Web Guidance

Skill run on 2026-12-31, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, from the repository root.

| Need                 | Query                          | Guides kept                                                         |
| -------------------- | ------------------------------ | ------------------------------------------------------------------- |
| ISBN field           | `numeric code input field`     | `forms`                                                             |
| Field errors         | `form input validation errors` | `forms`, `accessible-error-announcement`                            |
| Lookup that prefills | `lookup button prefill form`   | `forms` (the others are autofill guides)                            |
| Cover placeholder    | `cover image placeholder`      | none new: Food already applies `card` and `optimize-image-priority` |

Guide read (`retrieve`): `forms`. The card, the edit dialog, the field errors (`useUserInvalid`) and the images reuse what was accepted for Food, with the same departures.

- ISBN field: `type="text"`, `autoComplete="off"`, `autoCorrect="off"`, `autoCapitalize="none"`, `spellCheck={false}`, `enterKeyHint="search"` on the lookup form, `pattern="[0-9Xx\- ]{10,17}"`, `maxLength={17}`, and a help text linked by `aria-describedby` ("10 or 13 digits, hyphens and spaces allowed") (Modern Web Guidance : forms, « Autofill and Input Hints », « Constraints and Validation »)
- **Departure from `forms`**: no `inputmode="numeric"`, which the guide recommends for codes: an ISBN-10 can end with `X`, which the numeric keyboard of iOS does not have
- Year and page count: `type="text"`, `inputMode="numeric"`, `pattern="\d{1,4}"` / `pattern="\d{1,5}"`, never `type="number"` (Modern Web Guidance : forms, « Autofill and Input Hints »)
- The lookup result is announced in a `role="status"` ("Found: Domain-Driven Design. Review the fields below, then add the book."), its error in a `role="alert"`, and the "Look up" button goes `aria-disabled` while sending, never disabled beforehand (Modern Web Guidance : forms, « JavaScript and AJAX », « Constraints and Validation »)
- After a successful lookup, the add form is rendered again with the found values (a React `key`), and focus moves to its title field, so the user reviews from the top

## Steps (TDD, one commit per step)

- [x] **1. Domain**: `src/core/domain/book/`: `isbn.ts` (`normalizeIsbn`, ISBN-10 and ISBN-13 check digits, 10 → 13), `Book.ts`, `NewBook.ts` (`createBook(input, now): Result<NewBook, InvalidBook | InvalidIsbn>`), `BookMetadata.ts`, `book-errors.ts`; the `throw` rule of ESLint extended to `src/core/{domain,usecases}/book/`, with its case in `__tests__/eslint.config.test.ts`
- [x] **2. Ports**: `book-repository.ts` (`findAll`, `findById`, `save`, `update`, `delete`, `findCover`; `save` returns `duplicate-isbn`, `update` returns `book-not-found` or `duplicate-isbn`, the cover as the Food `Thumbnail`) and `book-metadata-provider.ts` (`findByIsbn(isbn13)`)
- [x] **3. Use cases** with `inMemoryBookRepository` and `fakeBookMetadataProvider` in `__tests__/fakes/`: `look-up-book`, `list-books`, `add-book`, `update-book` (keeps, replaces or removes the cover), `delete-book`, `read-book-cover`, `copy-cover`; `src/core/domain/book/cover.ts` checks the cover address and turns the thumbnail errors into English cover errors
- [x] **4. Open Library adapter**: `src/infrastructure/open-library/open-library-book-metadata-provider.ts` over `guardedDownload`, zod check of the answer, tested against a local `node:http` server (found, unknown, invalid JSON, 500, timeout)
- [x] **5. Schema**: tables `books` (`isbn` `UNIQUE`, `themes` `CHECK`) and `book_covers` in `migrations.sql`, cases in `migrations.test.ts`, `book_themes_check` in `Theme.test.ts`
- [x] **6. Postgres adapter**: `pg-book-repository.ts` with CTEs, the list without the bytes, `23505` turned into `duplicate-isbn` (`npm run test:db`)
- [x] **7. Controller**: `books-controller.ts`, `book-error-status.ts`, `book-presenter.ts` (DTO with `coverUrl`), zod schemas; `parseBody` takes English messages (`ENGLISH_BODY_MESSAGES`) and `orInternalError` a message, both French by default
- [x] **8. Container and routes**: `container.ts` (`OPEN_LIBRARY_BASE_URL`, the SSRF allowlist of the feeds), `src/pages/api/books.ts`, `books/[id]/index.ts`, `books/isbn/[isbn].ts`, `books/[id]/cover.ts`, their tests, `documentation/api/openapi.yaml` and the Postman collection; the read-only answer in English (`ENGLISH_READ_ONLY_RESPONSE`)
- [x] **9. Client**: `src/client/api/books-api.ts` (`lookUpBook`, `listBooks`, `addBook`, `updateBook`, `deleteBook`)
- [x] **10. Components**: `book-lookup-form.tsx`, `book-fields.tsx`, `book-form.tsx` and `book-form-action.ts`, `book-add-section.tsx` (the lookup prefills the form, which is remounted with the values found, then emptied once the book is added; the success message stays in the section), `book-card.tsx`, `book-list.tsx` (theme filter, count in a `role="status"`), `book-edit-dialog.tsx`, on the Food ones, in English; `DeletionDialog` takes `language="en"` and `formatDate` a locale
- [x] **11. Page and menu**: `src/pages/books.tsx` ("Books · The Code Gloss"), the "Books" link after "Food" in `LINKS`, and the collapsed-menu threshold (1240 px) measured again with one more link
    - Measured in Chromium (Playwright): with Books, the links never fit on the line of the brand in the 1160 px header, at any window width. The header goes to `max-w-[1240px]` and the desktop links to `px-2` (was `px-2.5`): they fit from a 1266 px window, so the menu button folds them below 1280 px (`min-[1280px]`, was 1240), and a 1280 px laptop, the size of Playwright's Desktop Chrome, keeps them in the bar. A first try at 1320 px put 4 other e2e behind the menu button. The e2e check 1279 and 1280 px
- [x] **12. e2e**: `integration-tests/books.spec.ts` with the fake Open Library: lookup that prefills, unknown ISBN then manual entry, Open Library unavailable, invalid ISBN, add with cover, duplicate ISBN, edit, delete; `clearBooks` in `prepare-database.ts`. The whole suite passes (123 tests)
- [x] **13. Wrap-up**: `CLAUDE.md` (Books section, `OPEN_LIBRARY_BASE_URL`), check in the real browser (`/verify`), contrasts measured, plan moved to `plans/done/`
    - `npm run database:migrations` applied to the dev database (tables `books` and `book_covers`)
    - `/verify` on `npm run dev`, Chromium, against the real Open Library: the ISBN 978-0-321-12521-7 prefills every field (Open Library gives 2008 for this edition), the book is added with its cover copied (154 × 210 JPEG served by `/api/books/1/cover`), edited in the dialog and deleted; no console error; the links stay in the bar at 1280 px and fold behind the menu button at 1279 px; 375 px renders in one column. The test row was deleted
    - Contrasts measured from the computed colours: every text of the page is at 4.5:1 or more (lowest: the buttons, 4.99:1); only "The" of the brand is lower (3.32:1, 24 px large text, unchanged by this plan)
    - Seen during the check, left for later: the lookup status ("Found: …") stays after the book is added
