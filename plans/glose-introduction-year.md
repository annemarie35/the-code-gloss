# Plan — Année d'introduction d'un concept sur les gloses

> Issue [#218](https://github.com/annemarie35/the-code-gloss/issues/218) · branche `feat/glose-introduction-year`

## Contexte

Une glose décrit un concept qui a une date de naissance, souvent citée dans la description (« Introduced by Larry Constantine […] in 1974 ») mais noyée dans le texte. On ajoute une colonne `introduction_year` à la table `gloses`, et la carte l'affiche quand elle est renseignée.

Chemin d'une glose aujourd'hui, de la base à la carte :

```
migrations.sql ─▶ gloses (table)
   ─▶ sql_queries.ts (SELECT_ALL_GLOSES_BY_ID, INSERT_GLOSE)
      ─▶ pgGloseRepository.toGlose ─▶ GloseComplete (core/domain/models/Glose.ts)
         ─▶ toGloseDto (GloseDto) ─▶ GET /api/gloses ─▶ gloses-api.ts ─▶ GlossGrid (carte)
         ─▶ search_gloses (schéma zod `glose` de create-mcp-server.ts)
```

Écriture : `createGlose` (`NewGlose.ts`) ─▶ `addGlose` ─▶ `pgGloseRepository.save` ─▶ `INSERT_GLOSE`. Seeds : `create_gloses_and_seeds.ts` (`seeds.json`) et `gloses_seeds.sql`.

**Migration en local et en production** : rien de nouveau à construire. `migrations.sql` est rejoué par `npm run database:migrations` en local, et par la `release_command` de Fly (`node infra/database/scripts/migrate.ts`) avant chaque déploiement. Il suffit que la nouvelle instruction soit rejouable.

## Décisions

1. **Nom et type** : `introduction_year SMALLINT` en base (comme `people.year_of_birth`), `introduction_year: number | null` dans `GloseComplete` (même casse que `created_at`), `introductionYear: number | null` dans `GloseDto` et dans la sortie de `search_gloses`.
2. **Facultative** (`NULL` autorisé) : beaucoup de concepts n'ont pas d'année sûre, et les lignes existantes n'en ont pas. La carte n'affiche rien quand elle vaut `null`.
3. **Règles dans le domaine** : un entier, au moins 1, au plus l'année de `now` (déjà passé à `createGlose`). Erreur `invalid-glose` avec un message en français. La base ajoute seulement `CHECK (introduction_year > 0)` : une contrainte avec `now()` n'a pas sa place dans un `CHECK`.
4. **Migration rejouable** : `ADD COLUMN IF NOT EXISTS`, puis la contrainte dans un bloc `DO` (`DROP CONSTRAINT IF EXISTS` puis `ADD`), comme `gloses_themes_check`.
5. **Affichage dans la carte** : un libellé et sa valeur, en liste de description, comme la carte le fait pour « Créé le » mais avec la sémantique HTML :

    ```html
    <dl>
        <dt>Introduit en</dt>
        <dd><time dateTime="1974">1974</time></dd>
    </dl>
    ```

    - Un `<dl>` pour le contenu de type métadonnée (Modern Web Guidance : card). Proposition, à valider.
    - `<time dateTime="1974">` : le HTML accepte une année seule dans `datetime`. Ce point ne vient pas d'un guide.
    - Le guide `card` propose aussi `<article>`, un en-tête et une grille en `subgrid` : hors périmètre, la carte reste un `<div>` (Modern Web Guidance : card, dont on s'écarte ici).

6. **Saisie dans le formulaire d'ajout** : un champ facultatif, sinon seules les seeds et le SQL rempliraient la colonne (étapes 9 et 10).
7. **Gloses déjà en base (dev, Fly)** : un script séparé `infra/database/scripts/backfill-introduction-year.sql`, rejouable (`UPDATE gloses SET introduction_year = … WHERE title = … AND introduction_year IS NULL`), lancé une fois à la main en dev puis sur Fly (étape 11). `migrations.sql` reste le schéma seul. Écartés : les `UPDATE` dans `migrations.sql` (schéma et données mélangés), et les seeds seules (les bases existantes garderaient `NULL`).

## Modern Web Guidance

Guides consultés avec le CLI `@1.0.4` : `card`, `accessibility`, `forms` (recherches « semantic date time markup », « card component layout », « numeric input field »). Aucun guide sur l'année seule : les guides de dates parlent de Temporal, inutile pour un entier.

Pour le champ du formulaire :

- `<input type="text" inputmode="numeric" pattern="\d{1,4}" maxlength="4">` plutôt que `type="number"`, qui ajoute des boutons de défilement (Modern Web Guidance : forms). Proposition, à valider.
- Une aide liée par `aria-describedby` (« Facultatif, par exemple 1974 »), et pas d'attribut `required` (Modern Web Guidance : forms). Proposition, à valider.
- L'issue [#214](https://github.com/annemarie35/the-code-gloss/issues/214) traite l'accessibilité de tout le formulaire : on n'y touche pas ici, hors du nouveau champ.

## Étapes (TDD, un commit par étape)

- [x] 1. **Migration** : `ALTER TABLE gloses ADD COLUMN IF NOT EXISTS introduction_year SMALLINT` et la contrainte `gloses_introduction_year_check` dans un bloc `DO`. Vérifier en jouant `migrations.sql` deux fois sur une base jetable avec des gloses.
- [x] 2. **Modèle** : `introduction_year: number | null` dans `GloseComplete` ; mettre à jour le fake `in-memory-glose-repository.ts` et les fixtures de tests. Le schéma de sortie de `search_gloses` refuse les propriétés en plus : `introduction_year: z.number().nullable()` y entre dès cette étape, sinon l'outil MCP échoue.
- [x] 3. **Domaine** : `createGlose` accepte `introductionYear` facultatif (absent ou `null` → `null`), refuse un non-entier, un nombre < 1 ou > l'année de `now`. Tests dans `NewGlose.test.ts`.
- [x] 4. **Adaptateur Postgres** : `introduction_year` dans `SELECT_ALL_GLOSES_BY_ID` et `INSERT_GLOSE` (`sql_queries.ts`), `save` et `toGlose` (`pg-glose-repository.ts`). Tests testcontainers (`npm run test:db`) : lecture d'une glose avec et sans année.
- [x] 5. **Contrôleur** : `parseGloseInput` laisse passer `introductionYear`. Tests du contrôleur : 400 `invalid-glose` pour une année invalide. Aucun code à changer : `parseGloseInput` transmet déjà tout le corps ; les tests fixent ce comportement.
- [x] 6. **Presenter** : `introductionYear` dans `GloseDto` / `toGloseDto`. Tests. (Le schéma MCP est fait à l'étape 2.)
- [x] 7. **Carte** : `GlossGrid` affiche le `<dl>` avec `<time>` quand l'année est là, rien sinon. Tests de composant pour les deux cas.
- [x] 8. **Seeds** : `introduction_year` dans `GloseSeed`, `create_gloses_and_seeds.ts`, `seeds.json` et `gloses_seeds.sql`, pour chaque glose dont l'année est sûre (celle déjà citée dans la description, ou vérifiée à la source), `null` sinon. Rejouer `gloses_seeds.sql` dans une base jetable. Règle : une année seulement quand la description dit que le concept a été introduit, nommé, formulé ou énoncé cette année-là ; `null` pour « popularisé », « décrit dans », « standardisé » ou une décennie. 25 gloses ont une année, 31 restent à `null`. `GloseSeed` et le script TypeScript passaient déjà l'année depuis l'étape 4.
- [x] 9. **Formulaire** : champ facultatif dans `gloss-terms-form.tsx`, lu par `gloss-terms-form-action.ts` (vide → absent). Tests du formulaire et de l'action.
- [x] 10. **Client** : `gloses-api.ts` envoie `introductionYear`. Tests. Fait avant l'étape 9, que l'action du formulaire appelle. `introductionYear?: number | string` : l'action envoie le texte saisi tel quel quand ce n'est pas un nombre, pour que le domaine le refuse avec son message.
- [x] 11. **Rattrapage** : `backfill-introduction-year.sql`, généré depuis `seeds.json`, joué en dev ; la commande pour Fly dans `CLAUDE.md` (section Database Migrations).
- [x] 12. **E2E** : `insertGloses` (`prepare-database.ts`) accepte l'année ; `read-gloses.spec.ts` vérifie qu'une glose avec une année l'affiche (Conway's law, 1968, année sûre, plutôt que TDD, restée à `null` dans les seeds), qu'une glose sans année n'a pas de ligne d'année, et qu'une glose ajoutée par le formulaire avec son année l'affiche après rechargement.
- [x] 13. **Documentation** : collection Postman (`documentation/api/`), `CLAUDE.md` si une commande change. Fait : collection Postman (exemple et descriptions de `GET` et `POST /api/gloses`), `CLAUDE.md` à l'étape 11. La skill `add-glose` (`.claude/skills/`, protégé en écriture par le sandbox) est mise à jour à la main par l'utilisatrice, d'après le patch proposé.
- [x] 14. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test`, `npm run test:db`, `npm run test:integration`, puis la skill `verify` sur la page d'accueil. Fait : type-check, lint, 946 tests unitaires, 89 tests de base, 30 tests Playwright. Dans l'application (`npm run dev`) : la carte de Conway's law affiche « Introduit en 1968 » (`<time datetime="1968">`), WebSocket n'a pas de ligne d'année, `GET /api/gloses` renvoie `introductionYear`, une glose ajoutée avec 2002 l'affiche après rechargement, 2099 est refusée avec son message.
- [ ] 15. **Déploiement** : après le merge, `fly deploy`, vérifier dans `fly logs` que la `release_command` a appliqué la migration, puis `GET /api/gloses` sur https://the-code-gloss.fly.dev.

## Fichiers touchés

- `infra/database/scripts/migrations.sql`, `infra/database/sql_queries.ts`
- `src/core/domain/models/Glose.ts`, `src/core/domain/glose/NewGlose.ts`
- `src/infrastructure/postgres/pg-glose-repository.ts`
- `src/adapters/api/gloses-controller.ts`, `src/adapters/presenters/glose-presenter.ts`, `src/adapters/mcp/create-mcp-server.ts`
- `src/components/gloss-grid.tsx`, `gloss-terms-form.tsx`, `gloss-terms-form-action.ts`, `src/client/api/gloses-api.ts`
- `infra/import_json_file.ts`, `infra/database/seeds/*`
- `integration-tests/support/prepare-database.ts`, `integration-tests/read-gloses.spec.ts`
- les tests miroirs sous `__tests__/`
- `infra/database/scripts/backfill-introduction-year.sql`
