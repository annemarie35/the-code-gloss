# Plan — Lire les gloses en architecture hexagonale

> Issue [#194](https://github.com/annemarie35/the-code-gloss/issues/194) · branche `refactor/get-gloses-hexagonal`

## Contexte

L'ajout d'une glose est migré ([plan](add-glose-refactoring.md)), sa lecture passe encore par le flux en couches :

```
pages/index.tsx, pages/rss.tsx ─▶ src/actions/gloses-actions.ts (getAllGlosesTerms, httpClient)
   ─▶ GET /api/gloses ─┐
      GET /api/rss ────┴─▶ src/lib/service/get-gloses.ts (getGlosesInMemory)
                              ─▶ infra/database/repositories.ts (selectAllGloses) ─▶ PostgreSQL
```

Défauts de ce flux :

- **Deux lectures de la même table** : `selectAllGloses` (`SELECT *`, sans `ORDER BY`) pour le site, `pgGloseRepository.findAll` (colonnes nommées, triées par id) pour le MCP. L'ordre des cartes n'est pas garanti.
- **Un cast à la place d'une conversion** : `data as GloseComplete`. Une colonne `NULL` traverse jusqu'au navigateur, et `GlossGrid` plante sur `tags.split`.
- **Aucune gestion d'erreur** dans les deux routes : une base indisponible n'est ni journalisée ni traduite par notre code.
- **Le XML du flux RSS est construit dans la route.**
- **Le cœur importe `src/lib`** : `searchGloses` utilise `filterByThemes`, une exception tolérée par ESLint (`toleratedCoreImports`).

**Périmètre** : `GET /api/gloses`, `GET /api/rss`, la page d'accueil et la page `/rss`. Les personnes restent dans le flux en couches, donc `src/lib/http.ts` aussi.

Ce qui existe déjà et qu'on réutilise : le port `GloseRepository.findAll`, `pgGloseRepository` et ses tests testcontainers, le fake `inMemoryGloseRepository`, `toGloseDto`, `glosesController`, `orInternalError`, `src/client/api/gloses-api.ts`.

## Cible

```
pages/index.tsx, pages/rss.tsx ─▶ client/api/gloses-api.ts (listGloses, httpRequest)
   ─▶ GET /api/gloses ─▶ glosesController.list ─┐
      GET /api/rss ────▶ glosesController.rss ──┴─▶ usecases/gloses/list-gloses.ts
                                                       ─▶ ports/glose-repository ◀─ pgGloseRepository ─▶ PostgreSQL
```

## Décisions

1. **Les tests Playwright d'abord, sur le code actuel.** Ils décrivent ce que voit l'utilisateur et ne connaissent ni les actions, ni les services, ni la forme du JSON. Ils doivent passer avant le refactoring, puis à chaque étape sans être modifiés. Si l'un d'eux doit changer, ce n'est plus un refactoring.
2. **Les gloses des tests sont insérées en SQL**, pas par le formulaire : la lecture est testée seule, sans consommer la limite de 10 `POST` par minute. Le parcours d'ajout reste dans [e2e-add-glose](../e2e-add-glose.md), qui réutilisera le nettoyage de la table.
3. **Un use case `listGloses`**, plutôt que `searchGloses({})` : une intention par fichier, comme `listFeedSubscriptions`. Il renvoie `Promise<GloseComplete[]>` sans `Result`, car aucune erreur n'est attendue.
4. **`GET /api/gloses` renvoie le DTO, donc `createdAt` au lieu de `created_at`**, comme le `POST` et les flux. C'est le seul changement du contrat JSON. Les seuls consommateurs connus sont nos deux pages : la route et le navigateur basculent dans le même commit (étape 7). Le MCP garde `created_at`.
5. **`filterByThemes` entre dans le domaine** (`src/core/domain/glose/filter-by-themes.ts`), générique sur `{ themes: Theme[] }` pour accepter l'entité (MCP) et le DTO (page d'accueil). C'est une fonction pure importée par le navigateur, comme `THEMES` et `themeLabel` aujourd'hui. La règle écrite ne parle que de types et de DTO : la préciser relève de #179.
6. **Une date absente** (`created_at` est nullable) devient `''` avec `pgGloseRepository`, et `formatDate('')` lève une `RangeError` qui ferait planter la page d'accueil (aujourd'hui, `null` affiche le 1er janvier 1970). Le flux RSS omet alors `<pubDate>`, et les pages n'affichent pas de date.
7. **Limites de débit inchangées** : 60 par minute pour les gloses, 30 pour le RSS, sur le compteur partagé `ip` (#159).

**Hors périmètre** : le `<link>http://localhost:3000</link>` du flux RSS (faux en production) et un `]]>` dans une glose, qui casse le CDATA. Le refactoring les garde tels quels, à traiter dans une issue à part.

## Étapes (TDD : test rouge → code → vert)

### Filet de sécurité, avant de toucher au code de production

- [x] 1. **Support e2e** (`integration-tests/support/prepare-database.ts`)
    - `clearGloses(connection)` : `TRUNCATE gloses RESTART IDENTITY`, toujours sur `code_gloss_e2e`, comme `clearFeedSubscriptions`.
    - `insertGloses(connection, gloses)` : insère des gloses avec une date fixe, sur la même base.
    - Tests dans `__tests__/integration-tests/support/prepare-database.test.ts` (`npm run test:db`) : la base nommée par la connexion n'est jamais touchée.
- [x] 2. **Tests Playwright de la lecture** (`integration-tests/read-gloses.spec.ts`), verts sur le code actuel
    - Page d'accueil : deux gloses en base donnent deux cartes, avec titre, description, date, tags et thèmes.
    - Filtre : un thème ne garde que ses gloses, deux thèmes gardent l'union, tout désélectionner ramène toutes les cartes.
    - Base vide : aucune carte, aucun message d'erreur, et le chargement se termine.
    - API en erreur (`page.route` répond 500 à `/api/gloses`) : « Une erreur est survenue. » s'affiche.
    - Page `/rss` : titre, description et date de chaque glose, et le lien vers `/api/rss`.
    - `GET /api/rss` (par `request`) : 200, `application/rss+xml`, un `<item>` par glose avec titre, description, catégorie et `pubDate`.
    - Dates insérées à midi UTC, pour que le jour affiché ne dépende pas du fuseau.
    - Vérifier que chaque cas peut échouer : casser à la main le filtre, la date ou un champ du RSS, voir le test rouge, puis annuler.
    - Fait : sept pannes volontaires (filtre, glose perdue, dates de la carte, de la page `/rss` et du flux, erreur masquée, erreur sur base vide), chacune fait échouer le bon test.
    - Pas de mode `serial` dans cette spec : `workers: 1` suffit, et un échec ne masque pas les cas suivants.
- [x] 3. **Point de départ** : `npm run test`, `npm run test:db` et `npm run test:integration` verts, commités avant l'étape 4.

### Cœur

- [x] 4. **`filterByThemes` dans le domaine** (décision 5)
    - Déplacer le fichier et son test, mettre à jour `search-gloses.ts` et `pages/index.tsx`, supprimer `src/lib/filter-by-themes.ts`.
    - Retirer `search-gloses.ts` de `toleratedCoreImports` et adapter `__tests__/eslint.config.test.ts`, dont plusieurs cas s'appuient sur cette exception.
- [x] 5. **Use case `listGloses`** (`src/core/usecases/gloses/list-gloses.ts`)
    - `({ gloseRepository }) => async () => gloseRepository.findAll()`.
    - Tests avec `inMemoryGloseRepository` : toutes les gloses, liste vide.
    - Règle no-throw (ADR 003) étendue à `src/core/usecases/gloses/**`, avec ses cas de test.

### Entrée HTTP et navigateur

- [x] 6. **Contrôleur, presenter RSS et container**, sans changer les routes
    - `glosesController.list` : 200 `{ message, gloses }` en DTO, exception → 500 journalisée par `orInternalError`.
    - `src/adapters/presenters/gloses-rss-presenter.ts` : gloses → XML, le même qu'aujourd'hui, sans `<pubDate>` si la date est absente (décision 6).
    - `glosesController.rss` : en-tête `Content-Type` et XML, même 500.
    - `container.ts` injecte `listGloses({ gloseRepository })`.
    - Tests : contrôleur avec un stub du use case, presenter en fonction pure.
- [x] 7. **Bascule de `GET /api/gloses` et du navigateur**, en un seul commit (décision 4)
    - Route : limite de débit, puis `container.glosesController.list(req, res)`. `ResponseData` disparaît.
    - Client : `listGloses()` dans `gloses-api.ts`, qui renvoie `{ gloses, error }`. Tests : succès, erreur avec et sans `code`, réseau coupé.
    - `pages/index.tsx`, `pages/rss.tsx`, `GlossTermsList` et `GlossGrid` passent à `GloseDto` et `createdAt`, sans date affichée si elle est absente.
    - `npm run test:integration` vert, specs inchangées.
- [x] 8. **Bascule de `GET /api/rss`** : limite de débit, puis `container.glosesController.rss(req, res)`.
    - Les cas sur le XML quittent `__tests__/src/api/rss.test.ts` pour les tests du presenter. La route garde la délégation et la 429.
    - `npm run test:integration` vert, specs inchangées.

### Fin

- [x] 9. **Suppression de l'ancien flux**, avec les tests correspondants
    - `src/actions/gloses-actions.ts`, `src/lib/service/get-gloses.ts`, `infra/database/repositories.ts`.
    - `SELECT_ALL` dans `infra/database/sql_queries.ts` : son test part avec elle, `pg-glose-repository.test.ts` relit déjà les gloses et leurs thèmes contre une vraie base.
    - Chercher les appelants restants avant chaque suppression.
- [x] 10. **Documentation**
    - `ARCHITECTURE.md` (tranches migrées, exception de `search-gloses.ts`, exemples du tableau des tests), `CLAUDE.md` (`src/actions/`).
    - `documentation/architecture.md` et `documentation/architecture-cible.md` (correspondance existant → cible).
    - Une entrée dans `documentation/journal.md`.
- [x] 11. **Vérifications finales**
    - `npm run test`, `npm run test:db`, `npm run test:integration`, `npm run type-check`, `npm run lint`.
    - `/verify` : page d'accueil, filtre, page `/rss`, `/api/rss`, et `search_gloses` par le MCP.
    - Regarder si #14 (« Get /gloses returns the last glose saved, not the list ») peut être fermée : le test à deux gloses de l'étape 2 y répond.
    - Vu : le bug venait de Knex, retiré depuis, et la lecture renvoie toutes les gloses. Le scénario exact de l'issue (ajouter, puis recharger) sera couvert par [e2e-add-glose](../e2e-add-glose.md).
    - Déplacer ce plan dans `plans/done/`.

## Risques

- **Compteur de débit partagé par les specs** : toutes viennent de la même IP, et les GET des gloses, des flux et du RSS comptent sur la même clé `ip`, avec des plafonds différents (60 et 30 par minute). Trop de lectures dans la même minute donnent des 429 au RSS ou aux flux. Garder peu de chargements de page par test, et ne pas ajouter de réglage de production pour les tests.
- **Table partagée** : le filet vide `gloses` avant chaque test. Les specs restent en série (`workers: 1`).
- **Travail en parallèle sur `feat/passkey-auth`** : son plan touche aussi `pages/api/gloses.ts`, `container.ts` et la page d'accueil. Fusionner l'une avant d'avancer loin sur l'autre.

## Ordre conseillé

1 → 2 → 3 (filet), 4 → 5 (cœur), 6 → 7 → 8 (bascule), puis 9 → 10 → 11. Un commit par étape, type-check et tests verts à chaque commit.
