# Plan — Navbar : la barre du site, la page courante, sans débordement

> Issue [#230](https://github.com/annemarie35/the-code-gloss/issues/230) et demande du 2026-12-30 (liens plus grands, couleur du lien sélectionné, puis l'exemple de barre fourni le même jour) · branche `feat/navbar-current-page`

## Contexte

Chaque page s'ouvre sur un grand logo (la fée et « The / Code / Gloss » empilés), puis `Header` (`src/components/header.tsx`) : la `Navbar` (`src/components/navbar.tsx`) et le titre de la page en `<h2>`, sur une ligne. La `Navbar` est un `<div>` de liens en ligne, sans `<nav>`, sans liste et sans marque de la page courante. Mesures du 2026-12-30 sur `next dev`, page `/quotes` :

| Largeur | Liens                                                      | Débordement horizontal |
| ------- | ---------------------------------------------------------- | ---------------------- |
| 1280 px | 16 px, 24 px de haut ; icône RSS de 18 × 18 px             | 0                      |
| 320 px  | les mêmes, sur une seule ligne qui ne passe pas à la ligne | 300 px                 |

L'exemple fourni est une barre blanche arrondie et collante en haut de la page : la marque, les liens en pilules de 44 px de haut, l'icône RSS ronde, un bouton « Add a gloss », et un bouton menu sous 1040 px.

## Décisions (validées le 2026-12-30)

1. **#230 dans la même branche** : la PR ferme #230.
2. **La barre remplace l'en-tête** : la marque (la fée `code-gloss-fairy.svg` et « The Code Gloss », lien vers l'accueil nommé « The Code Gloss, home ») entre dans la barre ; le grand logo et le `<h2>` du titre disparaissent. Chaque page garde le `<h1>` de son bloc. Le `title` que chaque page donne à `PageLayout` devient le titre de l'onglet, `<title>{title} · The Code Gloss</title>`, comme `/api-documentation` le fait déjà.
3. **La barre de l'exemple** : fond blanc, `rounded-[36px]`, l'ombre de l'exemple, collante (`sticky top-3`), largeur au plus 1160 px, centrée. Liens en `#6E0B5B`, `min-h-11` (44 px), `px-3.5`, `rounded-full`, fond `#FFFCE8` au survol ; texte de 17 px (`text-[1.0625rem]`) dans la barre, 20 px dans le menu replié. Icône RSS ronde de 44 × 44 px, nommée « RSS feed ». Contour de focus de l'exemple : 3 px `#6E0B5B`, décalé de 2 px.
4. **Page courante : la pilule de l'exemple, avec une bordure** : fond `#FFE9F3`, texte `#A3216B` (6,1:1), et une bordure de 2 px `#A3216B` (6:1 sur le blanc de la barre). Sans bordure, la pilule ne se détache du blanc qu'à 1,15:1 et le texte ne diffère des autres liens que par la couleur.
5. **Marque en 24 px** (`text-2xl`), la fée cachée sous 360 px de fenêtre, où elle ne laisse plus la place du bouton menu (image décorative, `alt=""`) : « The » en `#EB5988` n'a que 3,3:1 sur le blanc ; à 24 px c'est un grand texte, pour lequel 3:1 suffit. « Code » en `#BF2F81` (5,3:1), « Gloss » en `#D33020` (5:1), les couleurs de l'exemple.
6. **« Add a gloss » mène au formulaire de l'accueil** : lien `/#add-gloss`, le formulaire des gloses reçoit `id="add-gloss"`. Fond `#BF2F81`, texte blanc (5,3:1), `#6E0B5B` au survol, 48 px de haut. Le site étant en lecture seule par défaut, le formulaire y refuse l'ajout comme aujourd'hui. Le bouton a ensuite quitté la barre pour la ligne du titre des gloses (décision 10).
7. **Police** : Georgia, celle du site. Gelasio, dessinée sur les métriques de Georgia, viendrait de Google Fonts, que la CSP (`font-src 'self'`) refuse.
8. **Menu replié sous 1180 px** (mesuré le 2026-12-30 : avec la fée de 102 px et le slogan, la ligne de la barre demande 1092 px, soit 1172 px de fenêtre avec les marges ; le seuil de 1040 px de l'exemple supposait une marque de 22 px) : un bouton « Menu » (`aria-expanded`, `aria-controls`) montre ou cache les liens et l'icône RSS, en colonne sous la marque. Un `<button>` qui bascule `hidden`, pas de `popover` (Safari 16).
9. **Page courante lue par le routeur** : `useRouter` de `next/compat/router`, qui renvoie `null` hors du routeur des pages au lieu de lever une erreur (`node_modules/next/dist/docs/02-pages/04-api-reference/03-functions/use-router.md`). On compare `router.pathname` (le fichier de la route, le même au rendu statique et dans le navigateur) au `href` de chaque lien, `/` compris. Écarté : `useRouter` de `next/router`, qui lève « NextRouter was not mounted » dans les tests de toutes les pages, et `asPath`, qui peut différer entre le serveur et le navigateur.

## Modern Web Guidance

Skill lancée le 2026-12-30, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt (cache npm temporaire).

| Besoin                       | Requête                            | Guides retenus                     |
| ---------------------------- | ---------------------------------- | ---------------------------------- |
| Navbar et page courante      | `site navigation bar current page` | `navbar`                           |
| Liens qui passent à la ligne | `responsive navigation links wrap` | `navbar`, `form-factor-adaptation` |

Guides lus (`retrieve`) : `navbar`, `form-factor-adaptation`. Propositions acceptées le 2026-12-30.

- Un `<header>` qui contient la marque et un seul `<nav aria-label="Main">` (la page est en `lang="en"`) ; le bouton menu est dans le `<nav>` (Modern Web Guidance : navbar, « Core Markup »).
- Les liens dans un `<ul>` de `<li>`. Dans un `<nav>`, Safari garde la sémantique de liste d'un `<ul>` en `flex` : pas de `role="list"`.
- `aria-current="page"` sur le lien de la page courante, `aria-[current=page]:` comme crochet de style ; un repère qui ne repose pas que sur la couleur, d'au moins 3:1 avec le fond (Modern Web Guidance : navbar, « Indicating the Current Page »). D'où la bordure de la décision 4.
- En `forced-colors: active`, la bordure du lien courant reste visible (`forced-colors:border-[Highlight]`) (Modern Web Guidance : navbar, « adapt current-page indicators under forced-colors »). Les autres liens y montrent aussi leur bordure transparente : la couleur `Canvas` qui la cachait a été retirée (décision 11).
- Contour de focus visible sur tous les liens et le bouton menu, d'au moins 3:1 (`#6E0B5B`, 11:1) (Modern Web Guidance : navbar, « visible `:focus-visible` indicators »).
- Cibles d'au moins 44 × 44 px pour les liens, l'icône RSS et le bouton menu, plus que les 24 px demandés à la souris (Modern Web Guidance : form-factor-adaptation, « Size targets for the input method »).
- La barre étant collante, le formulaire visé par « Add a gloss » et tout élément qui reçoit le focus ne doivent pas passer dessous : `scroll-padding-top` sur `html`, au moins la hauteur de la barre (Modern Web Guidance : form-factor-adaptation, WCAG 2.4.11).
- **On s'écarte du guide `navbar`** sur deux points : le menu replié est un `<button>` qui bascule `hidden`, pas un `popover` (le Popover API arrive dans Safari 17, le projet supporte Safari 16, il faudrait `@oddbird/popover-polyfill`) ; et le seuil de repli est fixe (1180 px, mesuré sur la barre), pas mesuré en JavaScript.
- Pas de `text-overflow` ni d'`overflow: hidden` sur les liens, pas d'`overflow-x: hidden` sur `html` ou `body` (#230).

## Décisions prises après l'étape 6 (2026-12-30)

10. **Chaque bouton d'ajout sur la ligne du titre de sa liste** : « Add a gloss » quitte la barre ; « Add a gloss », « Add a quote » et « Add a person » se placent à droite du titre de leur liste, centrés verticalement avec lui, sous lui en dessous de 768 px. `ListHeading` (`src/components/ui/list-heading.tsx`) porte le titre et le bouton pour les trois. Chaque bouton mène au formulaire de sa page : `/#add-gloss`, `/quotes#add-quote`, `/people#add-people`. Sur People et Quotes, le formulaire passe après la liste. Le bouton suit la liste : il n'apparaît pas pendant son chargement, ni quand elle ne peut pas être lue.
11. **Contraste forcé** : la bordure `Canvas` des liens qui ne sont pas la page courante, et le contour transparent du bouton d'ajout, sont retirés à la demande. En `forced-colors`, tous les liens de la barre ont donc une bordure, et les boutons d'ajout perdent leur fond sans contour.
12. **Le slogan sous la marque** : « ✨ Make your code knowledge shine ✨ » en sous-titre du nom, 16 px, italique, `#A3216B` (7:1 sur le blanc) ; caché sous 640 px, où il chasserait le bouton menu de la ligne de la marque. Les ✨ sont `aria-hidden`. Dans le lien de la marque, il n'est pas lu : le nom du lien reste « The Code Gloss, home ».
13. **Le pied de page** : « Made with love @2026 » et un lien « Source code on GitHub » vers le dépôt, dans le même onglet.
14. **La boîte à questions sur chaque page** : Feeds, Timeline, People, Quotes et Tags s'ouvrent sur `GlossQuestion`, comme l'accueil.
15. **Le champ d'adresse des flux** reçoit le label visible « Adresse du flux RSS » ; l'adresse d'exemple reste en `placeholder`.
16. **Une fée plus grande** : 102 × 93 px à partir de 640 px, 62 px de large en dessous, où la grande ne laisse plus la place du bouton menu. La barre fait alors 103 px de haut et finit à 115 px : `scroll-padding-top` passe de 6rem à 8rem (128 px), pour que les formulaires visés par les boutons d'ajout ne passent pas dessous.

## Étapes (TDD, un commit par étape)

- [x] 0. **Plan** : ce fichier, validé le 2026-12-30, propositions de Modern Web Guidance acceptées ; réécrit le même jour avec l'exemple de barre.
- [x] 1. **Navbar sémantique** : `<nav aria-label="Main">`, `<ul>` de `<li>`, `data-testid="navbar"` gardé. Tests de `navbar.test.tsx` : landmark nommé, liste des liens, ordre inchangé.
- [x] 2. **Page courante** : `useRouter` de `next/compat/router`, `aria-current="page"` sur le seul lien de la page, pilule et bordure (décision 4), bordure en `forced-colors`. Tests avec `next/compat/router` simulé : `/quotes` marque Quotes seul, `/` marque Gloses seul, une page hors du menu (`/api-documentation`) ne marque rien, routeur absent (`null`) ne marque rien.
- [x] 3. **La barre** : styles de la décision 3, icône RSS ronde, « Add a gloss » vers `/#add-gloss` et `id="add-gloss"` sur le formulaire des gloses (décision 6), `scroll-padding-top`. Tests : nom et cible de chaque lien, « Add a gloss » mène au formulaire, le formulaire porte l'id.
- [x] 4. **L'en-tête** : `Header` devient le `<header>` collant qui porte la marque (décision 5) et la `Navbar` ; `PageLayout` perd le grand logo et le `<h2>`, et donne son `title` à l'onglet (décision 2). Tests de `header.test.tsx` (landmark `banner`, marque vers l'accueil), de `layout.test.tsx` (titre de l'onglet) et des pages qui cherchaient le `<h2>`.
- [x] 5. **Menu replié** : bouton « Menu » sous 1140 px (décision 8). Tests : le bouton bascule `aria-expanded` et l'affichage des liens, il contrôle la liste par `aria-controls`.
- [x] 6. **E2E** : `integration-tests/navbar.spec.ts` — à 320 px, aucune page principale (`/`, `/about`, `/people`, `/quotes`, `/tags`, `/feeds`, `/frise`, `/rss`) ne défile horizontalement ; à 375 px le bouton menu ouvre les liens, à côté de la marque ; le lien de la page courante porte `aria-current="page"` ; les liens font au moins 44 × 44 px ; « Add a gloss » amène le formulaire à l'écran, sous la barre.
- [x] 7. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test` (1693), `npm run test:integration` (90), puis la skill `verify` (captures à 1280, 1180, 1140, 1139 et 320 px, mode à contraste forcé émulé) ; plan déplacé dans `plans/done/`. Le 2026-12-30 : barre d'une ligne de 103 px de 1280 px à 640 px, de 69 px à 375 et 360 px (64 px à 320), aucun défilement horizontal de 320 à 1280 px, menu ouvert compris ; chaque bouton d'ajout amène son formulaire à l'écran.
