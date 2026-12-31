# Architecture du serveur MCP — code-gloss

> 30 novembre 2026 · serveur MCP local en lecture seule (PR #132) · voir aussi [l'architecture cible](architecture-cible.md), [l'ADR 002](adr/002-glose-reader-find-all-and-filter-in-use-case.md) et l'usage dans le [README](../README.md#local-mcp-server)

Le serveur MCP permet à un agent (Claude Code, l'Inspector MCP ou tout autre client) de chercher dans les gloses et de lire les flux auxquels on est abonné, pendant une session.

- **Local** : il tourne sur le poste, lancé par le client comme un sous-processus.
- **Stdio** : il dialogue par stdin et stdout. stdout est réservé au protocole, donc tous les logs vont sur stderr.
- **Lecture seule** : les trois outils sont annotés `readOnlyHint` et n'appellent que des use cases de lecture. Ils n'écrivent rien, mais ne sont pas sans effet : `read_feed` fait une requête HTTP vers le site du flux à chaque appel, et ce site voit ton adresse IP et le moment de la lecture.

C'est le deuxième point d'entrée construit selon l'architecture cible, après les routes des abonnements aux flux. Les outils des flux **réutilisent les mêmes use cases et les mêmes adaptateurs secondaires** que ces routes : seul l'adaptateur d'entrée change. `search_gloses` s'appuie sur un use case et un repository propres (`searchGloses`, `pgGloseRepository`), qu'aucune route n'appelle directement. La route `POST /api/ask` (boîte de question de la page d'accueil) passe par le serveur MCP lui-même : `src/composition/ask-container.ts` le relie à un client MCP dans le même processus (`InMemoryTransport`), et Claude n'y reçoit que `search_gloses` ([plan](../plans/done/007_question-gloses.md)).

## Vue d'ensemble

Les flèches pleines sont des imports chargés à l'exécution. Les flèches pointillées roses sont soit des imports de type seul (`import type`, rien n'est chargé), soit une implémentation vers le port qu'elle implémente.

```mermaid
flowchart TB
    Client["Client MCP<br/>(Claude Code, Inspector…)"]

    subgraph Entry["Point d'entrée · src/mcp/"]
        Stdio["stdio.ts<br/>vérifie POSTGRESQL_*, serveStdio,<br/>arrêt (stdin fermé, SIGINT, SIGTERM)"]
    end

    subgraph Comp["Composition · src/composition/"]
        Deps["container.ts<br/>createMcpDeps()"]
    end

    subgraph Adapters["Adaptateurs d'entrée · src/adapters/"]
        Server["mcp/create-mcp-server.ts<br/>outils, schémas zod, pagination, erreurs"]
        ItemPres["presenters/feed-item-presenter.ts<br/>texte brut, troncature, liens sûrs"]
        SubPres["presenters/feed-subscription-presenter.ts"]
    end

    subgraph Core["Cœur · src/core/"]
        UCs["usecases<br/>searchGloses · listFeedSubscriptions · readFeed"]
        Domain["domain<br/>Glose, Feed, FeedSubscription,<br/>parseFeed, erreurs métier"]
        Ports["ports<br/>GloseRepository · FeedSubscriptionRepository · FeedReader"]
    end

    subgraph Infra["Adaptateurs secondaires · src/infrastructure/"]
        PgGlose["postgres/pg-glose-repository.ts"]
        PgSub["postgres/pg-feed-subscription-repository.ts"]
        Http["rss/http-feed-reader.ts<br/>+ http/address-guard.ts (anti-SSRF)"]
    end

    Pool["infra/database/connectionPool.ts<br/>pool pg"]
    PG[("PostgreSQL")]
    Web(("Sites des flux"))

    Client <-->|"JSON-RPC sur stdin / stdout"| Stdio
    Stdio -->|"import dynamique,<br/>après la vérification"| Deps
    Stdio -->|"import dynamique"| Server
    Stdio -->|"listener 'error', end()"| Pool
    Deps --> UCs
    Deps --> PgGlose & PgSub & Http
    Server --> ItemPres & SubPres
    Server -.->|"import type GloseSearch"| UCs
    Server -->|"THEMES, erreurs métier"| Domain
    Deps -.->|"import type McpDeps<br/>(le SDK n'est pas chargé)"| Server
    UCs --> Ports & Domain
    PgGlose & PgSub -.->|implémente| Ports
    Http -.->|implémente| Ports
    PgGlose & PgSub --> Pool --> PG
    Http --> Web

    linkStyle default stroke-width:3px
    %% Dotted arrows in pink. Indices follow the link order above, each "A & B" counting as two links:
    %% update them when adding or moving a link
    linkStyle 10,12,15,16,17 stroke:#e83e8c,stroke-width:3px
```

## Les couches

| Couche                  | Fichier                                                                                               | Rôle                                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Point d'entrée          | `src/mcp/stdio.ts`                                                                                    | Démarre le process : vérifie les variables, branche le serveur sur stdio, ferme proprement |
| Composition             | `src/composition/container.ts` → `createMcpDeps()`                                                    | Assemble les use cases avec leurs adaptateurs Postgres et HTTP                             |
| Adaptateur d'entrée     | `src/adapters/mcp/create-mcp-server.ts`                                                               | Traduit un appel d'outil en appel de use case, et le résultat en réponse MCP               |
| Presenters              | `src/adapters/presenters/feed-item-presenter.ts`, `feed-subscription-presenter.ts`                    | Transforment les objets du domaine en DTO sûrs pour l'agent                                |
| Use cases               | `src/core/usecases/gloses/search-gloses.ts`, `feeds/list-feed-subscriptions.ts`, `feeds/read-feed.ts` | Règles métier, sans dépendance technique                                                   |
| Ports                   | `src/core/ports/glose-repository.ts`, `feed-subscription-repository.ts`, `feed-reader.ts`             | Interfaces dont les use cases ont besoin                                                   |
| Adaptateurs secondaires | `src/infrastructure/postgres/*`, `src/infrastructure/rss/http-feed-reader.ts`                         | Implémentent les ports avec `pg` et `http`/`https`                                         |

### Pourquoi `stdio.ts` est dans `src/mcp/` et pas dans `src/infrastructure/`

`stdio.ts` n'est ni un adaptateur ni de l'infrastructure : c'est un **point d'entrée**, au même titre que `src/pages/` pour Next. Il importe la composition, qui importe l'infrastructure. Placé dans `src/infrastructure/`, il créerait un cycle `infrastructure → composition → infrastructure`.

### Pourquoi `createMcpDeps()` est une fonction à part de `container`

`container` et `createMcpDeps()` sont deux exports du même fichier, `src/composition/container.ts` : il n'y a pas de fichier de composition propre au MCP. Les routes Next importent ce fichier. Il n'importe que le **type** `McpDeps` (`import type`), donc les routes ne chargent jamais le SDK MCP. Elles chargent en revanche `pgGloseRepository` et `searchGloses`, importés en haut du fichier alors que seul le MCP s'en sert pour l'instant. `createMcpDeps()` partage avec `container` le `feedSubscriptionRepository` et le `httpFeedReader`. `read_feed` profite ainsi de la même garde anti-SSRF que la route des flux.

## Les outils

| Outil                     | Entrée                                         | Use case                | Sortie (`structuredContent`)                                                                 |
| ------------------------- | ---------------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------- |
| `search_gloses`           | `query?`, `themes?` (enum `THEMES`), `offset?` | `searchGloses`          | `gloses`, `total`, `truncated`, et quand la liste est tronquée `hint` et `nextOffset`        |
| `list_feed_subscriptions` | `offset?`                                      | `listFeedSubscriptions` | `subscriptions`, `total`, `truncated`, et quand la liste est tronquée `hint` et `nextOffset` |
| `read_feed`               | `id` (entier positif)                          | `readFeed`              | `notice`, `title`, `items`, `total`, `truncated`, `hint?`                                    |

- **Validation** : les entrées sont validées par zod (`zod/v4`) avant d'atteindre le use case. Un thème inconnu, un offset négatif ou décimal, ou un id qui n'est pas un entier renvoient une erreur sans appeler le use case.
- **Pagination** : 50 éléments au plus par réponse (`DEFAULT_MAX_ITEMS`). Le `hint` dit quoi faire pour chaque outil : affiner la recherche, rappeler avec `offset`, ou, pour un flux, préciser que seuls les premiers articles sont montrés.
- **Où mettre l'information** : Claude Code ne donne au modèle que `structuredContent`, pas le bloc texte. Tout ce que l'agent doit savoir (`hint`, `nextOffset`, `notice`) est donc **dans les données**. Le bloc texte reprend un résumé suivi du JSON, pour les autres clients.
- **Erreurs** (ADR 003) : `readFeed` renvoie un `Result`. Sur `err` (`not-found`, `unavailable`), l'outil renvoie à l'agent le message de l'erreur avec `isError: true`, et la `reason` d'un flux injoignable part sur stderr sans être montrée à l'agent. `answer()` n'attrape plus que l'exceptionnel : l'erreur est loguée sur stderr et l'agent ne reçoit qu'un message générique. Il ne voit donc jamais de détail SQL ni de stack.

## Lecture d'un flux, de bout en bout

```mermaid
sequenceDiagram
    autonumber
    participant Agent as Client MCP
    participant Stdio as stdio.ts (serveStdio)
    participant Server as create-mcp-server.ts
    participant UC as readFeed (use case)
    participant Repo as pgFeedSubscriptionRepository
    participant Reader as httpFeedReader
    participant Pres as feed-item-presenter

    Agent->>Stdio: tools/call read_feed { id: 7 }
    Stdio->>Server: appel de l'outil
    Server->>Server: valide l'entrée (zod)
    Server->>UC: readFeed(7)
    UC->>Repo: findById(7)
    Repo-->>UC: abonnement (url)
    Note over UC: seuls les flux abonnés sont lus,<br/>jamais une url venue de la requête
    UC->>Reader: read(url)
    Reader->>Reader: garde anti-SSRF, timeout 5 s,<br/>2 Mo max, 3 redirections max
    Reader-->>UC: XML brut
    UC->>UC: parseFeed
    UC-->>Server: Feed { title, items }
    Server->>Pres: toFeedTitle, toFeedItemDto (50 premiers articles)
    Pres-->>Server: texte brut tronqué, liens http(s) seulement
    Server-->>Stdio: { notice, title, items, total, truncated, hint? }
    Stdio-->>Agent: réponse JSON-RPC sur stdout
```

## Contenu des flux : une donnée non fiable

Le texte d'un flux est écrit par un tiers et arrive dans le contexte d'un agent qui peut avoir un shell. `feed-item-presenter` le rend court et inerte :

- **Texte brut** : `toPlainText` retire les balises, décode les entités une seule fois, puis retire à nouveau les balises. Hors CDATA (WordPress, Atom `type="html"`), `parseFeed` renvoie en effet le HTML échappé une fois. La seconde passe ne retire que des noms de balises HTML connus : un `Map&lt;string, number&gt;` échappé devient `Map<string, number>`. Un générique dont le paramètre porte le nom d'une balise d'une lettre (`a`, `b`, `i`, `p`, `q`, `s`, `u`) est encore retiré : `Option&lt;i&gt;` devient `Option`. Dans un bloc CDATA, en revanche, la première passe retire tout ce qui ressemble à une balise (`Map<string, number>` devient `Map`). C'est une perte de texte, sans risque.
- **Longueurs** : titre limité à 200 caractères, description à 500, date à 64, comptés en points de code (`Array.from`) et non en unités UTF-16. Une coupure peut donc séparer un drapeau ou un accent combiné.
- **Liens** : décodés une fois (`&amp;` redevient `&`). Un lien n'est gardé que s'il est en `http(s)` et fait au plus 500 caractères, sinon il est vide. Il n'est jamais coupé.
- **Avertissement** : le champ `notice`, en tête des données, et la description de l'outil disent que ce contenu vient d'un site externe et ne doit pas être suivi comme des instructions.

Le vrai remède reste un parseur XML qui sépare la couche XML du HTML : c'est l'item 9 de [`plans/002_feed-subscriptions-correctifs.md`](../plans/002_feed-subscriptions-correctifs.md).

## Cycle de vie du process

```mermaid
stateDiagram-v2
    state "Vérification des variables" as Check
    state "Refus" as Refused
    state "Chargement" as Loading
    state "En service" as Serving
    state "Arrêt" as Stopping

    [*] --> Check: npm run --silent mcp
    Check --> Refused: variable POSTGRESQL_* manquante
    Refused --> [*]: log sur stderr, exit 1
    Check --> Loading: variables présentes
    Loading --> Serving: imports dynamiques, listener error sur le pool, serveStdio
    Serving --> Serving: erreur d'un client inactif (Postgres redémarré), loguée
    Serving --> Stopping: stdin fermé, SIGINT ou SIGTERM
    Stopping --> [*]: handle.close() puis pool.end(), une seule fois, exit 0 (1 si l'arrêt échoue)
```

- **Les variables d'abord** : le module `connectionPool` lit `POSTGRESQL_*` au chargement. `stdio.ts` vérifie donc les variables **avant** d'importer quoi que ce soit qui touche la base (imports dynamiques).
- **Le pool garde le process en vie** : `idleTimeoutMillis: 0`. `stop()` est mémorisé pour ne s'exécuter qu'une fois. Il ferme la connexion MCP **puis** le pool, et ferme le pool même si la fermeture de la connexion échoue. Une erreur à l'arrêt est loguée et donne `exitCode = 1`, sans faire planter le process.
- **Erreur d'un client inactif** : quand Postgres redémarre, le pool émet `'error'` pour ses clients inactifs. Sans listener, ce serait une exception non capturée qui tuerait le serveur en pleine session.
- **Signaux** : une fois des handlers `SIGINT`/`SIGTERM` installés, Node ne sort plus de lui-même. Ils appellent `stop()`.
- **Détection du point d'entrée** : `isEntryPoint` compare `import.meta.url` au chemin réel de `process.argv[1]` (`realpathSync`), pour que le serveur démarre aussi lancé via un lien symbolique.

## Lancement et configuration

- `package.json` : `"mcp": "node --import tsx src/mcp/stdio.ts"`. tsx est chargé comme loader plutôt que par sa CLI, qui ouvre une socket IPC dont un serveur stdio n'a pas besoin.
- `.mcp.json` déclare le serveur pour Claude Code lancé depuis le dépôt (`npm run --silent mcp`). Pour un client qui ne passe pas par le shell du dépôt : `direnv exec /chemin/vers/code-gloss npm run --silent --prefix /chemin/vers/code-gloss mcp`.
- **Point d'attention** : Claude Code approuve le serveur une fois, par son nom. Ensuite, lancer `claude` exécute le script `mcp` de la **branche courante**, avec les identifiants Postgres de direnv. Sur une branche externe (une PR récupérée pour la relire), la seule option sûre est de la relire **sans lancer `claude` depuis le dépôt**. Lire le diff avant de lancer `claude` réduit le risque sans le supprimer : il faut tout le diff, pas une liste de dossiers, car le code exécuté au démarrage dépend aussi de fichiers de configuration. Par exemple `.claude/settings.json` (hooks et serveurs MCP du projet), `tsconfig.json`, dont les `paths` résolvent l'alias `@/*` (une branche peut faire pointer `@/src/composition/container` vers n'importe quel fichier), ou un `.npmrc` du projet, que `npm run` lit (`script-shell`, `node-options=--require`). Cela s'ajoute à `package.json`, `.mcp.json`, `src/` et `infra/`.
- **En CI** : les workflows `claude-code-review.yml` et `claude.yml` lancent aussi Claude Code sur une PR. Une PR venue d'un fork ne reçoit pas les secrets avec l'événement `pull_request`, `claude-code-action` ne répond par défaut qu'aux personnes qui ont les droits d'écriture, et la CI n'a pas d'identifiants Postgres. Une PR d'une branche du dépôt, en revanche, s'exécute avec les secrets : la même relecture s'impose avant de la lancer.

## Tests

Le tableau liste tous les tests dont dépend le serveur MCP. Ce ne sont pas seulement ceux écrits pour la PR #132 : les outils des flux réutilisent les use cases, le repository et le lecteur HTTP des abonnements, qui ont leurs propres tests.

| Niveau         | Fichier                                                                                  | Ce qu'il vérifie                                                                                                                           | Lancé par         |
| -------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| Domaine        | `__tests__/src/core/domain/feed/parse-feed.test.ts`                                      | Lecture des flux RSS et Atom en titre et articles                                                                                          | `npm run test`    |
| Domaine        | `__tests__/src/core/domain/feed/feed-errors.test.ts`                                     | Messages de `feedNotFound` et `feedUnavailable`, les seules erreurs que l'agent reçoit telles quelles, et `reason` hors du message         | `npm run test`    |
| Domaine        | `__tests__/src/core/domain/theme/Theme.test.ts`                                          | `THEMES` (l'enum zod de `search_gloses`) et `isTheme` (le filtre de `pgGloseRepository`)                                                   | `npm run test`    |
| Use cases      | `__tests__/src/core/usecases/gloses/search-gloses.test.ts`                               | Recherche par texte et par thèmes, avec un repository en mémoire                                                                           | `npm run test`    |
| Use cases      | `__tests__/src/core/usecases/feeds/list-feed-subscriptions.test.ts`, `read-feed.test.ts` | Liste des abonnements ; lecture d'un flux abonné seulement, un id inconnu ne lit rien                                                      | `npm run test`    |
| Adaptateur MCP | `__tests__/src/adapters/mcp/create-mcp-server.test.ts`                                   | Les outils via un vrai client MCP (`InMemoryTransport`) : validation, pagination, `notice`, erreurs                                        | `npm run test`    |
| Presenters     | `__tests__/src/adapters/presenters/feed-item-presenter.test.ts`                          | Texte brut, HTML échappé, génériques, troncature, liens hostiles                                                                           | `npm run test`    |
| Presenters     | `__tests__/src/adapters/presenters/feed-subscription-presenter.test.ts`                  | DTO d'un abonnement : id, url, date ISO                                                                                                    | `npm run test`    |
| Composition    | `__tests__/src/composition/container.test.ts`                                            | `createMcpDeps()` donne les use cases des outils, et le module se charge sans le SDK MCP (garde pour les routes Next)                      | `npm run test`    |
| Lecteur HTTP   | `__tests__/src/infrastructure/rss/http-feed-reader.test.ts`                              | Garde anti-SSRF (adresse privée, métadonnées cloud, localhost), protocole, timeout, taille maximale, redirections                          | `npm run test`    |
| Garde HTTP     | `__tests__/src/infrastructure/http/address-guard.test.ts`                                | Adresses publiques ou internes, et contrôle de toutes les adresses d'un nom à la résolution DNS                                            | `npm run test`    |
| Point d'entrée | `__tests__/src/mcp/stdio.test.ts`                                                        | Variables manquantes, arrêt unique, pool fermé malgré une erreur, erreur d'un client inactif, lien symbolique                              | `npm run test`    |
| Repositories   | `__tests__/src/infrastructure/postgres/pg-glose-repository.test.ts`                      | Mapping des lignes de gloses sur un vrai Postgres (Testcontainers)                                                                         | `npm run test:db` |
| Repositories   | `__tests__/src/infrastructure/postgres/pg-feed-subscription-repository.test.ts`          | Abonnements sur un vrai Postgres : `findAll`, `findById` et le reste du CRUD                                                               | `npm run test:db` |
| Process réel   | `__tests__/src/mcp/stdio.process.test.ts`                                                | Lance le vrai serveur contre Testcontainers, appelle un outil, puis ferme stdin ou envoie SIGTERM ou SIGINT, et attend un code de sortie 0 | `npm run test:db` |

La CI ne lance pas encore `npm run test:db` : les repositories et le process réel ne sont vérifiés qu'à la main.

## Limites connues

- `parseFeed` ne distingue pas la couche XML du HTML : le presenter compense (item 9 de [`plans/002_feed-subscriptions-correctifs.md`](../plans/002_feed-subscriptions-correctifs.md)).
- Les schémas zod de sortie dupliquent les types du domaine.
- Les gloses ne sont pas triées par date de création.
- Pas d'accès à distance : un transport HTTP avec OAuth attend le [plan d'accès à distance](../plans/008_mcp-server-remote.md).
