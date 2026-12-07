# Plan — `createdAt` partout pour les gloses

> Issue [#198](https://github.com/annemarie35/the-code-gloss/issues/198) · branche `refactor/glose-created-at`, à rebaser sur `main` après la fusion de la PR #196, avant l'étape 1

## Contexte

La date d'une glose change de nom et de type en route :

```
                  ajout                             lecture
NewGlose.createdAt (Date) ─▶ gloses.created_at ─▶ GloseComplete.created_at (string) ─┬─▶ GloseDto.createdAt (string)  API, pages
                                                                                     ├─▶ <pubDate>                    flux RSS
                                                                                     └─▶ created_at (string)          MCP
```

- **Le nom de la colonne SQL fuit dans le cœur** : `GloseComplete` copie la ligne de la table. `FeedSubscription`, la slice de référence, utilise `createdAt: Date`.
- **La date est un texte dans le domaine** : `toGlosesRss` la reconvertit en `Date`, et `''` veut dire « pas de date » sans que TypeScript oblige à traiter ce cas.
- **`search_gloses` n'a pas de presenter** : il renvoie l'entité brute, donc tout changement de l'entité change le contrat du MCP. `list_feed_subscriptions` passe par `toFeedSubscriptionDto`.

## Cible

```
NewGlose.createdAt (Date) ─▶ gloses.created_at ─▶ Glose.createdAt (Date | null) ─┬─▶ GloseDto.createdAt (string)  API, pages, MCP
                                    ▲                                            └─▶ <pubDate>                    flux RSS
                                    └─ pgGloseRepository, seul à connaître les deux noms
```

## Décisions

1. **`createdAt: Date | null` dans l'entité.** La colonne accepte `NULL` : `null` oblige chaque presenter à traiter la date absente, `''` non.
2. **Le JSON de l'API ne change pas** : `toGloseDto` donne un texte ISO, et `''` sans date. Les pages et `src/client/api/` ne bougent pas.
3. **`search_gloses` renvoie `createdAt`.** C'est le seul changement de contrat. La boîte à questions utilise aussi cet outil, mais Claude lit le résultat comme du texte.
4. **Le MCP d'abord.** Une fois derrière `toGloseDto`, il ne dépend plus de la forme de l'entité, et le changement de contrat a son propre commit.
5. **`GloseComplete` devient `Glose`**, dans un commit à part, sans changement de comportement. Le type reste dans `src/core/domain/models/Glose.ts`, écrit en entier plutôt que dérivé de `NewGlose` : `NewGlose.ts` importe déjà `Theme` de ce fichier, et les deux modules s'importeraient l'un l'autre.

**Hors périmètre** :

- `Person.created_at`, à traiter avec la migration des personnes ;
- une contrainte `NOT NULL` sur `gloses.created_at`, qui supprimerait le cas `null` : il faut d'abord vérifier les données de production ;
- le SQL, les seeds et `E2eGlose`, déjà corrects.

## Étapes (TDD : test rouge → code → vert)

- [ ] 1. **`search_gloses` passe par `toGloseDto`** (`src/adapters/mcp/create-mcp-server.ts`)
    - Test : le `structuredContent` contient `createdAt`, et pas `created_at`. Une glose sans date donne `''`.
    - Code : `created_at` devient `createdAt` dans le schéma zod `glose`, et `items.map(toGloseDto)` dans la réponse, comme pour les abonnements.
    - Vérifier `__tests__/src/mcp/stdio.process.test.ts` et `__tests__/src/infrastructure/claude/claude-glossary-assistant.test.ts`, qui passent par le même serveur.
- [ ] 2. **`createdAt: Date | null` dans l'entité**, en un seul commit, puisque le type casse tous ses usages en même temps
    - Tests d'abord :
        - `pg-glose-repository.test.ts` (`npm run test:db`) : `findAll` et `save` donnent une `Date`, et une colonne `NULL` donne `null` ;
        - `glose-presenter.test.ts` : une `Date` donne un texte ISO, `null` donne `''` ;
        - `gloses-rss-presenter.test.ts` : `<pubDate>` inchangé avec une date, absent avec `null` ;
        - `add-glose.test.ts` : la glose ajoutée porte la date de l'horloge.
    - Code : `models/Glose.ts`, `toGlose` dans `pg-glose-repository.ts`, `glose-presenter.ts`, `gloses-rss-presenter.ts` (plus de `new Date(…)`).
    - Données de test : `inMemoryGloseRepository`, `aGlose`, `test-helpers.ts`, `filter-by-themes.test.ts`, `gloses-controller.test.ts`.
    - **Piège** : `GloseSeed` (`infra/import_json_file.ts`) vaut `Omit<GloseComplete, 'id' | 'created_at'>`. `Omit` accepte une clé qui n'existe pas : oublier de la renommer rendrait `createdAt` obligatoire dans `GloseSeed`, et la lecture du JSON, qui n'est pas typée, ne le signalerait pas.
- [ ] 3. **Renommer `GloseComplete` en `Glose`** dans `src/`, `infra/` et `__tests__/`. Aucun test ne change de comportement.
- [ ] 4. **Vérifier**
    - `npm run type-check`, `npm run lint`, `npm run test`, `npm run test:db`.
    - `npm run test:integration` : `read-gloses.spec.ts` passe **sans être modifié**.
    - `GET /api/gloses` et `GET /api/rss` identiques à l'octet près avant et après, sur la base de dev.
    - `search_gloses` appelé par le serveur MCP local : `createdAt` est présent.
    - `grep -rn created_at src` : il ne reste que les deux repositories Postgres et les fichiers des personnes.
- [ ] 5. **Documentation**
    - `documentation/architecture-cible.md` : la phrase qui cite `GloseComplete`.
    - `documentation/adr/002-glose-reader-find-all-and-filter-in-use-case.md` : ne pas réécrire la décision, ajouter une note datée sur le nouveau nom et la date.
    - `documentation/journal.md`, puis déplacer ce plan dans `plans/done/`.

## Risques

- **Clients du MCP** : un client qui lit `created_at` dans `search_gloses` ne le trouvera plus. Les seuls connus sont Claude Code et la boîte à questions.
- **Conflits** : `feat/passkey-auth` touche aussi aux gloses. Ce plan ne modifie ni `container.ts` ni les routes, ce qui limite le risque.
