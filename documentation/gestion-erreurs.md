# Gestion des erreurs — l'exemple des feeds

> 2 décembre 2026 · schéma de l'[ADR 003](adr/003-error-handling-result-vs-exceptions.md) appliqué à la tranche feeds · voir aussi [l'architecture cible](architecture-cible.md)

Les erreurs attendues (URL invalide, doublon, abonnement inconnu, flux injoignable) circulent comme des valeurs `Result`, du cœur jusqu'à la page. Seul l'exceptionnel (base en panne, bug) est une exception : elle est attrapée une seule fois par adaptateur, journalisée et jamais exposée.

## Vue d'ensemble par couche

Trait plein : erreur attendue, renvoyée comme valeur (`err(…)`). Pointillés : exception, réservée à l'exceptionnel.

```mermaid
flowchart LR
  subgraph INFRA["Infrastructure"]
    direction TB
    HTTPR["http-feed-reader.ts<br/>ReadError, BlockedAddressError internes<br/>catch → err(unavailable, reason)"]
    PG["pg-feed-subscription-repository.ts<br/>violation 23505 → err(already-subscribed)<br/>autre erreur SQL → throw"]
  end

  subgraph CORE["Cœur · src/core"]
    direction TB
    subgraph DOM["Domaine"]
      FE["feed-errors.ts<br/>FeedError : union discriminée par kind<br/>fabriques feedInvalidUrl, feedAlreadySubscribed,<br/>feedNotFound, feedUnavailable"]
      ENT["createFeedSubscription()<br/>→ Result#lt;FeedSubscription, FeedInvalidUrl#gt;"]
      RES["shared/result.ts<br/>Result#lt;T, E#gt; · ok() · err()"]
    end
    subgraph PORTS["Ports"]
      FR["FeedReader.read(url)<br/>→ Result#lt;string, FeedUnavailable#gt;"]
      RP["FeedSubscriptionRepository.save()<br/>→ Result#lt;…, FeedAlreadySubscribed#gt;"]
    end
    subgraph UC["Use cases"]
      SUB["subscribeToFeed(url)<br/>invalid-url<br/>findByUrl trouve l'URL → err(already-subscribed)"]
      READ["readFeed(id)<br/>not-found (id inconnu) · unavailable"]
    end
  end

  subgraph ADAPT["Adaptateurs entrants"]
    direction TB
    ROUTE["routes Next · pages/api/feeds*.ts<br/>405 méthode · 429 trop de requêtes (GET) · 403 origine (POST, DELETE)<br/>→ { error } sans code, avant le controller"]
    CTRL["feeds-controller.ts<br/>feedErrorStatus[kind] → 400 · 409 · 404 · 502<br/>corps { error: message, code: kind }<br/>reason → console.warn"]
    INREQ["saisie invalide (url absente, id non numérique)<br/>→ 400 { code: invalid-request }"]
    CATCH["orInternalError()<br/>console.error + 500 « Erreur interne »"]
    MCP["create-mcp-server.ts · answer()<br/>lecture seule : list_feed_subscriptions, read_feed<br/>err → isError + message<br/>throw → stderr + message générique"]
  end

  subgraph CLIENT["Client · navigateur"]
    direction TB
    HC["http-client.ts<br/>→ Result#lt;T, HttpError#gt;<br/>http { status, code, message } · network"]
    FAPI["feeds-api.ts<br/>message de l'API seulement s'il a un code"]
    PAGE["pages/feeds.tsx<br/>LOAD_ERRORS[code]"]
  end

  HTTPR -->|implémente| FR
  PG -->|implémente| RP
  ENT -->|err invalid-url| SUB
  RP -->|"err already-subscribed (requêtes concurrentes, 23505)"| SUB
  FR -->|err unavailable| READ
  SUB --> CTRL
  READ --> CTRL
  READ --> MCP
  CTRL -->|"HTTP 4xx/5xx + { error, code }"| HC
  ROUTE -->|sans code| HC
  INREQ --> HC
  HC --> FAPI
  FAPI -->|code| PAGE
  PG -. throws and exception .-> CATCH
  PG -. logs an exception to stderr .-> MCP
  CATCH -->|500 sans code| HC
```

Une règle ESLint `no-restricted-syntax` interdit `throw` dans `src/core/domain/feed/**` et `src/core/usecases/feeds/**`, avec un message qui renvoie à l'ADR 003.

## Un cas de bout en bout : lire un flux injoignable

Ce que la vérification de bout en bout a observé sur l'application lancée, avec `https://verify-unreachable.invalid/feed.xml`.

```mermaid
sequenceDiagram
  participant Page as pages/feeds.tsx
  participant Api as feeds-api.ts
  participant Http as http-client.ts
  participant Route as api/feeds/[id]/items.ts
  participant Ctrl as feeds-controller.ts
  participant UC as readFeed
  participant Repo as FeedSubscriptionRepository
  participant Reader as http-feed-reader
  Page->>Api: getFeedItems(95)
  Api->>Http: GET /api/feeds/95/items
  Http->>Route: GET
  Note over Route: 405 si autre méthode, 429 si trop de requêtes<br/>{ error } sans code, le controller n'est pas appelé
  Route->>Ctrl: items(req, res)
  Ctrl->>UC: readFeed(95)
  UC->>Repo: findById(95)
  Repo-->>UC: abonnement (url)
  UC->>Reader: read(url)
  Note over Reader: getaddrinfo ENOTFOUND<br/>attrapé dans read()
  Reader-->>UC: err(unavailable, reason)
  UC-->>Ctrl: err(unavailable)
  Note over Ctrl: console.warn(message + reason)<br/>la reason reste côté serveur
  Ctrl-->>Http: 502 { error: "Flux inaccessible : url", code: "unavailable" }
  Http-->>Api: err({ kind: http, status: 502, code, message })
  Api-->>Page: { feed: null, error, code: "unavailable" }
  Note over Page: LOAD_ERRORS.unavailable<br/>« Flux injoignable : url »
```

## Classement des cas

| Cas                                                                                                                  | Créé par                 | `kind`                                       | HTTP            | Page `/feeds`                                                                                                                | MCP                                               |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| URL vide, malformée, non http(s) ou de plus de 500 caractères                                                        | `createFeedSubscription` | `invalid-url`                                | 400             | message du domaine, ex. « Seules les URLs http et https sont acceptées »                                                     | — (le MCP est en lecture seule)                   |
| Flux déjà abonné, vu par `findByUrl` ou, entre deux requêtes concurrentes, par la contrainte `UNIQUE` (`23505`)      | use case, repository     | `already-subscribed`                         | 409             | « Flux déjà ajouté : url », aussi vérifié côté navigateur avec le message du domaine                                         | — (le MCP est en lecture seule)                   |
| Abonnement inconnu à la lecture                                                                                      | `readFeed`               | `not-found`                                  | 404             | « Abonnement introuvable : url »                                                                                             | « Flux introuvable : id »                         |
| Flux distant en panne, délai dépassé, statut non-2xx, mauvais type, trop gros, trop de redirections, adresse bloquée | `http-feed-reader.ts`    | `unavailable`                                | 502             | « Flux injoignable : url »                                                                                                   | « Flux inaccessible : url », `reason` dans stderr |
| Corps sans `url`, id non numérique                                                                                   | controller               | `invalid-request`                            | 400             | à l'ajout, le message de l'API (« Le champ url est obligatoire ») ; au chargement d'un flux, « Impossible de charger : url » | validé par le schéma de l'outil                   |
| Ajout ou désabonnement quand le site est en lecture seule (sauf `READ_ONLY=false`)                                   | route Next               | `read-only`                                  | 403             | « Le site est en lecture seule pour le moment »                                                                              | — (le MCP est en lecture seule)                   |
| Mauvaise méthode, trop de requêtes en lecture, origine refusée en écriture (`POST`, `DELETE`)                        | route Next               | aucun (pas de `code`)                        | 405 · 429 · 403 | au chargement d'un flux, « Impossible de charger : url » ; ailleurs, le texte générique du client                            | —                                                 |
| Réseau coupé, serveur arrêté ou injoignable (`fetch` rejette)                                                        | `http-client.ts`         | aucun (`kind: network`, ni statut ni `code`) | —               | au chargement d'un flux, « Impossible de charger : url » ; ailleurs, le texte générique du client                            | —                                                 |
| Désabonnement d'un id inconnu                                                                                        | `unsubscribeFromFeed`    | aucun (nominal)                              | 200             | rien à afficher                                                                                                              | —                                                 |
| Base en panne, erreur SQL autre que `23505`, bug                                                                     | n'importe où             | aucun (exception)                            | 500             | au chargement d'un flux, « Impossible de charger : url » ; ailleurs, le texte générique du client                            | message générique, erreur dans stderr             |

## Une autre tranche : ajouter une personne

Les mêmes règles, pour `POST /api/people`. Le controller vérifie la forme du corps avec zod (`parse-body.ts`), `createPerson` vérifie les règles métier, et seule la table `person-error-status.ts` traduit un `kind` en statut.

| Cas                                                                                                       | Créé par                | `code`                  | HTTP             | Formulaire de `/people`                                  |
| --------------------------------------------------------------------------------------------------------- | ----------------------- | ----------------------- | ---------------- | -------------------------------------------------------- |
| Champ obligatoire vide, texte trop long, caractère interdit, URL qui n'est pas en http(s), année invalide | `createPerson`          | `invalid-person`        | 400              | message du domaine, ex. « Le prénom est obligatoire »    |
| JSON illisible, corps qui n'est pas un objet, champ du mauvais type                                       | controller, avec zod    | `invalid-request`       | 400              | message de l'API, ex. « Champ invalide : yearOfBirth »   |
| Plus de 10 ajouts par minute                                                                              | route Next              | `too-many-people`       | 429              | « Trop de personnes ajoutées, réessaie dans une minute » |
| Site en lecture seule                                                                                     | route Next              | `read-only`             | 403              | « Le site est en lecture seule pour le moment »          |
| Autre origine, mauvaise méthode                                                                           | route Next              | aucun                   | 403 · 405        | texte générique du client                                |
| Réseau coupé                                                                                              | `http-client.ts`        | aucun (`kind: network`) | —                | texte générique du client                                |
| Base en panne, erreur SQL, bug                                                                            | n'importe où, exception | aucun                   | 500, journalisée | texte générique du client                                |

- **Pas de `Result` pour `save`** : aucune contrainte de la table `people` ne donne d'erreur attendue, car deux personnes peuvent avoir le même nom.
- **Un refus garde la saisie** : l'action du formulaire renvoie l'erreur avec les champs refusés.
- **Supprimer un id inconnu est nominal** : `DELETE /api/people` répond 200, comme le désabonnement. Plus de 30 suppressions par minute donnent une 429 `too-many-deletions`.

## Les règles derrière le schéma

- **Erreurs comme valeurs** : une erreur attendue est un objet `{ kind, message, … }` construit par une fabrique, sans classe. Le type de chaque use case liste ses échecs possibles.
- **Le cœur ne connaît pas HTTP** : seul `feedErrorStatus` traduit un `kind` en statut. Un `kind` ajouté sans statut fait échouer `npm run type-check`.
- **Décider sur le code, jamais sur le texte** : l'API répond `{ error, code }`. Le client et la page choisissent leur comportement selon `code` ; une réponse sans `code` (garde de route, 500) tombe sur un texte de repli.
- **Exceptions locales converties à la frontière** : `http-feed-reader` lève en interne, mais `read()` ne renvoie que `err(unavailable)`.
- **L'exceptionnel est journalisé, jamais exposé** : un seul `catch` par adaptateur, 500 générique pour l'API, message générique pour le MCP. La `reason` d'un flux injoignable reste dans les logs du serveur.
