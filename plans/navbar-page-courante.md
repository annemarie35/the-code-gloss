# Plan — Navbar : liens plus grands, page courante, en-tête sans débordement

> Issue [#230](https://github.com/annemarie35/the-code-gloss/issues/230) et demande du 2026-12-30 (liens plus grands, couleur du lien sélectionné) · branche `feat/navbar-current-page`

## Contexte

La `Navbar` (`src/components/navbar.tsx`) est un `<div>` de liens en ligne (`flex flex-row gap-4 p-4`), sans `<nav>`, sans liste et sans marque de la page courante. Mesures du 2026-12-30 sur `next dev`, page `/quotes` :

| Largeur | Liens                                                      | Débordement horizontal |
| ------- | ---------------------------------------------------------- | ---------------------- |
| 1280 px | 16 px, 24 px de haut ; icône RSS de 18 × 18 px             | 0                      |
| 320 px  | les mêmes, sur une seule ligne qui ne passe pas à la ligne | 300 px                 |

`Header` (`src/components/header.tsx`) met la `Navbar` et le titre `<h2>` sur une ligne (`flex flex-row`), sans retour à la ligne : agrandir les liens sans traiter #230 aggraverait le débordement.

## Décisions (validées le 2026-12-30)

1. **#230 dans la même branche** : liens plus grands, page courante et en-tête sans débordement à 320 px. La PR ferme #230.
2. **Page courante en pilule magenta** : texte blanc en gras sur fond `#C4338E` arrondi (`rounded-full`), contraste 5:1. La forme et le gras sont le repère qui ne repose pas que sur la couleur.
3. **Liens plus grands** : `text-xl` (1,25 rem, 20 px), `px-3 py-2`, soit environ 44 px de haut ; icône RSS à 24 px dans une cible de 44 × 44 px. Les autres liens gardent `text-[#780068]`, avec un fond `#FFECF5` au survol (le rose de la frise).
4. **Page courante lue par le routeur** : `useRouter` de `next/compat/router`, qui renvoie `null` hors du routeur des pages au lieu de lever une erreur, comme le décrit `node_modules/next/dist/docs/02-pages/04-api-reference/03-functions/use-router.md`. On compare `router.pathname` (le fichier de la route, le même au rendu statique et dans le navigateur) au `href` de chaque lien, `/` compris. Écarté : `useRouter` de `next/router`, qui lève « NextRouter was not mounted » dans les tests de toutes les pages qui rendent `PageLayout`, et `asPath`, qui peut différer entre le serveur et le navigateur sur une page optimisée statiquement.

## Modern Web Guidance

Skill lancée le 2026-12-30, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt (cache npm temporaire).

| Besoin                       | Requête                            | Guides retenus                     |
| ---------------------------- | ---------------------------------- | ---------------------------------- |
| Navbar et page courante      | `site navigation bar current page` | `navbar`                           |
| Liens qui passent à la ligne | `responsive navigation links wrap` | `navbar`, `form-factor-adaptation` |

Guides lus (`retrieve`) : `navbar`, `form-factor-adaptation`.

- Un seul `<nav aria-label="Main">` (la page est en `lang="en"`), dans un `<header>` qui garde aussi le titre de la page (Modern Web Guidance : navbar, « Core Markup »). Proposition, à valider.
- Les liens dans un `<ul>` de `<li>`, comme dans le guide. Dans un `<nav>`, Safari garde la sémantique de liste d'un `<ul>` en `flex` : pas de `role="list"`. Proposition, à valider.
- `aria-current="page"` sur le lien de la page courante, et `[aria-current="page"]` comme crochet de style (`aria-[current=page]:` en Tailwind) ; le repère ne repose pas que sur la couleur, et sa couleur a un contraste d'au moins 3:1 avec le fond (Modern Web Guidance : navbar, « Indicating the Current Page »). Proposition, à valider.
- En `forced-colors: active`, le fond de la pilule disparaît : le lien courant garde une bordure transparente (`border-2 border-transparent`) que le mode à contraste forcé rend visible, en plus du gras (Modern Web Guidance : navbar, « adapt current-page indicators under forced-colors »). Proposition, à valider.
- Contour de focus natif gardé, visible sur la pilule comme sur les autres liens (Modern Web Guidance : navbar, « visible `:focus-visible` indicators »). Proposition, à valider.
- Cibles d'au moins 24 × 24 px, et 44 × 44 px au toucher (`pointer-coarse:min-h-11 pointer-coarse:min-w-11`), liens en `inline-flex items-center` (Modern Web Guidance : form-factor-adaptation, « Size targets for the input method »). Proposition, à valider.
- **On s'écarte du guide `navbar`** pour le menu repliable : le guide replie les liens dans un `popover` mesuré en JavaScript quand ils ne tiennent pas sur une ligne. Le Popover API arrive dans Safari 17, et le projet supporte Safari 16 : il faudrait charger `@oddbird/popover-polyfill`. Avec huit liens, le passage à la ligne (`flex-wrap`) suffit, comme le propose #230. Proposition, à valider.
- Pas de `text-overflow` ni d'`overflow: hidden` sur les liens et le titre, pas d'`overflow-x: hidden` sur `html` ou `body` (#230 ; Modern Web Guidance : form-factor-adaptation).

## Étapes (TDD, un commit par étape)

- [x] 0. **Plan** : ce fichier, validé le 2026-12-30, propositions de Modern Web Guidance acceptées.
- [ ] 1. **Navbar sémantique** : `<nav aria-label="Main">`, `<ul>` de `<li>`, `data-testid="navbar"` gardé. Tests de `navbar.test.tsx` : landmark nommé, liste de huit liens, ordre inchangé.
- [ ] 2. **Page courante** : `useRouter` de `next/compat/router`, `aria-current="page"` sur le seul lien de la page, pilule magenta (décision 2), bordure transparente pour `forced-colors`. Tests avec `next/compat/router` simulé : `/quotes` marque Quotes seul, `/` marque Gloses seul, une page hors du menu (`/api-documentation`) ne marque rien, routeur absent (`null`) ne marque rien.
- [ ] 3. **Liens plus grands** : `text-xl`, `px-3 py-2`, `inline-flex items-center`, cibles de 44 × 44 px au toucher, icône RSS à 24 px. Test : chaque lien a la classe de taille ; l'icône RSS garde son nom accessible.
- [ ] 4. **En-tête sans débordement** : `Header` devient un `<header>` en `flex flex-wrap`, la liste de la `Navbar` en `flex-wrap`, le titre passe sous les liens quand la place manque. Tests de `header.test.tsx` : landmark `banner`, titre et navbar présents.
- [ ] 5. **E2E** : `integration-tests/navbar.spec.ts` — à 320 px, aucune page principale (`/`, `/about`, `/people`, `/quotes`, `/tags`, `/feeds`, `/frise`, `/rss`) ne défile horizontalement ; le lien de la page courante porte `aria-current="page"` ; les liens font au moins 24 × 24 px, et 44 × 44 px avec `hasTouch`.
- [ ] 6. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test`, `npm run test:integration`, puis la skill `verify` (captures à 1280 et 320 px, mode à contraste forcé émulé) ; plan déplacé dans `plans/done/`.
