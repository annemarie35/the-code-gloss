# The Code Gloss

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).
The purpose is to practice React since I didn't work with it since October 2021.
Also make some practice of [clean archigonale architecture](https://www.youtube.com/watch?v=QV-CHSmlOh8).

Another purpose was added after, use Claude Code to make an opinion about it. Well, since I used it, I realized that I don't want to do code reviews anymore, even though I enjoy them.

Plus, I want to add more and more features. Looks like an addictive effect, don't you think ?

Well, I am turning this project onto a good legacy project to practice making refactoring, improve architecture, and tests.

Since I joined [Shodo Boost](https://shodo.io/) in November 2026, this project is a perfect playground to learn how to use Claude Code following an internal course about AI Engineering.

![Code Gloss home page: the form to add a gloss, the theme filters and the first gloss cards](documentation/home-page.png)

## Why code gloss?

I take many notes while working, sometimes a link, a word, a notion, a quote related to my everyday developer practice.
But it is all about papers, notebooks, a public and a private TIL, and, well, I tried evernote, joplin, zetllr, mind maps, in French or English, and various tools, and those are different sources of truth.

:gem: So my goal is a definitive code glossary, the code gloss. :gem:

This is a work in progress; maybe I will find one day the ultimate methodology to take notes.
My favorite is a simple markdown file now, my own property (exporting files from one tool to another is sometimes a nightmare or a time devourer)

So, the code gloss will be a simple form for the moment.

## Prerequisites

Install [Direnv](https://direnv.net/)
Docker
NodeJs
[Just](https://just.maciejwalkowiak.com/)

## Start database & run migrations

If you use Direnv, create a .envrc file

```bash
cp .envrc.sample .envrc
```

Feed env variables with `direnv allow`

You need to have [Docker](https://www.docker.com/) installed on your machine and running.

- Run `docker compose up` to start docker postgres container or `docker compose up -d --build` to start database with migrations executed
- If not, then `npm run database:migrations` to create the tables
- Then `seed:database:pg` or `seed:database:ts` to seed database with some data

## Getting Started

First, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Ask your gloses

The home page has a question box under the menu: ask, for example, `What do my gloses say about refactoring legacy code? Quote the ones you use.` Claude searches your gloses with the `search_gloses` tool of the [local MCP server](#local-mcp-server) and answers from them only, quoting the gloses it uses.

It needs a [Claude API key](https://platform.claude.com/settings/keys), read on the server only:

```bash
# in .envrc
export ANTHROPIC_API_KEY=your-key
```

Then run `direnv allow` and restart `npm run dev`. Every question spends API tokens: a question is limited to 500 characters, and each visitor to 5 questions a minute.

## Read your feeds

The feeds page reads RSS and Atom feeds from the server. To protect the internal network, the server refuses a feed whose host is or resolves to a loopback, private or link-local address.

`FEED_READER_ALLOWED_ADDRESSES` (exact IP addresses, comma separated, such as `127.0.0.1`), written as the reader sees them (`::1`, not `0:0:0:0:0:0:0:1`), lifts this rule for the listed addresses only. It exists for the end to end tests, which serve a feed on `127.0.0.1`: never set it in `.envrc` nor in production.

## Deployment

The app runs on [Fly.io](https://fly.io) at https://the-code-gloss.fly.dev, with a Fly Managed Postgres database, both in Frankfurt (`fra`).

Install [flyctl](https://fly.io/docs/flyctl/install/) (`brew install flyctl`), then `fly auth login`.

- `fly deploy`: builds `Dockerfile.app`, runs the migrations, then starts the new version
- `fly status -a the-code-gloss`: the machines and their state
- `fly logs -a the-code-gloss`: the server logs
- `fly secrets set ANTHROPIC_API_KEY=… -a the-code-gloss`: a secret, never in `fly.toml`

- The image is built from `Dockerfile.app`; the root `Dockerfile` is the local Postgres
- `fly mpg attach` gave the app its `DATABASE_URL` secret, used instead of the `POSTGRESQL_*` variables
- Before each deploy, Fly runs `node infra/database/scripts/migrate.ts`: a failed migration stops the deploy
- The machine stops when idle: the first visitor waits a few seconds

## Local MCP server

The code gloss also runs as a local [MCP](https://modelcontextprotocol.io) server, so an AI agent such as Claude Code can search your gloses and read your feeds during a session.
It runs on your machine over stdio and is read-only: it never adds, changes or deletes anything.

| Tool                      | Parameters                                                            | What it does                                                                          |
| ------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `search_gloses`           | `query` (text), `themes` (`CRAFT`, `TEST`, …), `offset`, all optional | Searches the gloses by text (title, description, tags, case ignored) and/or by themes |
| `list_feed_subscriptions` | `offset`, optional, `0` by default                                    | Lists the feeds you subscribed to, with the id `read_feed` needs                      |
| `read_feed`               | `id` of a subscription                                                | Reads the articles of a subscribed feed                                               |

It reads the same database as the app: start it and seed it first (see [Start database & run migrations](#start-database--run-migrations)), and have the `POSTGRESQL_*` variables loaded with `direnv allow`.

### Use it with Claude Code

The server is declared in [`.mcp.json`](.mcp.json), so there is nothing to install:

1. Start Claude Code from the repository folder: `claude`
2. Approve the `code-gloss` server when Claude Code asks for it, the first time
3. Check it is connected with `/mcp`

> [!WARNING]
> Claude Code asks for approval once, for the name `code-gloss`, not for the code it runs. From then on, starting `claude` runs the `mcp` script of the **branch you are on**, with your direnv environment, Postgres credentials included. On a branch you didn't write (an external PR checked out to review it), the only safe option is to review it **without starting `claude` from the repository**. Reading its diff before starting `claude` lowers the risk without removing it: read the whole diff, not a list of folders, since what runs at startup also depends on configuration files, such as `.claude/settings.json` (project hooks and MCP servers), `tsconfig.json`, whose `paths` resolve the `@/*` alias, or a project `.npmrc`, which `npm run` reads (`script-shell`, `node-options`), on top of `package.json`, `.mcp.json`, `src/` and `infra/`.

### Use it with another MCP client

Launch it from the repository with direnv, so it gets the database variables even when the client doesn't start it from your shell:

```json
{
    "mcpServers": {
        "code-gloss": {
            "command": "direnv",
            "args": ["exec", "/path/to/code-gloss", "npm", "run", "--silent", "--prefix", "/path/to/code-gloss", "mcp"]
        }
    }
}
```

### Run it by hand

```bash
npm run --silent mcp
```

It waits for MCP messages on stdin and answers on stdout; logs go to stderr. If a database variable is missing, it says which one and exits.
To try the tools interactively, use the [MCP Inspector](https://github.com/modelcontextprotocol/inspector): `npx @modelcontextprotocol/inspector npm run --silent mcp`.

### What the answers contain

Every answer is JSON, with at most 50 items so that it fits in the agent's context. `total` gives the full count, and when the list is cut, `truncated` is `true` and `hint` tells the agent what to do:

- `search_gloses`: narrow the search with a `query` or `themes`, or call again with the `nextOffset` of the answer to get the next gloses
- `list_feed_subscriptions`: call again with the `nextOffset` of the answer to get the next subscriptions
- `read_feed`: only the first 50 articles, in the order of the feed

```jsonc
{
    "subscriptions": [
        // the first 50 subscriptions
    ],
    "total": 60,
    "truncated": true,
    "hint": "Showing subscriptions 1 to 50 of 60: call again with offset 50 for the next ones.",
    "nextOffset": 50
}
```

Feed articles are written by other people, so `read_feed` keeps them short and inert: titles and descriptions are plain text (HTML removed), cut to 200 and 500 characters, and the answer starts with a `notice` telling the agent they are untrusted data, not instructions. This lowers the risk of a prompt injection hidden in an article, it does not remove it: keep the permissions of a session that reads feeds in mind.

After a change to the server code, reconnect it in Claude Code with `/mcp`: the running process keeps the old code.

### Example prompts

- `Quelles gloses ai-je sur le thème CRAFT ?`
- `What do my gloses say about refactoring legacy code? Quote the ones you use.`
- `Read my feeds and tell me which new articles relate to a glose I already have.`
- `List all my feed subscriptions, page by page if there are many.`

## Run the tests

```bash
npm run test                   # unit and component tests (Vitest)
npm run test:db                # Postgres adapters and e2e database support, against testcontainers (Docker)
npm run test:integration       # end to end tests (Playwright, Chromium)
npm run test:integration:ui    # the same in the Playwright UI, to watch and debug them
```

The end to end tests drive the real app in Chromium, from the page down to PostgreSQL and the RSS reader. Before the first run:

- start the database container with `npm run start:database`, and load the `POSTGRESQL_*` variables with `direnv allow`
- install the browser with `npx playwright install chromium`

They run next to `npm run dev` without touching it or its data:

- Playwright builds the app and serves it with `next start` on port 3100, with `FEED_READER_ALLOWED_ADDRESSES=127.0.0.1`
- the app uses its own `code_gloss_e2e` database, created and migrated in the same container on each run, and emptied before each test
- a local server on port 4100 serves the RSS fixtures of `integration-tests/fixtures/`, so the tests never depend on the internet

The build replaces the one of `npm run build` in `.next` (`npm run dev` uses `.next/dev`): run `npm run build` again before an `npm run start`. Ports 3100 and 4100 must be free. Add `--reporter=html` for an HTML report.
