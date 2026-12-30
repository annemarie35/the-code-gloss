# Plan — Nuage des tags et des thèmes

> Issue [#258](https://github.com/annemarie35/the-code-gloss/issues/258) · branche `feat/tag-cloud`

## Contexte

Les tags sont du texte libre séparé par des virgules sur `gloses`, `people` et `quotes` ; les thèmes, une liste fermée (`THEMES`) sur `gloses` et `quotes`. La page `/tags` les montre dans un nuage : plus un tag est utilisé, plus il est grand. Nouvelle slice `tag`, sur le modèle de la slice des flux :

```
pages/tags.tsx ─▶ tags-api ─▶ pages/api/tags.ts ─▶ tags-controller ─▶ usecases/tags/count-labels ─▶ ports/labelled-item-reader ◀─ pg-labelled-item-reader
tag-cloud ◀─ TagCloudDto ◀─ tag-cloud-presenter            (domain/tag : count-labels, size-level, labels-to-show)
```

## Décisions (validées le 2026-12-30)

1. **Casse** : les tags qui ne diffèrent que par la casse sont comptés ensemble (4 paires dans les seeds, comme `Open Source` et `Open source`). Le nuage montre l'écriture la plus utilisée, et à égalité la première dans l'ordre des codes (`Open Source` avant `Open source`). La base n'est pas modifiée.
2. **Origine** : chaque tag et chaque thème porte son total et son détail par type (`gloses`, `people`, `quotes`). Le lecteur d'écran lit par exemple « Design : 40 utilisations, 30 gloses, 6 personnes, 4 citations ». Un type à 0 n'est pas lu.
3. **Thèmes inutilisés** : absents du nuage, comme les tags. Les personnes n'ont pas de thème en base : elles ne comptent que pour les tags.
4. **Filtre** : « Tags et thèmes » par défaut, « Tags », « Thèmes ». Il agit dans la page, sur le nuage déjà chargé.
5. **Comptage dans le domaine**, pas en SQL : le port lit chaque élément (`{ kind: 'glose' | 'person' | 'quote', tags: string | null, themes: Theme[] }`), `countLabels` découpe sur les virgules, fait le `trim`, retire les vides, garde chaque tag une fois par élément (sans tenir compte de la casse) et chaque thème une fois par élément. Les règles restent testables avec un fake, et il n'y a que quelques centaines de lignes.
6. **Ordre** : alphabétique sur le libellé affiché (`localeCompare` en `fr`, `sensitivity: 'base'`), thèmes avec `themeLabel`. Avec les deux, tags et thèmes sont mêlés dans le même ordre, comme dans l'exemple de design.
7. **Taille** : cinq paliers sur une échelle logarithmique, `1 + round(4 × ln(n) / ln(max))`, `max` étant le plus grand nombre affiché par le filtre (palier 1 si `max` vaut 1). Avec les seeds : 1 → palier 1, 2 et 3 → 2, 5 et 10 → 3, 18 → 4, 26 et 40 → 5. Fonction pure `sizeLevel` dans `src/core/domain/tag/`, utilisable par le navigateur.
8. **API** : `GET /api/tags` → 200 `{ message, tags: LabelUsageDto[], themes: ThemeUsageDto[] }`, chaque entrée avec `name` (ou `theme`), `total`, `gloses`, `people`, `quotes`. Rate limit sur le compteur des lectures (`ip`, 60 par minute), 429 `too-many-reads`, 405 avec `Allow: GET` pour les autres méthodes, 500 générique pour une exception. Aucune erreur attendue : pas de table `<slice>-error-status.ts`.
9. **Page** `/tags`, lien « Tags » dans le menu après « Quotes ». Bloc gris arrondi avec ombre, titre `h1` centré qui suit le filtre (changé le 2026-12-30, après la vérification) : « Tags & Thèmes (N) », « Tags (N) » ou « Thèmes (N) », N étant le nombre d'éléments affichés, et le titre sans compte quand le nuage est vide. Messages vides : « Aucun tag pour le moment » (rien en base, ou filtre « Tags » sans tag), « Aucun thème pour le moment » (filtre « Thèmes » sans thème). Chargement et erreur comme sur `/quotes`.
10. **Hors périmètre** : le clic sur un tag ou un thème (décision de l'issue), l'outil MCP, la fusion des tags en base, `tagsOf` de `quotes-list.tsx` (gardé tel quel).

## Modern Web Guidance

Skill lancée le 2026-12-30, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt (cache npm temporaire).

| Besoin                        | Requête                          | Guides retenus             |
| ----------------------------- | -------------------------------- | -------------------------- |
| Taille des tags               | `tag cloud word sizes`           | `typography`               |
| Liste des tags et leur nombre | `list of tags with counts`       | `accessibility`            |
| Filtre à trois choix          | `segmented control radio filter` | `forms`                    |
| Filtre                        | `toggle button filter`           | aucun guide de plus        |
| Taille fluide                 | `fluid typography font size`     | `typography` (déjà retenu) |

Guides lus (`retrieve`) : `typography`, `accessibility`, `forms`, `html`, `color`.

### Nuage

- Un `<ul>` dont chaque `<li>` est un tag ou un thème (Modern Web Guidance : accessibility, « Lists »). Le `<ul>` en `flex` reçoit `role="list"` : Safari retire la sémantique de liste d'un `<ul>` en `display: flex` hors d'un `<nav>` (Modern Web Guidance : accessibility, caveat de « Prefer native HTML »). Proposition, à valider.
- Le nombre d'utilisations et son détail dans un texte masqué à l'écran mais lu (`sr-only` de Tailwind v4, qui suit la recette `clip-path: inset(50%)` du guide) (Modern Web Guidance : accessibility, « Visually Hidden Utility »). Le nom visible reste le nom du tag. Proposition, à valider.
- Tailles en `rem` par les classes Tailwind `text-sm`, `text-base`, `text-xl`, `text-2xl`, `text-4xl`, jamais en `px`, et sans `vw` : la taille suit le réglage du navigateur et le zoom (Modern Web Guidance : typography, « DON'T use px for font-size »). Proposition, à valider.
- Pas de hauteur fixe sur les tags et les pills ; `leading-tight` sans unité ; le nuage passe à la ligne (`flex-wrap`), sans `white-space: nowrap` sur la liste, chaque tag pouvant rester sur une ligne (Modern Web Guidance : typography). Proposition, à valider.
- Couleurs par palier, reprises de l'exemple de design et du logo, avec un contraste d'au moins 4,5:1 sur le gris du bloc (`#F3F4F6`) pour les paliers sous 24 px, et 3:1 au-dessus (Modern Web Guidance : color, « Minimum contrast standards ») : paliers 1 et 2 `#6B1E5B` (9,7:1), palier 3 `#BE185D` (5,5:1), palier 4 `#C4338E` (4,5:1), palier 5 `#D53815` (4,3:1, en `text-4xl` donc grand texte). `#EB6393` du logo (2,8:1) est écarté. Proposition, à valider.
- Les thèmes gardent la forme de `ThemePill` (fond blanc, bordure `border-gray-300`, `rounded-full`, texte `text-gray-700`) et `themeLabel`, à la taille de leur palier, et le texte lu dit « thème ». Le contraste du texte reste au-dessus de 4,5:1 sur blanc.

### Filtre

- Trois boutons radio `name="tag-cloud-filter"` dans un `<fieldset>` dont la `<legend>` « Afficher » est le premier enfant, chaque `<label>` juste après son bouton (Modern Web Guidance : forms, matrice « 2–5 Single (Exclusive) → radio », sections 1 et 2). On s'écarte de `ThemeFilter` (boutons `aria-pressed`), fait pour un choix multiple. Proposition, à valider.
- `accent-color` à la couleur du bouton du site (`accent-[#C4338E]`), contour de focus natif gardé (Modern Web Guidance : forms, section 6). Proposition, à valider.
- La règle « ne pas soumettre un formulaire au changement d'un radio » ne s'applique pas : le filtre n'envoie rien, il change seulement ce qui est affiché, sans `<form>`.

## Étapes (TDD, un commit par étape)

- [x] 0. **Plan** : ce fichier, validé le 2026-12-30, propositions de Modern Web Guidance acceptées.
- [x] 1. **Domaine** : `src/core/domain/tag/` — `LabelledItem`, `TagCloud` (`Usage`, `TagUsage`, `ThemeUsage`, `TagCloudFilter`, `CloudLabel`), `countLabels` (décisions 1, 2, 3, 5, 6), `compareLabels` (décision 6), `sizeLevel` (décision 7), `labelsToShow(cloud, filter)` (décision 4). `src/core/domain/tag/**` dans la règle ESLint du `throw`, avec son cas dans `__tests__/eslint.config.test.ts`. Tests de chaque règle.
- [x] 2. **Port et use case** : `src/core/ports/labelled-item-reader.ts`, `src/core/usecases/tags/count-labels.ts`, fake `__tests__/fakes/in-memory-labelled-item-reader.ts`. `src/core/usecases/tags/**` dans la règle ESLint. Tests du use case avec le fake.
- [x] 3. **Adaptateur Postgres** : `SELECT_ALL_LABELLED_ITEMS` (`UNION ALL` des trois tables, `'{}'::text[]` pour les personnes) et `pg-labelled-item-reader.ts`. Tests testcontainers : un élément de chaque type, tags `NULL`, thèmes vides.
- [x] 4. **Presenter et contrôleur** : `tag-cloud-presenter.ts`, `tags-controller.ts`. Tests : 200 avec le nuage, 500 générique quand le use case lève.
- [x] 5. **Container et route** : `tagsController` dans `container.ts`, `src/pages/api/tags.ts` (décision 8). Tests de la route : 200, 429, 405.
- [x] 6. **OpenAPI** : `GET /api/tags`, `TagUsage` et `ThemeUsage` dans `openapi.yaml`, `/api/tags` dans le test de la spec. Le message du 429 est entre guillemets : sa virgule le coupait en YAML.
- [x] 7. **Client** : `src/client/api/tags-api.ts` (`getTagCloud`). Tests : réponse, erreur.
- [x] 8. **Composants** : `tag-cloud.tsx` (liste, paliers, couleurs, texte lu, thèmes en pill, bloc et messages vides) et `tag-cloud-filter.tsx` (radios). Tests de composant.
- [x] 9. **Page et menu** : `src/pages/tags.tsx`, lien dans `navbar.tsx`. Tests de page (chargement, erreur, filtre) et du menu.
- [x] 10. **E2E** : `integration-tests/tags.spec.ts` — gloses, personnes et citations insérées, nuage affiché, casse fusionnée, filtre Tags et Thèmes, message vide.
- [x] 11. **Documentation** : `CLAUDE.md` (page `tags` dans la structure). Le plan passe dans `plans/done/` après les vérifications.
- [x] 12. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test` (1633), `npm run test:db` (111), `npm run test:integration` (68), puis la skill `verify` sur `/tags` avec la base de dev, sans rien y écrire : 203 tags et 12 thèmes, `Distributed systems` fusionné (9 utilisations), cinq tailles de 14 à 36 px, filtre, lien du menu, 405 `Allow: GET` pour `POST` et `DELETE`, aucune erreur dans la console.
