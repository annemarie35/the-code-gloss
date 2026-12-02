# Plan — Une gestion d'erreurs explicite dans la tranche feeds

## Contexte

Les deux articles de Pierre Top (OCTO) défendent la même idée. Il n'y a pas de bonne réponse générale entre lever une exception et renvoyer une valeur. L'équipe choisit selon son contexte, puis écrit son choix pour pouvoir le revoir. Fiches de lecture : `documentation/second-brain/30-sources/considered-harmful-octo.md` et `exceptions-retour-du-goto-octo.md`. Note : `documentation/second-brain/20-notes/nominal-alternatif-exceptionnel.md`.

La grille à appliquer distingue trois scénarios :

- **nominal** : tout se passe bien ;
- **alternatif** : un cas prévu, même s'il n'est pas le chemin heureux ;
- **exceptionnel** : un cas rare et imprévu.

Un cas fréquent n'est pas une exception. Un appel externe sans SLA renvoie une réponse typée.

**Périmètre** : uniquement la tranche feeds, la plus proche de l'architecture cible (`documentation/architecture-cible.md`). Les gloses, les personnes et `src/lib/` (dont `src/lib/http.ts` et l'issue #10) ne sont pas touchés. Ils suivront quand ils migreront.

## État actuel de la tranche feeds

Lu dans le code :

| Fichier                                                          | Ce qu'il fait aujourd'hui                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/domain/feed/feed-errors.ts`                            | 4 classes `extends Error` : `InvalidFeedSubscriptionError`, `FeedAlreadySubscribedError`, `FeedSubscriptionNotFoundError`, `FeedUnavailableError(url, reason)`.                                                                                                                                                                                                                         |
| `src/core/domain/feed/FeedSubscription.ts`                       | `createFeedSubscription` lève `InvalidFeedSubscriptionError` avec 4 messages : URL vide, invalide, pas en http(s), plus de 500 caractères.                                                                                                                                                                                                                                              |
| `src/core/usecases/feeds/subscribe-to-feed.ts`                   | Lève `FeedAlreadySubscribedError` si `findByUrl` trouve l'URL.                                                                                                                                                                                                                                                                                                                          |
| `src/core/usecases/feeds/read-feed.ts`                           | Lève `FeedSubscriptionNotFoundError`. Laisse remonter ce que lève `feedReader.read`.                                                                                                                                                                                                                                                                                                    |
| `src/core/usecases/feeds/unsubscribe-from-feed.ts`               | Supprime sans vérifier : un id inconnu renvoie 200.                                                                                                                                                                                                                                                                                                                                     |
| `src/core/ports/feed-reader.ts`                                  | Le contrat dit en commentaire « Throws FeedUnavailableError ». Rien ne le dit dans le type.                                                                                                                                                                                                                                                                                             |
| `src/infrastructure/rss/http-feed-reader.ts`                     | En interne, lève `ReadError` (protocole, statut HTTP, type de contenu, taille, redirections) et `BlockedAddressError` (via `address-guard.ts`). Un seul `catch`, dans `read`, convertit tout en `FeedUnavailableError(url, reason)`. La frontière existe déjà.                                                                                                                          |
| `src/infrastructure/postgres/pg-feed-subscription-repository.ts` | Traduit la violation d'unicité (`23505`, deux abonnements simultanés) en `FeedAlreadySubscribedError`, et relance le reste.                                                                                                                                                                                                                                                             |
| `src/adapters/api/feeds-controller.ts`                           | Un `try/catch` par action, avec des `instanceof` qui donnent 400, 409, 404 ou 502. Les quatre `catch` génériques renvoient 500 **sans journaliser l'erreur**. `reason` reste côté serveur, volontairement, mais **n'est journalisée nulle part** : elle est perdue. Les erreurs de saisie de l'adaptateur (`Le champ url est obligatoire`, `Invalid id`) mélangent français et anglais. |
| `src/adapters/mcp/create-mcp-server.ts`                          | `answer` fait des `instanceof` sur 2 erreurs et renvoie leur message. Le reste donne un message générique, et l'erreur part dans `console.error`.                                                                                                                                                                                                                                       |
| `src/client/api/feeds-api.ts`                                    | Passe par `httpClient` de `src/lib/http.ts`, qui jette le statut et le corps de la réponse. Chaque fonction renvoie un message générique : le 409 et le 400 de l'API ne parviennent jamais à l'UI.                                                                                                                                                                                      |
| `src/pages/feeds.tsx`                                            | Recopie côté navigateur la détection de doublon, avec son propre texte `Flux déjà ajouté`, parce que l'API ne lui transmet pas le 409. Un 404 et un 502 deviennent tous les deux `Impossible de charger : <url>`.                                                                                                                                                                       |
| `documentation/architecture-cible.md`                            | Prescrit le modèle actuel : `throw new InvalidGloseError` dans l'entité, `instanceof` dans le controller. Il faut le mettre à jour, sinon il contredira l'ADR.                                                                                                                                                                                                                          |

## Ce que fait Pix

Lu sur le commit [`bd8faa6`](https://github.com/1024pix/pix/blob/bd8faa6b4bf373aca8ea5511732c46d2e3d11573/api/src/shared/domain/errors.js) : `api/src/shared/domain/errors.js` et `api/src/shared/application/errors/`.

- **Domaine** : des exceptions partout. Un fichier partagé de 1 140 lignes définit 126 classes qui héritent presque toutes de `DomainError(message, code, meta)`. `code` est un identifiant stable, comme `ACCOUNT_WITH_EMAIL_ALREADY_EXISTS`.
- **Traduction en HTTP centralisée hors du domaine** : un hook Hapi `onPreResponse` appelle `HapiErrorMapper`. Celui-ci consulte un registre par contexte (par nom de classe), puis `mapToHttpError` et ses listes d'`instanceof` par statut. Une `DomainError` non mappée devient un **400 par défaut**, et toute autre erreur un 500.
- **On garde** : le `code` stable exposé au client, la traduction en statut écrite à un seul endroit, le message par défaut en français.
- **On ne reprend pas** : les exceptions pour les cas alternatifs, les listes d'`instanceof`, le 400 silencieux, le fichier unique, et les erreurs de domaine qui construisent leur propre réponse HTTP (`AssessmentEndedError.getErrorMessage()`).

## Décisions

- **Approche hybride.** Les erreurs sont des valeurs (`Result`) aux frontières externes et pour les cas alternatifs. Les exceptions sont réservées à l'exceptionnel : base indisponible, erreur SQL inattendue, bug.
- **Le domaine ne connaît pas HTTP.** Seuls les adaptateurs (controller, serveur MCP) traduisent une erreur en statut ou en message.
- **Chaque erreur porte un `code` stable** (`kind`) et un message par défaut en français. L'API renvoie `{ error: message, code }`, et le client décide sur `code`, jamais sur le texte.
- **La table erreur → statut est unique et exhaustive**, vérifiée par le compilateur.
- **L'exceptionnel est toujours journalisé** dans les adaptateurs, et n'expose jamais son message. `reason` d'un flux indisponible est journalisée aussi, sans être renvoyée au client.
- **À l'intérieur d'un adaptateur, une exception locale reste permise** si elle est convertie à la frontière. `http-feed-reader.ts` garde donc `ReadError` en interne : seul `read` change de forme.
- **Pas de dépendance** : on écrit `Result` nous-mêmes (une dizaine de lignes) plutôt qu'ajouter `neverthrow`.

## Classement des erreurs de la tranche

| Cas                                                                                                                  | Où il naît               | Catégorie                                                                         | `kind`               | HTTP                 |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------- | -------------------- | -------------------- |
| URL vide, invalide, pas en http(s), plus de 500 caractères                                                           | `createFeedSubscription` | alternatif (saisie)                                                               | `invalid-url`        | 400                  |
| Flux déjà suivi, par `findByUrl` ou par la contrainte `UNIQUE`                                                       | use case, repository     | alternatif                                                                        | `already-subscribed` | 409                  |
| Abonnement introuvable à la lecture                                                                                  | `readFeed`               | alternatif                                                                        | `not-found`          | 404                  |
| Flux distant en panne, délai dépassé, statut non-2xx, mauvais type, trop gros, trop de redirections, adresse bloquée | `http-feed-reader.ts`    | alternatif (externe sans SLA)                                                     | `unavailable`        | 502                  |
| Corps de requête sans `url`, id non numérique                                                                        | controller               | alternatif (saisie, adaptateur)                                                   | `invalid-request`    | 400                  |
| Désabonnement d'un id inconnu                                                                                        | `unsubscribeFromFeed`    | nominal : `DELETE` est idempotent, et l'état demandé (« pas abonné ») est atteint | —                    | 200                  |
| Base indisponible, erreur SQL autre que `23505`, bug                                                                 | partout                  | exceptionnel                                                                      | —                    | 500 générique et log |

## Étapes (TDD : test rouge → code → vert)

- [x] 0. **Second brain** : deux fiches dans `30-sources`, la note atomique `nominal-alternatif-exceptionnel`, les liens dans les areas architecture et leadership, la note hebdo `2026-W49`, et les références dans `documentation/ressources.md`.
- [x] 1. **ADR 003** `documentation/adr/003-error-handling-result-vs-exceptions.md`, au format des ADR 001 et 002 :
    - contexte : les deux articles et le tableau « État actuel » ;
    - décision : le tableau de classement et les règles. Le désabonnement d'un id inconnu reste un 200 idempotent ;
    - options écartées : les exceptions avec traduction centrale à la Pix, et `Result` partout, y compris pour l'exceptionnel ;
    - quand revoir la décision : à la migration des gloses, ou si un cas classé alternatif devient rare.

    Dans le même commit, mettre à jour les exemples d'erreurs de `documentation/architecture-cible.md` (entité, use case, controller) pour qu'ils suivent l'ADR.

- [x] 2. **Type `Result`** `src/core/shared/result.ts` : `type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }`, avec les helpers `ok()` et `err()`. Test : `__tests__/src/core/shared/result.test.ts`.
- [x] 3. **Erreurs comme valeurs** dans `src/core/domain/feed/feed-errors.ts` :
    - une union `FeedError` (`FeedInvalidUrl | FeedAlreadySubscribed | FeedNotFound | FeedUnavailable`), discriminée par `kind` (`invalid-url`, `already-subscribed`, `not-found`, `unavailable`), aux champs `readonly` ;
    - une fabrique par variante (`feedInvalidUrl(message)`, `feedAlreadySubscribed(url)`, `feedNotFound(id)`, `feedUnavailable(url, reason)`) garde les messages français actuels. `reason` reste hors du message ;
    - adapter `__tests__/src/core/domain/feed/feed-errors.test.ts`.

    **Transition** : les 4 classes restent pour l'instant, car 7 fichiers source et 9 fichiers de test les importent encore. Les supprimer maintenant casserait la compilation avant les étapes 4 à 10. Elles reprennent les messages des fabriques, pour que chaque texte ne soit écrit qu'une fois. Chaque étape retire les classes dont elle migre le dernier utilisateur, et l'étape 10 supprime les dernières.

- [x] 4. **Entité** : `createFeedSubscription` renvoie `Result<FeedSubscription, FeedInvalidUrl>` et garde ses 4 messages. Mettre à jour son seul appelant hors tranche, `infra/database/seeds/create_gloses_and_seeds.ts` : le seed échoue sur `err` en citant l'URL.
- [x] 5. **Port et lecteur RSS** :
    - `FeedReader.read(url)` renvoie `Promise<Result<string, FeedUnavailable>>`, et le commentaire « Throws » disparaît ;
    - dans `http-feed-reader.ts`, seul le `catch` de `read` change : il renvoie `err(feedUnavailable(url, reason))` au lieu de lever. `ReadError` et `BlockedAddressError` restent internes ;
    - mettre à jour `__tests__/fakes/fake-feed-reader.ts`, `__tests__/src/core/ports/feed-reader.test.ts` et `__tests__/src/infrastructure/rss/http-feed-reader.test.ts`.
- [x] 6. **Repository** : `save` renvoie `Promise<Result<PersistedFeedSubscription, FeedAlreadySubscribed>>`. La violation `23505` devient `err(feedAlreadySubscribed(url))`, et le reste est relancé, car c'est exceptionnel. Mettre à jour le port, `__tests__/fakes/in-memory-feed-subscription-repository.ts`, puis vérifier avec `npm run test:db`.
- [x] 7. **Use cases** :
    - `subscribeToFeed` renvoie `Result<PersistedFeedSubscription, FeedInvalidUrl | FeedAlreadySubscribed>` ;
    - `readFeed` renvoie `Result<Feed, FeedNotFound | FeedUnavailable>` ;
    - `unsubscribeFromFeed` ne change pas : un id inconnu reste un 200 idempotent (ADR 003) ;
    - `listFeedSubscriptions` ne change pas, puisqu'il n'a que de l'exceptionnel.

    Tests avec les faux en mémoire existants.

    **Transition** : le controller et le serveur MCP attrapent encore les anciennes exceptions. `src/composition/feed-error-bridge.ts` (`orThrowFeedError`) reconvertit donc le `err` des use cases en exception dans `container.ts`. Les use cases sont purs dès cette étape, et les adaptateurs ne changent qu'aux étapes 9 et 10.

- [x] 8. **Table de statuts** `src/adapters/api/feed-error-status.ts` :

    ```ts
    const feedErrorStatus = {
        'invalid-url': 400,
        'already-subscribed': 409,
        'not-found': 404,
        unavailable: 502
    } satisfies Record<FeedError['kind'], number>
    ```

    Un `kind` ajouté sans statut fait échouer `npm run type-check`. Test ligne par ligne.

- [x] 9. **Controller** `src/adapters/api/feeds-controller.ts` :
    - sur `err`, le statut vient de la table et le corps est `{ error: message, code: kind }` ;
    - sur `unavailable`, `reason` est journalisée côté serveur ;
    - les erreurs de saisie de l'adaptateur renvoient `{ error, code: 'invalid-request' }` en français ;
    - un seul helper journalise l'exceptionnel et renvoie le 500 générique, au lieu des quatre `catch` muets.

    Dans `container.ts`, le controller reçoit les use cases sans `orThrowFeedError`.

    Mettre à jour `__tests__/src/adapters/api/feeds-controller.test.ts` et les tests des routes (`__tests__/src/api/feeds.test.ts`, `__tests__/src/api/feeds/[id]/items.test.ts`).

- [x] 10. **Serveur MCP** : dans `src/adapters/mcp/create-mcp-server.ts`, `answer` lit le `Result` au lieu de faire des `instanceof`. Le message d'un cas alternatif reste lisible par l'agent, l'exceptionnel reste générique et part dans les logs (stderr). Mettre à jour `__tests__/src/adapters/mcp/create-mcp-server.test.ts`. Le MCP était le dernier utilisateur du pont : supprimer `src/composition/feed-error-bridge.ts` et son test.
- [x] 11. **Client HTTP de la cible** `src/client/api/http-client.ts` (nouveau, avec son test) :
    - il renvoie `Result<T, HttpError>`, avec `HttpError = { kind: 'http'; status; code?; message } | { kind: 'network' }`, et lit le `{ error, code }` de l'API ;
    - `src/client/api/feeds-api.ts` l'utilise à la place de `src/lib/http.ts`, que les gloses et les personnes gardent ;
    - chaque fonction remonte le message de l'API.
- [x] 12. **Page** `src/pages/feeds.tsx` :
    - afficher le message renvoyé par l'API ;
    - garder la détection de doublon côté navigateur, qui évite un aller-retour, mais lui faire réutiliser le message du domaine au lieu de recopier « Flux déjà ajouté » ;
    - distinguer « flux introuvable » (404) de « flux injoignable » (502).

    Mettre à jour `__tests__/src/pages/feeds.test.tsx`.

- [ ] 13. **Sensor** : une règle ESLint `no-restricted-syntax` interdit `throw` dans `src/core/usecases/feeds/**` et `src/core/domain/feed/**`, avec un message qui renvoie à l'ADR 003. On l'étendra aux autres tranches quand elles migreront.
- [ ] 14. `npm run type-check`, `npm run lint`, `npm run test`, `npm run test:db`
- [ ] 15. **Vérification de bout en bout** (`/verify`) :
    - sur `/feeds`, une URL invalide affiche le message 400 de l'API ;
    - un doublon envoyé directement à l'API (`curl`) répond 409 avec `code: 'already-subscribed'` ;
    - un flux injoignable affiche « injoignable », et non un 500, et sa `reason` apparaît dans les logs du serveur ;
    - `curl -H 'Origin: http://localhost:3000' -H 'Content-Type: text/plain' -X POST http://localhost:3000/api/feeds -d '{"url":"ftp://x"}'` répond 400 avec `code: 'invalid-url'` ;
    - l'outil MCP `read_feed` sur un id inconnu, puis sur un flux injoignable, renvoie un message lisible avec `isError: true`.

## Suivi

Branche `feat/error-handling`, un commit par étape. Chaque case est cochée dans le commit de son étape.
