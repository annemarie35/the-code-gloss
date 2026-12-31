# Plan — Ajouter une glose en architecture hexagonale

> Issue [#173](https://github.com/annemarie35/the-code-gloss/issues/173) · branche `refactor/add-glose-hexagonal`

## Contexte

Ajouter une glose passe encore par le flux en couches :

```
GlossTermsForm ─▶ src/actions/gloses-actions.ts (addGlossTerm, httpClient, URL localhost:3000 en dur)
   ─▶ POST /api/gloses (même origine, JSON.parse, areValidThemes, aucune gestion d'erreur)
      ─▶ src/lib/service/add-glose.ts (AddGlose : mute la glose, new Date())
         ─▶ infra/database/repositories.ts (insertGlose) ─▶ PostgreSQL
```

Défauts de ce flux, que la migration corrige au passage :

- **Pas de validation** : un titre de plus de 100 caractères, une description de plus de 500 ou des tags de plus de 200 font échouer l'`INSERT` (`varchar` de la table). L'erreur n'est rattrapée nulle part : réponse 500 sans corps exploitable.
- **Un corps JSON invalide** fait lever `JSON.parse` dans la route, avec le même résultat.
- **Le service mute son argument** (`glose.created_at = …`) et lit l'heure système, ce qui force ses tests à `vi.useFakeTimers` et `vi.mock`.

On suit [ARCHITECTURE.md](../../ARCHITECTURE.md), section « Adding a slice », avec la tranche feeds comme modèle.

**Périmètre : l'ajout seulement.** La lecture (`GET /api/gloses`, `getGlosesInMemory`, `getAllGlosesTerms`) reste dans le flux en couches : on ne la migre pas au passage. `src/core/domain/models/Glose.ts` (`THEMES`, `Theme`, `GloseComplete`, `isTheme`) ne bouge pas non plus, parce que la lecture, le serveur MCP et les seeds l'utilisent. Seul `areValidThemes` en sort à la fin : la route était son seul appelant.

Ce qui existe déjà et qu'on étend plutôt que de le créer :

- le port `GloseRepository` (`src/core/ports/glose-repository.ts`), avec `findAll` pour `searchGloses` (MCP) ;
- son adaptateur `pgGloseRepository` et son test testcontainers ;
- le fake `inMemoryGloseRepository` (`__tests__/fakes/in-memory-glose-repository.ts`) et `aGlose` ;
- le port `Clock`, `systemClock` et `fixedClock`.

## Cible

```mermaid
flowchart LR
    subgraph browser["Navigateur"]
        form["GlossTermsForm"]
        formAction["components/gloss-terms-form-action.ts<br/>addGlossTermAction"]
        client["client/api/gloses-api.ts<br/>httpRequest, Result"]
    end

    subgraph driving["Adaptateurs entrants"]
        route["pages/api/gloses.ts<br/>méthode, même origine, rate limit"]
        controller["adapters/api/gloses-controller.ts<br/>glose-error-status.ts<br/>presenters/glose-presenter.ts"]
    end

    core{{"<b>Cœur</b><br/>usecases/gloses/add-glose.ts<br/>domain/glose/NewGlose.ts<br/>domain/glose/glose-errors.ts<br/>ports/glose-repository.ts<br/>ports/clock.ts"}}

    subgraph driven["Adaptateurs sortants"]
        pgRepo["infrastructure/postgres/pg-glose-repository.ts"]
        clock["infrastructure/system-clock.ts"]
    end

    db[("PostgreSQL")]
    composition["composition/container.ts"]

    form --> formAction --> client
    client -- "POST /api/gloses" --> route
    route --> controller
    controller -- "addGlose" --> core
    core -- "GloseRepository.save" --> pgRepo
    core -- "Clock.now" --> clock
    pgRepo --> db
    composition -. "injecte addGlose" .-> controller
    composition -. "injecte pgGloseRepository, systemClock" .-> core

    classDef done fill:#d4edda,stroke:#28a745,color:#155724
    class form,formAction,client,route,controller,core,pgRepo,clock,composition done
```

En vert, ce qui existe déjà : tout le flux, du formulaire (étape 9) aux adaptateurs sortants. Restent la suppression de l'ancien flux, la documentation et les vérifications. À gauche, le côté qui appelle le cœur (navigateur, route Next, contrôleur). À droite, les adaptateurs sortants : chacun implémente un port du cœur, nommé sur la flèche. Les flèches pleines suivent un appel. Les flèches pointillées montrent ce que le container construit et injecte. Les dépendances du code pointent toutes vers le cœur.

## Décisions

1. ~~**Brancher après #183.**~~ Fait : #183 est fusionné dans `main` et la branche part de ce merge.
2. **Comportement inchangé pour les thèmes.** Le formulaire exige un thème, mais l'API accepte une glose sans thème. Comme c'est un refactoring, l'entité garde cette règle (zéro thème accepté, thèmes inconnus refusés). Rendre un thème obligatoire est une autre story.
3. **Ce qui change pour l'utilisateur.** Les longueurs maximales (100, 500, 200) et les champs vides deviennent une 400 `invalid-glose`, avec un message lisible affiché par le formulaire, au lieu d'une 500 (ou d'une ligne enregistrée vide : les colonnes acceptent `NULL`).
4. **Une limite de débit sur le `POST`**, avec son propre compteur `${ip}:glose-write` (par exemple 10 par minute). Elle répond en partie à #168 (n'importe qui peut écrire une glose). À retirer du plan si tu préfères la traiter dans #168.
5. **`INSERT_GLOSE` prend un `RETURNING`**, pour que `save` renvoie la glose avec son id (là où l'exemple de `architecture-cible.md` renvoie `void`). Les seeds et `__tests__/infra/database/sql_queries.test.ts`, qui l'utilisent aussi, ne regardent que `rowCount` ou ignorent le résultat : ils ne changent pas.
6. **Port, fake et adaptateur Postgres dans le même commit.** Ajouter `save` au port casse le type-check de `inMemoryGloseRepository` et de `pgGloseRepository` tant qu'ils ne l'implémentent pas, et le pre-commit lance `tsc`. L'adaptateur passe donc avant le use case, contrairement à l'ordre de « Adding a slice ».

## Étapes (TDD : test rouge → code → vert)

- [x] 0. **Préparation**
    - #183 fusionné, `refactor/add-glose-hexagonal` part de `main`.
    - Ce plan est commité dans la branche.
- [x] 1. **Domaine : erreurs et entité** (`src/core/domain/glose/`)
    - `glose-errors.ts` : `InvalidGlose` (`{ kind: 'invalid-glose', message }`), sa fabrique `invalidGlose(message)` et le type union `GloseError`.
    - `NewGlose.ts` : type `NewGlose` (`title`, `description`, `tags`, `themes: Theme[]`, `createdAt: Date`) et `createGlose(input: GloseInput, now): Result<NewGlose, InvalidGlose>`. Le nom évite la confusion avec `GloseComplete`, qui reste dans `models/Glose.ts`.
        - `GloseInput` a des champs `unknown` : le corps de la requête n'est pas fiable, l'entité vérifie tout et le contrôleur n'a qu'à vérifier qu'il a un objet.
        - Espaces enlevés autour du titre, de la description et des tags.
        - Champ absent, autre chose qu'un texte, vide ou trop long (100, 500, 200 : les tailles des colonnes) → `err(invalid-glose)` avec un message en français.
        - Longueur comptée en caractères comme PostgreSQL (un emoji compte une fois), après le `trim`.
        - Thème inconnu ou `themes` qui n'est pas une liste → `err(invalid-glose)`, avec `isTheme`. `themes` absent → `[]`.
    - Tests purs, sans mock : chaque règle, et une glose valide.
- [x] 2. **Port, fake et adaptateur Postgres** (décision 6, un seul commit)
    - Port : ajouter `save(glose: NewGlose): Promise<GloseComplete>` à `GloseRepository`, à côté de `findAll`. Pas de fichier de test : `tsc` vérifie les implémentations annotées (ARCHITECTURE.md, « Tests — mandatory »).
    - Fake : `inMemoryGloseRepository` implémente `save` (id croissant) et expose `gloses`, pour vérifier une command par l'état du fake. `findAll` lit le même état, et les tests de `searchGloses` ne changent pas.
    - `INSERT_GLOSE` (`infra/database/sql_queries.ts`) : ajouter `RETURNING id, title, description, tags, created_at, themes`.
    - `pgGloseRepository.save` : insère, puis convertit la ligne renvoyée avec le `toGlose` du même fichier.
    - Test contre une vraie base (`npm run test:db`), dans `pg-glose-repository.test.ts` : la glose relue par `findAll` est celle renvoyée par `save`.
- [x] 3. **Use case `addGlose`** (`src/core/usecases/gloses/add-glose.ts`)
    - `({ gloseRepository, clock }) => async (input) => Result<GloseComplete, InvalidGlose>`.
    - Il appelle `createGlose(input, clock.now())`, renvoie l'erreur telle quelle, sinon `gloseRepository.save`.
    - Tests avec `inMemoryGloseRepository` et `fixedClock` : glose enregistrée avec la date de l'horloge, glose invalide non enregistrée.
- [x] 4. **Règle no-throw (ADR 003)** : étendre le bloc `no-restricted-syntax` de `eslint.config.mjs` à `src/core/domain/glose/**` et `src/core/usecases/gloses/add-glose.ts`, avec les cas correspondants dans `__tests__/eslint.config.test.ts`.
- [x] 5. **Presenter, erreurs HTTP et contrôleur**
    - `src/adapters/presenters/glose-presenter.ts` : `toGloseDto(glose)`, avec `createdAt` en camelCase comme le DTO des feeds (`GET /api/gloses`, pas migré, garde `created_at`).
    - `src/adapters/api/glose-error-status.ts` : `{ 'invalid-glose': 400 } as const satisfies Record<GloseError['kind'], number>`.
    - `src/adapters/api/gloses-controller.ts`, action `add` :
        - lit le corps, en texte ou en objet, comme `parseAskInput` : un corps illisible, ou qui n'est pas un objet JSON, donne 400 `invalid-request` ;
        - une erreur métier donne son statut et `{ error, code }` ;
        - une exception devient une 500 journalisée, par `orInternalError(res, logPrefix, run)`, extraite dans `src/adapters/api/or-internal-error.ts` avec son test. `feeds-controller.ts` et `ask-controller.ts` l'utilisent aussi, à la place de leur copie locale ;
        - succès : 201 avec `{ message, glose }`, la glose en DTO.
    - Tests avec un use case remplacé par un stub : 201, 400 `invalid-request`, 400 `invalid-glose`, 500.
- [x] 6. **Container** : `glosesController` dans `src/composition/container.ts`, branché sur `addGlose({ gloseRepository, clock: systemClock })`. Un seul `pgGloseRepository(query)` au niveau du module, partagé avec `createMcpDeps` (qui en crée un aujourd'hui à chaque appel).
- [x] 7. **Route** `src/pages/api/gloses.ts`
    - `POST` : même origine (sinon 403, déjà en place), limite de débit `${ip}:glose-write` à 10 par minute (décision 4, sinon 429 `too-many-gloses`), puis `container.glosesController.add(req, res)`.
    - `GET` : inchangé.
    - Plus de `JSON.parse`, d'`areValidThemes` ni d'import de `src/lib/service/add-glose`.
    - Mettre à jour `__tests__/src/api/gloses.test.ts` : la route délègue au contrôleur, 403, 429, 405. Le cas « thème inconnu → 400 » passe dans les tests de l'entité.
- [x] 8. **Client HTTP** : `addGlose(input)` dans `src/client/api/gloses-api.ts`, par `httpRequest`.
    - Renvoie `{ glose, error }`. Le message de l'API est affiché quand il a un `code`, un texte générique sinon (`messageOf`, comme `feeds-api.ts`).
    - URL relative `/api/gloses` : fin du `http://localhost:3000` en dur.
    - Tests : succès, erreur avec `code` (`invalid-glose`, `too-many-gloses`), erreur sans `code` (500, 403, corps illisible), réseau coupé.
- [x] 9. **Formulaire**
    - L'action passée à `useActionState`, `addGlossTermAction`, vit à côté de `GlossTermsForm`, dans `src/components/gloss-terms-form-action.ts` (`architecture-cible.md`, « Pourquoi pas `actions/` ? ») : elle lit le `FormData` et appelle `client/api/gloses-api.ts`. Le type de l'état, `GlossTermsFormState`, y remplace `InitialState`.
    - `addGlossTerm` est retiré de `src/actions/gloses-actions.ts`, qui garde `getAllGlosesTerms`, avec ses tests dans `__tests__/src/actions/gloses-actions.test.ts`.
    - Le formulaire affiche le message d'une glose invalide.
    - Tests du composant : succès, glose invalide, erreur réseau.
- [x] 10. **Suppression de l'ancien flux**
    - `src/lib/service/add-glose.ts` et `__tests__/src/lib/service/add-glose.test.ts`.
    - `insertGlose` dans `infra/database/repositories.ts` et ses tests dans `__tests__/infra/database/repositories.test.ts` (`selectAllGloses` reste pour la lecture).
    - `areValidThemes` dans `src/core/domain/models/Glose.ts` et ses tests : plus aucun appelant.
- [x] 11. **Documentation**
    - `ARCHITECTURE.md` : citer l'ajout de glose parmi les tranches migrées (paragraphe d'introduction de « Hexagonal architecture »).
    - `documentation/architecture-cible.md` : tableau « Correspondance existant → cible » et étapes de « Migration incrémentale ».
    - Une entrée dans `documentation/journal.md`.
- [x] 12. **Vérifications**
    - `npm run test`, `npm run type-check`, `npm run lint`, `npm run test:db`.
    - `/verify` : base démarrée, `npm run dev`, ajout d'une glose depuis le formulaire, puis glose trop longue (message affiché), puis 403 pour une autre origine.

## Ordre conseillé

1 → 2 → 3 → 4 (le cœur et sa persistance), 5 → 6 → 7 (l'entrée HTTP), 8 → 9 (le navigateur), puis 10, 11 et 12. Un commit par étape, chacune livrable seule : le type-check et les tests passent à chaque commit.
