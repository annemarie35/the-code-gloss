# Architecture de code-gloss

Toute l'application suit l'[architecture cible](architecture-cible.md) (hexagonale).

## Vue d'ensemble

```mermaid
flowchart LR
    subgraph Browser["Navigateur"]
        P_index["pages/index.tsx"]
        P_rss["pages/rss.tsx"]
        P_feeds["pages/feeds.tsx"]
        P_people["pages/people.tsx"]
        Client["client/api<br/>gloses-api.ts, feeds-api.ts, people-api.ts, ask-api.ts"]
    end

    subgraph Driving["Adaptateurs entrants"]
        Routes["pages/api<br/>gloses.ts, rss.ts, feeds.ts, feeds/[id]/items.ts, people.ts, ask.ts<br/>(origine, rate limit)"]
        Controllers["adapters/api<br/>gloses-controller.ts, feeds-controller.ts, people-controller.ts, ask-controller.ts<br/>+ adapters/presenters"]
        Mcp["mcp/stdio.ts<br/>adapters/mcp/create-mcp-server.ts"]
    end

    Core{{"<b>Cœur</b> — src/core<br/>usecases/gloses : list, search, add, ask<br/>usecases/feeds : list, subscribe, unsubscribe, read<br/>usecases/people : list, add, delete<br/>domain, ports"}}

    subgraph Driven["Adaptateurs sortants — src/infrastructure"]
        PgRepos["postgres<br/>pg-glose-repository.ts<br/>pg-feed-subscription-repository.ts<br/>pg-person-repository.ts"]
        Reader["rss/http-feed-reader.ts"]
        Assistant["claude/claude-glossary-assistant.ts"]
    end

    DB[("PostgreSQL")]
    Ext(["Flux RSS externes"])
    Claude(["API Claude"])

    P_index & P_rss & P_feeds & P_people --> Client
    Client -- HTTP --> Routes --> Controllers --> Core
    Mcp --> Core
    Core --> PgRepos --> DB
    Core --> Reader --> Ext
    Core --> Assistant --> Claude
```

`src/composition/` construit les adaptateurs et les injecte. Il n'est pas dessiné.

## Écarts au modèle cible

- La connexion et les requêtes SQL restent dans `infra/database/` (`connectionPool.ts`, `sql_queries.ts`).
- Le limiteur de débit reste dans `src/lib/rate-limiter.ts`.
