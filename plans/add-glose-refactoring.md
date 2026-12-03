# Plan — Ajouter une glose en architecture hexagonale

> Issue [#173](https://github.com/annemarie35/the-code-gloss/issues/173) · branche `refactor/add-glose-hexagonal`

## Contexte

Ajouter une glose passe encore par le flux en couches :

```
GlossTermsForm ─▶ src/actions/gloses-actions.ts (addGlossTerm, httpClient, URL localhost:3000 en dur)
   ─▶ POST /api/gloses (JSON.parse, areValidThemes, aucune gestion d'erreur)
      ─▶ src/lib/service/add-glose.ts (AddGlose : mute la glose, new Date())
         ─▶ infra/database/repositories.ts (insertGlose) ─▶ PostgreSQL
```

Défauts de ce flux, que la migration corrige au passage :

- **Pas de validation** : un titre de plus de 100 caractères, une description de plus de 500 ou des tags de plus de 200 font échouer l'`INSERT` (`varchar` de la table). L'erreur n'est rattrapée nulle part : réponse 500 sans corps exploitable.
- **Un corps JSON invalide** fait lever `JSON.parse` dans la route, avec le même résultat.
- **Le service mute son argument** (`glose.created_at = …`) et lit l'heure système, ce qui force ses tests à `vi.useFakeTimers` et `vi.mock`.

On suit [ARCHITECTURE.md](../ARCHITECTURE.md), section « Adding a slice », avec la tranche feeds comme modèle.

**Périmètre : l'ajout seulement.** La lecture (`GET /api/gloses`, `getGlosesInMemory`, `getAllGlosesTerms`) reste dans le flux en couches : on ne la migre pas au passage. `src/core/domain/models/Glose.ts` (`THEMES`, `Theme`, `GloseComplete`) ne bouge pas non plus, parce que la lecture, le serveur MCP et les seeds l'utilisent.

## Cible

```
GlossTermsForm ─▶ action du formulaire (à côté du composant) ─▶ src/client/api/gloses-api.ts (httpRequest, Result)
   ─▶ POST /api/gloses (route mince : méthode, même origine, rate limit)
      ─▶ adapters/api/gloses-controller.ts (parse, glose-error-status, presenter)
         ─▶ use case addGlose ─▶ entité createGlose (validation, Result)
            ─▶ port GloseRepository.save ◀─ infrastructure/postgres/pg-glose-repository.ts
            ─▶ port Clock ◀─ infrastructure/system-clock.ts
```

## Décisions à valider

1. **Brancher après #183.** `ARCHITECTURE.md` et la règle ESLint de dépendance du cœur ne sont que dans le PR #183. On le fusionne d'abord, puis on rebase cette branche sur `main` avant d'écrire du code.
2. **Comportement inchangé pour les thèmes.** Le formulaire exige un thème, mais l'API accepte une glose sans thème. Comme c'est un refactoring, l'entité garde cette règle (zéro thème accepté, thèmes inconnus refusés). Rendre un thème obligatoire est une autre story.
3. **Ce qui change pour l'utilisateur.** Les longueurs maximales (100, 500, 200) et les champs vides deviennent une 400 `invalid-glose`, avec un message lisible affiché par le formulaire, au lieu d'une 500.
4. **Une limite de débit sur le `POST`**, avec son propre compteur `${ip}:glose-write` (par exemple 10 par minute). Elle répond en partie à #168 (n'importe qui peut écrire une glose). À retirer du plan si tu préfères la traiter dans #168.
5. **`INSERT_GLOSE` prend un `RETURNING`**, pour que `save` renvoie la glose avec son id. Les seeds, qui l'utilisent aussi, ignorent les lignes renvoyées et ne changent pas.

## Étapes (TDD : test rouge → code → vert)

- [ ] 0. **Préparation**
    - Fusionner #183, puis rebaser `refactor/add-glose-hexagonal` sur `main`.
    - Copier ce plan dans `plans/add-glose-refactoring.md` et le commiter avec le code (c'est fait si tu lis ce fichier dans la branche).
- [ ] 1. **Domaine : erreurs et entité** (`src/core/domain/glose/`)
    - `glose-errors.ts` : `InvalidGlose` (`{ kind: 'invalid-glose', message }`), sa fabrique `invalidGlose(message)` et le type union `GloseError`.
    - `NewGlose.ts` : type `NewGlose` (`title`, `description`, `tags`, `themes: Theme[]`, `createdAt: Date`) et `createGlose(input, now): Result<NewGlose, InvalidGlose>`.
        - Espaces enlevés autour du titre, de la description et des tags.
        - Champ vide ou trop long (100, 500, 200 : les tailles des colonnes) → `err(invalid-glose)` avec un message en français.
        - Thème inconnu → `err(invalid-glose)`. `themes` absent → `[]`.
    - Tests purs, sans mock : chaque règle, et une glose valide.
- [ ] 2. **Port** : `save(glose: NewGlose): Promise<GloseComplete>` dans `src/core/ports/glose-repository.ts`. Pas de fichier de test : `tsc` vérifie les implémentations annotées (ARCHITECTURE.md, « Tests — mandatory »).
- [ ] 3. **Fake** : `inMemoryGloseRepository` implémente `save` (id croissant) et expose `gloses`, pour vérifier une command par l'état du fake.
- [ ] 4. **Use case `addGlose`** (`src/core/usecases/gloses/add-glose.ts`)
    - `({ gloseRepository, clock }) => async (input) => Result<GloseComplete, InvalidGlose>`.
    - Il appelle `createGlose(input, clock.now())`, renvoie l'erreur telle quelle, sinon `gloseRepository.save`.
    - Tests avec `inMemoryGloseRepository` et `fixedClock` : glose enregistrée avec la date de l'horloge, glose invalide non enregistrée.
- [ ] 5. **Règle no-throw (ADR 003)** : étendre le bloc `no-restricted-syntax` de `eslint.config.mjs` à `src/core/domain/glose/**` et `src/core/usecases/gloses/add-glose.ts`, avec les cas correspondants dans `__tests__/eslint.config.test.ts`.
- [ ] 6. **Adaptateur Postgres**
    - `INSERT_GLOSE` (`infra/database/sql_queries.ts`) : ajouter `RETURNING id, title, description, tags, created_at, themes`.
    - `pgGloseRepository.save` : insère, puis convertit la ligne renvoyée avec le `toGlose` existant.
    - Test contre une vraie base (testcontainers, `npm run test:db`), comme `pg-feed-subscription-repository` : la glose relue par `findAll` est celle renvoyée par `save`.
- [ ] 7. **Presenter, erreurs HTTP et contrôleur**
    - `src/adapters/presenters/glose-presenter.ts` : `toGloseDto(glose)`.
    - `src/adapters/api/glose-error-status.ts` : `{ 'invalid-glose': 400 } as const satisfies Record<GloseError['kind'], number>`.
    - `src/adapters/api/gloses-controller.ts`, action `add` :
        - lit le corps, en texte ou en objet, comme `parseAskInput` : un corps illisible donne 400 `invalid-request` ;
        - une erreur métier donne son statut et `{ error, code }` ;
        - une exception devient une 500 journalisée (`orInternalError`) ;
        - succès : 201 avec la glose en DTO.
    - Tests avec un use case remplacé par un stub : 201, 400 `invalid-request`, 400 `invalid-glose`, 500.
- [ ] 8. **Container** : `glosesController` dans `src/composition/container.ts`, branché sur `addGlose({ gloseRepository, clock: systemClock })`. Le `pgGloseRepository(query)` est partagé avec `createMcpDeps`.
- [ ] 9. **Route** `src/pages/api/gloses.ts`
    - `POST` : même origine (sinon 403), limite de débit `${ip}:glose-write` (décision 4, sinon 429), puis `container.glosesController.add(req, res)`.
    - `GET` : inchangé.
    - Plus de `JSON.parse`, d'`areValidThemes` ni d'import de `src/lib/service/add-glose`.
    - Mettre à jour `__tests__/src/api/gloses.test.ts` : la route délègue au contrôleur, 403, 429, 405.
- [ ] 10. **Client HTTP** : `addGlose(input)` dans `src/client/api/gloses-api.ts`, par `httpRequest`.
    - Renvoie `{ glose, error }`. Le message de l'API est affiché quand il a un `code`, un texte générique sinon (comme `feeds-api.ts`).
    - URL relative `/api/gloses` : fin du `http://localhost:3000` en dur.
    - Tests : succès, erreur avec `code`, erreur sans `code`, réseau coupé.
- [ ] 11. **Formulaire**
    - L'action passée à `useActionState` vit à côté de `GlossTermsForm` (`architecture-cible.md`, « Pourquoi pas `actions/` ? ») : elle lit le `FormData` et appelle `client/api/gloses-api.ts`.
    - `addGlossTerm` est retiré de `src/actions/gloses-actions.ts`, qui garde `getAllGlosesTerms`.
    - Le formulaire affiche le message d'une glose invalide.
    - Tests du composant : succès, glose invalide, erreur réseau.
- [ ] 12. **Suppression de l'ancien flux**
    - `src/lib/service/add-glose.ts` et son test.
    - `insertGlose` dans `infra/database/repositories.ts` et ses tests (`selectAllGloses` reste pour la lecture).
- [ ] 13. **Documentation**
    - `ARCHITECTURE.md` : citer l'ajout de glose comme deuxième tranche migrée.
    - `documentation/architecture-cible.md` : tableau « Correspondance existant → cible » et étapes de migration.
    - Une entrée dans `documentation/journal.md`.
- [ ] 14. **Vérifications**
    - `npm run test`, `npm run type-check`, `npm run lint`, `npm run test:db`.
    - `/verify` : base démarrée, `npm run dev`, ajout d'une glose depuis le formulaire, puis glose trop longue (message affiché), puis 403 pour une autre origine.

## Ordre conseillé

0, puis 1 → 2 → 3 → 4 → 5 (le cœur), 6 (Postgres), 7 → 8 → 9 (l'entrée HTTP), 10 → 11 (le navigateur), puis 12, 13 et 14. Un commit par étape, chacune livrable seule.
