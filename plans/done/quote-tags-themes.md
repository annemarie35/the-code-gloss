# Plan — Tags et thèmes des citations

> Pas d'issue · branche `feat/quote-tags-themes`

## Contexte

Les gloses ont des `tags` (texte libre, séparé par des virgules) et des `themes` (liste fermée `THEMES`, colonne `text[]` avec un `CHECK`). Les citations n'ont ni l'un ni l'autre. On les leur donne, sur le modèle des gloses, en traversant la slice `quote` de l'intérieur vers l'extérieur :

```
quotes-form ─▶ quotes-api ─▶ pages/api/quotes.ts ─▶ quotes-controller (zod) ─▶ add-quote / list-quotes (domain/quote) ─▶ pg-quote-repository
quotes-list ◀─ QuoteDto ◀─ quote-presenter
```

## Décisions (validées le 2026-12-30)

1. **Tags facultatifs**, contrairement aux gloses où ils sont obligatoires : les 14 citations existantes n'en ont pas, et une citation reste lisible sans. Texte libre, au plus 200 caractères comme les gloses et les personnes, caractère NUL refusé, `trim`. Vide → `null`. Colonne `tags VARCHAR(200)`.
2. **Thèmes facultatifs, plusieurs par citation**, pris dans la même liste `THEMES` que les gloses : un seul vocabulaire pour filtrer tout le site. Doublons retirés, thème inconnu refusé avec le même message que les gloses (`Thème inconnu : …`). Absent → `[]`. Colonne `themes text[] NOT NULL DEFAULT '{}'`, avec une contrainte `quotes_themes_check` qui reprend la liste de `gloses_themes_check`.
3. **`THEMES` sort de `models/Glose.ts`** vers `src/core/domain/theme/Theme.ts` (`THEMES`, `Theme`, `themeLabel`, `isTheme`), avec `checkThemes` partagé par `createGlose` et `createQuote`. Sans ça, la slice `quote` importerait le modèle des gloses. Les imports existants sont mis à jour, sans réexport depuis `Glose.ts`. Écarté : dupliquer la liste (deux listes à tenir en phase, plus les deux `CHECK`).
4. **Le commentaire « Keep in sync with THEMES »** de `migrations.sql` pointe vers le nouveau fichier et couvre les deux contraintes.
5. **API** : `tags` (`string | null`) et `themes` (`Theme[]`) dans le schéma zod du POST, le `QuoteDto` et `openapi.yaml`. Un body sans ces champs reste valide : les clients actuels (Bruno, e2e) ne cassent pas.
6. **Filtre par thème sur `/quotes`**, avec `ThemeFilter` et `filterByThemes` tels qu'ils sont, comme sur la page d'accueil. Le filtre se fait dans la page, sur la liste déjà chargée. Pas de filtre par tag.
7. **Seeds** : tags et thèmes proposés pour les 14 citations de `seeds.json` et `gloses_seeds.sql`, listés dans l'étape 10 et validés avant d'écrire.
8. **Hors périmètre** : l'outil MCP (il n'expose pas les citations), l'édition d'une citation existante, le filtre par tag.

La skill `add-quote` devra demander les tags et les thèmes : `.claude/skills/` est en écriture refusée dans le sandbox, la modification sera proposée en texte, à appliquer à la main.

## Modern Web Guidance

Skill lancée le 2026-12-30, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt (cache npm temporaire).

| Besoin                      | Requête                          | Guides retenus                                       |
| --------------------------- | -------------------------------- | ---------------------------------------------------- |
| Choix de plusieurs thèmes   | `checkbox group multiple choice` | `forms`, `checkbox`                                  |
| Champ des tags              | `tags text input field`          | `forms`                                              |
| Filtre par thème            | `toggle button filter`           | aucun guide pertinent : `ThemeFilter` reste tel quel |
| Tags et thèmes sur la carte | `list of tags on card`           | `html` (`card` déjà appliqué par #233)               |

Guides lus (`retrieve`) : `forms`, `checkbox`, `html`, `accessibility`.

### Formulaire

- Thèmes en cases à cocher `<input type="checkbox" name="quote-themes" value="…">`, une par thème, groupées dans un `<fieldset>` dont la `<legend>` (« Thèmes ») est le premier enfant (Modern Web Guidance : forms, sections 1 et matrice de choix « 2+ Multi-select → checkbox »). Proposition, à valider. On s'écarte du formulaire des gloses, qui n'offre qu'un `<select>` à choix unique.
- Chaque `<label>` juste après sa case, liée par `for`/`id` (Modern Web Guidance : forms, section 2 ; checkbox). Proposition, à valider.
- Couleur des cases par `accent-color` (`accent-[#C4338E]` en Tailwind, la couleur du bouton), sans `appearance: none` (Modern Web Guidance : checkbox, forms section 6). Proposition, à valider. `accent-color` : Chrome 93, Safari 15.4, dans la cible du projet.
- Zone cliquable d'au moins 44 × 44 px par case et son libellé (Modern Web Guidance : checkbox). Proposition, à valider.
- Tags : `<input type="text" maxlength="200">` sans `required`, avec une aide liée par `aria-describedby` (« Facultatif, séparés par des virgules ») (Modern Web Guidance : forms). Proposition, à valider.
- Après un refus, les cases cochées et les tags gardent leur valeur (`defaultChecked`, `defaultValue` depuis `refused`), comme les autres champs.

### Affichage

- Tags et thèmes de chaque citation dans deux `<ul>` sous le `<figcaption>`, hors du `<figure>` : ce sont des métadonnées, pas l'attribution (Modern Web Guidance : html, « use `<ul>` for list content »). Proposition, à valider. Rien n'est rendu quand la liste est vide.
- Chaque `<ul>` reçoit un nom accessible (`aria-label="Tags"`, `aria-label="Thèmes"`), les deux listes se ressemblant à l'écran. Ce point ne vient pas d'un guide.
- Thèmes avec `ThemePill` en lecture seule ; tags avec `TagPill` et une couleur neutre unique (la table de couleurs de `gloss-grid.tsx` est propre aux gloses).

## Étapes (TDD, un commit par étape)

- [x] 0. **Plan** : ce fichier, validé.
- [x] 1. **Thèmes partagés** : `src/core/domain/theme/Theme.ts`, `check-themes.ts` (`Result<Theme[], string>`, chaque slice en fait son erreur) et `filter-by-themes.ts`, venus de `models/Glose.ts`, `NewGlose.ts` et `glose/`. Tests déplacés avec eux, imports mis à jour, `src/core/domain/theme/**` dans la règle ESLint du `throw`. Aucun comportement ne change : tous les tests restent verts.
- [x] 2. **Migration** : `tags` et `themes` sur `quotes` (`ADD COLUMN IF NOT EXISTS`), `quotes_themes_check` dans un bloc `DO` comme `gloses_themes_check`. `migrations.test.ts` : colonnes présentes après deux passages, thème inconnu refusé, `themes` vaut `{}` par défaut.
- [x] 3. **Domaine** : `Quote` et `NewQuote` gagnent `tags` et `themes` ; `createQuote` les vérifie (décisions 1 et 2). Tests de chaque règle. Les tags sont normalisés par `createQuote` (ajouté le 2026-12-30) : découpés sur les virgules, sans espaces autour ni tags vides, chacun gardé une fois en tenant compte de la casse, recollés avec `", "` ; la limite de 200 caractères porte sur ce résultat. La base ne reçoit donc pas de doublon, et l'affichage n'a pas à les retirer.
- [x] 4. **Adaptateur Postgres** : `INSERT_QUOTE`, `SELECT_ALL_QUOTES` et `pg-quote-repository.ts`. Tests testcontainers : avec et sans tags ni thèmes. Commité avec l'étape 3 : le type `Quote` change pour les deux, et un commit seul ne compilerait pas. `INSERT_QUOTE` sert aussi au seed TypeScript, qui passe déjà les tags et les thèmes (`QuoteSeed` les a en facultatif jusqu'à l'étape 10).
- [x] 5. **Presenter et contrôleur** : `QuoteDto`, schéma zod (`tags` `string | null`, `themes` tableau de chaînes, le domaine jugeant chaque thème). Tests : 201 avec et sans les champs, 400 `invalid-quote` pour un thème inconnu, 400 `invalid-request` pour `themes` qui n'est pas un tableau. Le client (`NewQuoteRequest`, `themes` en `string[]` : le domaine juge chaque thème) et `quotes-form-action.ts` viennent dans ce commit : le `QuoteDto` change pour eux aussi.
- [x] 6. **OpenAPI** : `tags` et `themes` dans `Quote` et le body du POST ; le test de la spec reste vert.
- [x] 7. **Formulaire** : `quotes-form.tsx` (champ `quote-tags`, cases `quote-themes`, valeurs gardées après un refus). Tests. Le client et l'action sont faits à l'étape 5.
- [x] 8. **Liste et page** : tags et thèmes dans `quotes-list.tsx`, `ThemeFilter` et `filterByThemes` dans `src/pages/quotes.tsx`. Tests de composant et de page. Quand le filtre masque toutes les citations, la liste dit « Aucune citation pour ces thèmes » au lieu de « Aucune citation pour le moment » (prop `emptyMessage` de `QuotesList`) : les citations d'avant la migration n'ont pas de thème, ce cas arrive souvent.
- [x] 9. **E2E** : `insertQuotes` accepte tags et thèmes ; `quotes.spec.ts` : ajout avec deux thèmes et des tags, affichage, filtre par thème.
- [x] 10. **Seeds** : tags et thèmes des 14 citations (tableau validé le 2026-12-30), dans `seeds.json` et `gloses_seeds.sql` ; `create_gloses_and_seeds.ts` les insère, `QuoteSeed` les rend obligatoires. Le test des thèmes de `seeds.json` couvre aussi les citations. La source de Perlis devient « Foreword to Structure and Interpretation of Computer Programs » dans les deux seeds. Tests des seeds et passage dans une base jetable.
- [x] 11. **Documentation** : la page Swagger (`/api-documentation`, rendue depuis `openapi.yaml`) montre les refus propres aux thèmes dans les exemples 400 du POST (`themes` qui n'est pas une liste, thème inconnu), en plus des schémas de l'étape 6. La description de `source` est mise entre guillemets : ses virgules la coupaient à « Livre » en YAML. Vérifié dans Swagger UI. `CLAUDE.md` inchangé. Le texte de la skill `add-quote` est proposé à l'utilisatrice, `.claude/skills/` étant refusé en écriture dans le sandbox.
- [x] 12. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test` (1507), `npm run test:db` (108), `npm run test:integration` (58), puis la skill `verify` sur `/quotes` : formulaire, listes Tags et Thèmes, filtre. Le serveur de dev étant en lecture seule, l'ajout passe par l'e2e et l'affichage par des lignes `verify-` insérées puis supprimées.
