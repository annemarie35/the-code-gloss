# Architecture de code-gloss

Les flux, les gloses, la boîte à questions et la lecture des personnes suivent l'[architecture cible](architecture-cible.md) (hexagonale). L'ajout et la suppression d'une personne passent encore par le flux en couches.

## Gloses, flux, questions et lecture des personnes : architecture hexagonale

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
        Routes["pages/api<br/>gloses.ts, rss.ts, feeds.ts, feeds/[id]/items.ts, people.ts (GET), ask.ts<br/>(origine, rate limit)"]
        Controllers["adapters/api<br/>gloses-controller.ts, feeds-controller.ts, people-controller.ts, ask-controller.ts<br/>+ adapters/presenters"]
        Mcp["mcp/stdio.ts<br/>adapters/mcp/create-mcp-server.ts"]
    end

    Core{{"<b>Cœur</b> — src/core<br/>usecases/gloses : list, search, add, ask<br/>usecases/feeds : list, subscribe, unsubscribe, read<br/>usecases/people : list<br/>domain, ports"}}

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

## Ajout et suppression d'une personne : flux en couches

```mermaid
flowchart LR
    Page["pages/people.tsx<br/>components/people-form.tsx"] --> Action["actions/people-actions.ts<br/>(httpClient)"]
    Action -- HTTP --> Route["pages/api/people.ts<br/>(POST, DELETE)"]
    Route --> Usecases["core/domain/usecases<br/>add-person.ts, delete-person.ts"]
    Usecases --> Repo["infra/repositories/person_repository.ts"]
    Repo --> Pool["infra/database/connectionPool.ts"] --> DB[("PostgreSQL")]
```

## Écarts au modèle cible

- Les use cases `addPerson` et `deletePerson` importent leur repository depuis `infra/` : ce sont les deux dernières exceptions à la règle de dépendance du cœur (`toleratedCoreImports` dans `eslint.config.mjs`).
- La connexion et les requêtes SQL restent dans `infra/database/` (`connectionPool.ts`, `sql_queries.ts`).
