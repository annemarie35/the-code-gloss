# Plan — Une gestion d'erreurs explicite (exceptions ou valeurs de retour)

## Contexte

Les deux articles de Pierre Top (OCTO) défendent la même idée. Il n'y a pas de bonne réponse générale entre lever une exception et renvoyer une valeur. L'équipe choisit selon son contexte, puis écrit son choix pour pouvoir le revoir. Fiches de lecture : `documentation/second-brain/30-sources/considered-harmful-octo.md` et `exceptions-retour-du-goto-octo.md`. Note : `documentation/second-brain/20-notes/nominal-alternatif-exceptionnel.md`.

La grille à appliquer distingue trois scénarios :
- **nominal** : tout se passe bien ;
- **alternatif** : un cas prévu, même s'il n'est pas le chemin heureux ;
- **exceptionnel** : un cas rare et imprévu.

Un cas fréquent n'est pas une exception. Un appel externe sans SLA renvoie une réponse typée.

Aujourd'hui, code-gloss n'a pas de règle écrite :
- `src/lib/http.ts` avale le statut HTTP et relance `' encore une erreur dans le catch de http client'` (issue #10). Les appelants ne distinguent ni un 400, ni un 409, ni une panne.
- La tranche feeds lève des erreurs de domaine (`src/core/domain/feed/feed-errors.ts`). `src/adapters/api/feeds-controller.ts` et `answer` dans `src/adapters/mcp/create-mcp-server.ts` les rattrapent par `instanceof`. Un flux distant en panne, qui est un cas fréquent, voyage donc comme une exception depuis `src/infrastructure/rss/http-feed-reader.ts`.
- `src/lib/service/add-glose.ts` contient un `//TODO throw`.

## Ce que fait Pix

Lu sur le commit [`bd8faa6`](https://github.com/1024pix/pix/blob/bd8faa6b4bf373aca8ea5511732c46d2e3d11573/api/src/shared/domain/errors.js) : `api/src/shared/domain/errors.js` et `api/src/shared/application/errors/`.

**Côté domaine**, Pix utilise des exceptions partout :
- un seul fichier partagé de 1 140 lignes définit 126 classes ;
- presque toutes héritent de `DomainError(message, code, meta)` ;
- `message` est un texte par défaut en français ;
- `code` est un identifiant stable que le front et l'i18n peuvent lire sans analyser le texte (par exemple `ACCOUNT_WITH_EMAIL_ALREADY_EXISTS`, présent sur 22 classes) ;
- `meta` porte des données de contexte.

**La traduction en HTTP est centralisée hors du domaine.** Un hook Hapi `onPreResponse` appelle `HapiErrorMapper.handle` :
1. une `BaseHttpError` est renvoyée telle quelle ;
2. une `EntityValidationError` devient une 422 JSON:API, avec un `source.pointer` par attribut invalide et un message traduit ;
3. une `DomainError` passe d'abord par un `ErrorMappingRegistry`, où chaque contexte enregistre son mapping par nom de classe, puis par `mapToHttpError`. Cette fonction contient une liste de classes par statut (404, 403, 409, 412, 400, 422, 401, 503) testée par `instanceof` ;
4. une `DomainError` non mappée tombe sur `BaseHttpError`, soit un **400 par défaut** ;
5. toute autre erreur est laissée à Hapi, qui répond 500.

**Ce qu'on garde** :
- un `code` stable sur chaque erreur, exposé dans la réponse, pour que le client et le serveur MCP décident sans lire le message ;
- un mapping erreur → statut écrit à un seul endroit, dans les adaptateurs, et non dans chaque controller ;
- un message par défaut en français porté par l'erreur ;
- une distinction claire entre erreurs de validation, refus métier et erreurs inattendues.

**Ce qu'on ne reprend pas** :
- **les exceptions pour les cas alternatifs** : on garde le `Result` décidé plus bas. En TypeScript, il rend les erreurs visibles dans la signature ;
- **le mapping par nom de classe et listes d'`instanceof`** : une erreur oubliée dans les listes devient un 400 sans que rien ne le signale. Chez nous, une table typée `Record<kind, status>` fait échouer la compilation si un `kind` n'est pas mappé ;
- **le fichier d'erreurs unique** : chaque tranche garde son fichier, comme `feed-errors.ts` ;
- **les méthodes de présentation dans une erreur de domaine** (`AssessmentEndedError.getErrorMessage()` renvoie un corps de réponse) : c'est une fuite de la présentation dans le domaine ;
- **l'i18n et le format JSON:API** : hors périmètre.

## Décisions

- **Approche hybride.** Les erreurs sont des valeurs (`Result`) aux frontières externes et pour les cas alternatifs. Les exceptions sont réservées à l'exceptionnel : base indisponible, invariant cassé, bug.
- **Le domaine ne connaît pas HTTP.** Seuls les adaptateurs (controller, serveur MCP) traduisent une erreur en statut ou en message.
- **Chaque erreur porte un `code` stable** (`kind`) et un message par défaut en français. L'API renvoie `{ error: message, code }`, et le client décide sur `code`, jamais sur le texte.
- **Le mapping erreur → statut est une table unique et exhaustive**, vérifiée par le compilateur, et non un `switch` par controller ni des listes d'`instanceof` comme chez Pix.
- **Une erreur exceptionnelle n'expose jamais son message** : 500 générique, détail dans les logs.
- **Pas de dépendance** : on écrit `Result` nous-mêmes (une dizaine de lignes) plutôt qu'ajouter `neverthrow`.
- **Périmètre** : la tranche feeds (architecture cible) et le client HTTP. Les gloses et les personnes ne migrent pas, `src/lib/http.ts` reçoit seulement une correction minimale.

## Classement des erreurs existantes

| Cas | Catégorie | Forme | HTTP |
| --- | --- | --- | --- |
| URL de flux vide, invalide, pas en http(s), trop longue | alternatif (saisie) | `Result` | 400 |
| Flux déjà suivi | alternatif | `Result` | 409 |
| Abonnement introuvable | alternatif | `Result` | 404 |
| Flux distant en panne, trop gros, mauvais type, adresse bloquée | alternatif (externe sans SLA) | `Result` | 502 |
| Réponse non-2xx reçue par le client HTTP | alternatif | `Result` qui garde le statut | — |
| Base indisponible, erreur SQL inattendue, bug | exceptionnel | exception | 500 |

## Étapes (TDD : test rouge → code → vert)

- [x] 0. **Second brain** : deux fiches dans `30-sources`, la note atomique `nominal-alternatif-exceptionnel`, les liens dans les areas architecture et leadership, la note hebdo `2026-W49`, et les personnes, livres et papiers ajoutés dans `documentation/ressources.md`.
- [ ] 1. **ADR 003** `documentation/adr/003-error-handling-result-vs-exceptions.md`, au format des ADR 001 et 002 :
    - contexte : les deux articles et l'état actuel ;
    - décision : le tableau de classement ci-dessus et les règles ;
    - options écartées : les exceptions avec mapping central à la Pix (section « Ce que fait Pix »), et `Result` partout ;
    - conséquences, et quand revoir la décision (par exemple si les gloses migrent, ou si un cas classé alternatif devient rare).
- [ ] 2. **Type `Result`** `src/core/shared/result.ts` : `type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }`, avec les helpers `ok()` et `err()`. Test `__tests__/src/core/shared/result.test.ts`.
- [ ] 3. **Erreurs de domaine comme valeurs** dans `src/core/domain/feed/feed-errors.ts` : une union discriminée par `kind` (`invalid-url`, `already-subscribed`, `not-found`, `unavailable`) qui remplace les classes `extends Error` pour les cas alternatifs. Chaque variante porte un `message` par défaut en français, comme les `DomainError` de Pix, et ses données utiles (`url`, `id`, `reason`) à la place du `meta` de Pix. On ajoute une fabrique par variante (`feedNotFound(id)`, …) pour ne pas réécrire les messages.
- [ ] 4. **Entité** `createFeedSubscription` (`src/core/domain/feed/FeedSubscription.ts`) renvoie `Result<FeedSubscription, InvalidUrl>`. Mettre à jour le seed `infra/database/seeds/create_gloses_and_seeds.ts` : il échoue sur `err` en citant l'URL.
- [ ] 5. **Port et lecteur RSS** : `FeedReader.read(url)` (`src/core/ports/feed-reader.ts`) renvoie `Promise<Result<string, FeedUnavailable>>`. `src/infrastructure/rss/http-feed-reader.ts` renvoie `err(...)` au lieu de lever `ReadError`, `BlockedAddressError` ou `FeedUnavailableError`.
- [ ] 6. **Repository** `src/infrastructure/postgres/pg-feed-subscription-repository.ts` : la violation d'unicité devient `err({ kind: 'already-subscribed' })`. Les autres erreurs SQL restent levées, car elles sont exceptionnelles. Test avec `npm run test:db`.
- [ ] 7. **Use cases** `src/core/usecases/feeds/read-feed.ts` et `subscribe-to-feed.ts` renvoient un `Result`. Ils sont testés avec les faux en mémoire existants.
- [ ] 8. **Table de mapping** `src/adapters/api/feed-error-status.ts`, l'équivalent typé de `mapToHttpError` chez Pix : `const feedErrorStatus = { 'invalid-url': 400, 'already-subscribed': 409, 'not-found': 404, 'unavailable': 502 } satisfies Record<FeedError['kind'], number>`. Ajouter un `kind` sans le mapper fait échouer `npm run type-check`. Le test vérifie chaque ligne.
- [ ] 9. **Adaptateurs** :
    - `src/adapters/api/feeds-controller.ts` : sur `err`, le statut vient de la table et le corps est `{ error: message, code: kind }`. Le `try/catch` ne garde que l'exceptionnel : 500 générique et log, comme le 500 que Hapi renvoie chez Pix ;
    - `src/adapters/mcp/create-mcp-server.ts` : `answer` lit le `Result` au lieu de faire des `instanceof`. Le message des cas alternatifs reste lisible par l'agent, l'exceptionnel reste générique.
- [ ] 10. **Client HTTP** `src/client/api/http-client.ts` (nouveau) : renvoie `Result<T, HttpError>`, avec `HttpError = { kind: 'http'; status; code?; message } | { kind: 'network' }`. Il lit le `{ error, code }` renvoyé par l'API. `src/client/api/feeds-api.ts` l'utilise et remonte le vrai message à la page `/feeds`, par exemple « flux déjà suivi ». Le client décide sur `code`, pas sur le texte.
- [ ] 11. **Correction minimale** de `src/lib/http.ts` (gloses, people), sans migration : l'erreur relancée garde le statut et le message de l'API, et le texte « encore une erreur dans le catch » disparaît. Fermer l'issue #10 si ça suffit.
- [ ] 12. **Sensor** : règle ESLint `no-restricted-syntax` qui interdit `throw` dans `src/core/usecases/**`, avec un message qui renvoie à l'ADR 003. Pix a une règle de lint du même genre, qui réserve les erreurs de domaine aux use cases.
- [ ] 13. `npm run type-check`, `npm run lint`, `npm run test`, `npm run test:db`
- [ ] 14. **Vérification de bout en bout** (`/verify`) :
    - sur `/feeds`, s'abonner deux fois à la même URL affiche le message 409 de l'API, avec `code: 'already-subscribed'` dans la réponse, et une URL invalide donne un 400 lisible ;
    - un flux injoignable donne un 502 avec un message, pas un 500 ;
    - `curl -H 'Origin: http://localhost:3000' -H 'Content-Type: text/plain' -X POST http://localhost:3000/api/feeds -d '{"url":"ftp://x"}'` répond 400 ;
    - l'outil MCP `read_feed` sur un id inconnu, puis sur un flux injoignable, renvoie un message lisible avec `isError: true`.

## Suivi

Branche `feat/error-handling`, un commit par étape. Chaque case est cochée dans le commit de son étape.
