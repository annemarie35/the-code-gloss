# Plan — Une icône vers la documentation de l'API dans la barre

> Issue [#267](https://github.com/annemarie35/the-code-gloss/issues/267) · branche `feat/navbar-api-documentation-icon`

## Contexte

La page `/api-documentation` (Swagger UI) ne s'atteint que par le lien « Documentation de l'API » de la page About. La barre (`src/components/navbar.tsx`) a déjà une icône ronde vers `/rss` : un `Link` nommé « RSS feed », `aria-current` sur sa page, les classes `RSS_CLASSES` (`size-11`, 44 px), et un SVG en ligne `RssIcon` (`aria-hidden`, `currentColor`, trait de 2,4, 20 px), dans un `div` `flex gap-1.5` qui passe sous les liens dans le menu replié (moins de 1180 px).

## Décisions (validées le 2026-12-31)

1. **Des accolades `{ }`**, pas le logo Swagger, qui est une marque de SmartBear : `ApiDocumentationIcon`, SVG en ligne au trait et à la taille de `RssIcon` (20 px, `strokeWidth` 2,4, `currentColor`, `aria-hidden`). Aucune image chargée : la CSP de `next.config.ts` ne change pas.
2. **Le lien après l'icône RSS** : `Link` vers `/api-documentation`, mêmes classes (renommées `ICON_LINK_CLASSES`), `aria-label="Documentation de l'API"` comme le lien de la page About, `aria-current="page"` sur cette page seulement.
3. **Une infobulle en CSS sur les deux icônes**, « RSS feed » et « Documentation de l'API » : un `<span aria-hidden="true">` dans le lien, `hidden` par défaut, `block` au survol et au focus clavier du lien (`group-hover:block`, `group-focus-visible:block`). Comme son texte répète le nom du lien, il n'ajoute ni `aria-describedby` ni `title` (sinon le nom serait lu deux fois).
4. **WCAG 1.4.13** : l'infobulle est dans le lien, donc on peut la survoler sans qu'elle disparaisse ; elle reste tant que dure le survol ou le focus ; **Échap la ferme** sans déplacer le pointeur ni le focus (un écouteur `keydown` sur `document`, posé tant que le lien est survolé ou a le focus, retiré ensuite). Elle revient au survol ou au focus suivant.
5. **Pas de défilement horizontal** : `display: none` hors survol (pas `visibility: hidden`, qui compte dans la largeur défilable), `whitespace-nowrap`, alignée sur le bord gauche de l'icône dans le menu replié et sur son bord droit dans la barre (`left-0 min-[1240px]:left-auto min-[1240px]:right-0`), puisque les icônes sont au bout de la barre. Fond `#6E0B5B`, texte blanc (11:1).
6. **Le lien de la page About reste** : il garde son e2e, l'icône a le sien.
7. **Nom accessible en français** comme le demande l'issue et comme le lien About, dans une page en `lang="en"` dont la barre est en anglais (« RSS feed », « Menu ») : laissé tel quel, à revoir avec la langue du site.

## Décision prise à l'étape 3 (2026-12-31)

8. **Menu replié sous 1240 px**, et non plus 1180 px : l'e2e « at 1180 px » a montré que la seconde icône (44 px et 6 px d'écart) fait passer la barre sur deux lignes, de 103 à 147 px de haut, entre 1180 et 1220 px. Mesuré le 2026-12-31 : marque 411 px, liens 580 px, icônes 94 px, écarts et marges internes 56 px, soit 1141 px de barre pour une fenêtre d'au moins 1221 px. À 1240 px, il reste 19 px de marge. Les classes `min-[1180px]:` de `navbar.tsx` deviennent `min-[1240px]:` ; un e2e vérifie qu'à 1239 px le bouton menu replie les liens.

## Modern Web Guidance

Skill lancée le 2026-12-31, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt.

| Besoin                        | Requête                          | Guides retenus |
| ----------------------------- | -------------------------------- | -------------- |
| Lien réduit à une icône       | `icon only link accessible name` | `icons`        |
| Infobulle sur l'icône         | `tooltip on icon link`           | `tooltip`      |
| Accessibilité d'un SVG inline | `inline svg icon accessibility`  | `icons`        |

Guides lus (`retrieve`) : `icons`, `tooltip`. Propositions acceptées le 2026-12-31.

- SVG en ligne `aria-hidden="true"`, le nom porté par le lien (`aria-label`) (Modern Web Guidance : icons, « Working with SVG directly »).
- Contraste d'au moins 3:1 de l'icône sur son fond : `#6E0B5B` sur blanc 11:1, `#D33020` sur `#FFFCE8` au survol 4,8:1, `#A3216B` sur `#FFE9F3` sur la page courante 6,1:1 (Modern Web Guidance : icons, « Choosing an Icon Technique »).
- L'infobulle répète le nom du lien : rien à ajouter en ARIA (Modern Web Guidance : tooltip, « Accessibility », cas « Hint that repeats the trigger's accessible name »).
- Échap, survol et persistance de WCAG 1.4.13 (Modern Web Guidance : tooltip, « Accessibility Constraints »).
- **On s'écarte du guide `tooltip`** pour le mécanisme : ni `popover="hint"` ni `interestfor` ni anchor positioning. Le Popover API arrive dans Safari 17, `popover="hint"` et `interestfor` dans aucun Safari, et le projet supporte Safari 16 : il faudrait trois polyfills (`interestfor`, `@oddbird/popover-polyfill`, `@oddbird/css-anchor-positioning`) pour deux libellés courts. Le guide `icons` propose aussi un moteur d'icônes en CSS (`@property`, requêtes de style) : écarté pour la même raison (Safari 18) et parce que deux icônes en SVG en ligne suffisent.

## Étapes (TDD, un commit par étape)

- [x] 0. **Plan** : ce fichier, validé le 2026-12-31.
- [x] 1. **Le lien** : `ApiDocumentationIcon` et le `Link` vers `/api-documentation` après le lien RSS (décisions 1 et 2). Tests de `navbar.test.tsx` : nom accessible et cible du lien, ordre (Feeds, Timeline, RSS feed, Documentation de l'API), `aria-current` sur `/api-documentation` et nulle part ailleurs ; le cas « page hors du menu » passe sur une autre page que `/api-documentation`.
- [x] 2. **L'infobulle** : sur les deux icônes (décisions 3 à 5). Tests : texte `aria-hidden`, caché par défaut et montré au survol et au focus clavier par ses classes, Échap le cache, il revient après la sortie du pointeur ou du focus, le nom des liens ne change pas et ils n'ont pas de description.
- [x] 3. **E2E** : dans `integration-tests/api-documentation.spec.ts`, cliquer sur l'icône depuis l'accueil ouvre la documentation ; dans `integration-tests/navbar.spec.ts`, l'infobulle apparaît au survol et au focus, Échap la cache, et à 320 px, menu ouvert et infobulle montrée, la page ne défile pas de côté ; seuil du menu replié à 1240 px (décision 8).
- [x] 4. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test` (1706), `npm run test:integration` (97), puis la skill `verify` sur `next dev` ; plan déplacé dans `plans/done/`. Le 2026-12-31 : à 1280 px, barre d'une ligne de 103 px, infobulle « Documentation de l'API » sous l'icône, son bord droit à 1208 px ; au Tab depuis Timeline, l'icône RSS a le focus et son infobulle, qu'Échap cache en laissant le focus ; barre d'une ligne à 1240 px, bouton menu à 1239 px ; à 320 px, menu ouvert, l'infobulle tient entre 86 et 254 px, aucun défilement horizontal ; sur `/api-documentation`, l'icône porte `aria-current="page"` ; aucune erreur dans la console.
