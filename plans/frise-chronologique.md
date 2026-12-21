# Plan — Frise chronologique des gloses

> Issue [#224](https://github.com/annemarie35/the-code-gloss/issues/224) · branche `feat/frise`

## Contexte

Les gloses s'affichent en grille, sans ordre dans le temps. Une page `/frise` les range par année d'introduction du concept (`introduction_year`, #218), pour lire comment les concepts se sont succédé.

L'utilisatrice a choisi la piste D des maquettes ([canevas](https://claude.ai/artifact/3E5QduH9imjd2XAuNt724S#artboard-Echelle)) : une bande horizontale à l'échelle du temps, où chaque année prend la même largeur. On voit le vide entre 1936 et 1968, et l'élan des années 2000. Sur les 79 gloses des seeds, 43 ont une année (de 1936 à 2021, 28 années distinctes) et 36 n'en ont pas.

Lecture seule : la page réutilise `GET /api/gloses` et `src/client/api/gloses-api.ts`, comme la page d'accueil. Aucune route, aucun port, aucun adaptateur nouveau.

```
pages/frise.tsx ─▶ client/api/gloses-api.ts (listGloses) ─▶ GET /api/gloses   (existant)
     │
     └─▶ components/gloss-timeline.tsx ─▶ core/domain/glose/timeline.ts (fonctions pures)
                                              toTimeline(gloses)        : datées triées, non datées
                                              layoutTimeline(entrées)   : position et ligne de chaque étiquette
```

Le navigateur n'importe du cœur que des fonctions pures du domaine, comme `filterByThemes` (ARCHITECTURE.md).

## Décisions

Prises avec l'utilisatrice le 18/12/2026 :

- **Forme** : la piste D, horizontale, proportionnelle aux années.
- **Gloses sans année** : une section « Date inconnue » sous la bande, qui liste leurs titres. Elles ne prennent pas la date d'ajout dans l'app (`created_at`), qui n'a pas le même sens.
- **Filtre par thème dès la v1** : `ThemeFilter` et `filterByThemes` de la page d'accueil, au-dessus de la bande. Le filtre s'applique aussi à la section « Date inconnue », et la bande se recalcule sur les gloses gardées.
- **Placement des étiquettes par un calcul pur** : chaque étiquette (année et titre) part de son année et va sur la première ligne libre, pour éviter les chevauchements. `layoutTimeline`, fonction pure du domaine testée seule, estime la largeur d'une étiquette d'après le nombre de caractères de son titre. Sur les seeds : 12 lignes.
- **Page courante dans la navbar (`aria-current`)** : hors de cette branche, dans une issue à part pour tous les liens. Ici, on ajoute seulement le lien de la frise.

Proposées, à valider :

1. **Échelle** : 30 px par an, de la décennie de la plus ancienne glose (1930) à la décennie qui suit la plus récente (2030), graduée par décennie. La bande fait environ 3 000 px et défile dans son propre conteneur.
2. **Ordre de lecture** : une liste ordonnée `<ol>` dans l'ordre des années, puis des titres. Les étiquettes sont placées en position absolue, mais le lecteur d'écran et le clavier les lisent dans cet ordre, sans tenir compte de la ligne où elles sont dessinées.
3. **Téléphone** : la même bande, qui défile horizontalement dans son conteneur ; la page, elle, ne défile pas de côté.
4. **Navbar** : un lien « Timeline » entre « Feeds » et le lien RSS, dans la langue des autres liens. La route reste `/frise`, comme le demande l'issue.

## Modern Web Guidance

Guides consultés avec le CLI `@1.0.4` : `form-factor-adaptation`, `scrollability-affordance-hints`, `scroll-target-on-load`, `navbar` (recherches « keyboard scrollable region », « horizontal scroll container », « timeline ordered list », « responsive layout small screens »). Aucun guide ne traite d'une frise chronologique en tant que telle.

Navigateurs du projet (Safari 16, Chrome 110) : les animations liées au défilement (Chrome 115, Safari 26), les requêtes `scroll-state` (Chrome 144), `scroll-initial-target` (Chrome 133) et `focusgroup` n'y sont pas.

- **Conteneur de la bande défilable au clavier** : `tabindex="0"`, `role="region"` et un nom accessible (`aria-label="Frise des gloses, de 1930 à 2030"`). Une frise a besoin de deux dimensions pour être comprise : elle peut défiler horizontalement dans son conteneur, pendant que la page reste à la largeur de l'écran, sans `overflow-x: hidden` sur `html` ou `body` (Modern Web Guidance : form-factor-adaptation). Proposition, à valider.
- **Pas de contenu coupé jusqu'à 320 px de large** : `min-block-size` plutôt qu'une hauteur fixe sur ce qui contient du texte, et les titres jamais tronqués par `text-overflow: ellipsis` (Modern Web Guidance : form-factor-adaptation). Proposition, à valider.
- **Indication qu'il reste du contenu à faire défiler** : le guide propose un fondu aux bords pour un défilement horizontal, mais il repose sur les animations liées au défilement, absentes de Safari 16 et Chrome 110. Le guide autorise à s'en passer quand la barre de défilement reste visible : pas de fondu (Modern Web Guidance : scrollability-affordance-hints, dont on s'écarte). Décidé le 18/12/2026, après avoir vu à l'étape 4 que macOS masque la barre native : une barre toujours visible.
- **Barre de défilement toujours visible** (`globals.css`, classe `timeline-scroller`) : curseur `#C4338E` sur rail `#FFECF5` (contraste d'environ 4,4:1, au moins 3:1 demandé), noir sur blanc sous `prefers-contrast: more` (Modern Web Guidance : customize-scrollbar-color-and-thickness, adapt-scrollbar-to-contrast-preferences). On s'écarte de l'ordre du guide, qui pose `scrollbar-color` en premier et `::-webkit-scrollbar` en repli : avec `scrollbar-color`, macOS garde une barre flottante qui n'apparaît qu'en défilant, et Chrome ignore alors `::-webkit-scrollbar`. Ici, `::-webkit-scrollbar` fixe la barre dans Chrome et Safari, et `scrollbar-color` ne sert qu'aux navigateurs sans `::-webkit-scrollbar` (Firefox) (Modern Web Guidance : customize-scrollbar-color-and-thickness, dont on s'écarte). Vérifié dans Chromium lancé sans `--hide-scrollbars` (que Playwright met par défaut) : la barre prend ses 12 px sous la frise.
- **Position de départ** : la bande s'ouvre sur sa gauche, la glose la plus ancienne, qui est le début naturel d'une frise. On n'utilise donc pas `scroll-initial-target` pour l'ouvrir sur les années récentes (Modern Web Guidance : scroll-target-on-load, non retenu). Proposition, à valider.
- **Page courante dans la navbar** : `aria-current="page"` sur le lien de la page affichée, avec un repère visuel qui ne repose pas que sur la couleur (Modern Web Guidance : navbar). La navbar n'en a pour aucune page aujourd'hui : décidé, ce sera une issue à part pour tous les liens.
- **Les graduations et les traits** sont décoratifs (`aria-hidden="true"`) : l'année est déjà dans le texte de chaque étiquette.

La CSP (`script-src 'self'`) interdit les scripts d'un CDN : aucun polyfill n'est prévu.

## Étapes (TDD, un commit par étape)

- [x] 1. **Domaine** : `src/core/domain/glose/timeline.ts`, `toTimeline(gloses)` : les gloses datées triées par année puis par titre, et les gloses sans année à part. Tests : tri, égalité d'années, aucune glose, aucune glose datée. Fait : générique sur `{ title, introductionYear }`, comme `filterByThemes` l'est sur `themes`, pour que la page lui passe ses `GloseDto` et que `introductionYear` suive le nommage de `NewGlose.ts`. Les gloses sans année sont triées par titre, et la liste reçue n'est pas modifiée.
- [x] 2. **Placement** : `layoutTimeline(entrées, { pxParAn })` dans le même fichier : position horizontale de chaque étiquette, ligne de chacune sans chevauchement, nombre de lignes, et les décennies de la graduation. Tests : deux étiquettes trop proches vont sur deux lignes, une étiquette loin reprend la première ligne, bornes des décennies. Fait : l'échelle est un paramètre (`{ pxPerYear, charWidth, labelPadding, gap }`), pour que les tests passent la leur ; `TIMELINE_SCALE` garde les valeurs des maquettes (30 px par an, 7,4 px par caractère, 30 px de marge, 10 px d'écart). La largeur de la bande suit les décennies, et s'allonge si la dernière étiquette les dépasse. Sur les seeds de `main` (sans les gloses de la PR #228) : 28 gloses datées de 1968 à 2021, 7 lignes, 2 100 px.
- [x] 3. **Composant** `src/components/gloss-timeline.tsx` : le conteneur défilable (region, `tabindex="0"`, nom accessible), la liste ordonnée des étiquettes placées, la graduation décorative et la section « Date inconnue ». Tests de composant : ordre de lecture, nom de la région, focus au clavier, section des gloses sans année. Fait : la région est nommée par ses bornes (« Frise des gloses, de 1960 à 2010 »), chaque année est un `<time dateTime>` comme sur la carte, la graduation et les traits sont `aria-hidden`, et la section « Date inconnue » est une région nommée par son titre (« Date inconnue · 2 gloses »). Sans glose datée, une phrase remplace la frise vide. Le composant reçoit `Pick<GloseDto, 'id' | 'title' | 'introductionYear'>`. Vérification visuelle à l'étape 4, avec la page.
- [x] 4. **Page** `src/pages/frise.tsx` : `listGloses` dans `useEffect`, messages de chargement et d'erreur comme la page d'accueil. Tests dans `__tests__/src/pages/frise.test.tsx`. Fait : titre « Frise chronologique » ; en cas d'erreur, le message remplace la frise. Vérifié dans Chromium sur `next dev`, avec la base de dev (79 gloses) : la région « Frise des gloses, de 1930 à 2030 » range 43 gloses, la section « Date inconnue » en liste 36, la frise reçoit le focus au Tab et défile avec les flèches, aucune erreur dans la console. Deux constats : macOS masque la barre de défilement tant qu'on ne défile pas, alors que le plan comptait sur elle à la place du fondu (à trancher) ; à 320 px, la page déborde de 161 px à cause de l'en-tête commun (navbar et titre), qui déborde déjà de 95 px sur la page About, et non de la frise.
- [x] 5. **Filtre par thème** : `ThemeFilter` au-dessus de la bande, `filterByThemes` appliqué avant `toTimeline`, donc à la bande et à la section « Date inconnue ». Tests de la page : un thème sélectionné ne garde que ses gloses, dans les deux parties. Fait, avec les bornes de la frise recalculées sur les gloses gardées. La phrase sans glose datée devient « Aucune glose datée à placer sur la frise. » : « Aucune glose n'a encore d'année d'introduction » aurait été fausse avec un filtre actif. Vérifié dans Chromium sur `next dev` : avec DDD, la frise va de 2000 à 2020, garde 4 gloses datées et 2 sans année, et tient sans défiler. Le filtre n'a pas encore `AI` ni `COMPUTER_SCIENCE`, ajoutés par la PR #228. Puis, à la demande de l'utilisatrice, la sélection d'un thème devient `toggleTheme` dans `filter-by-themes.ts`, une fonction pure testée que la page d'accueil et la frise partagent, au lieu d'une ligne copiée dans chacune.
- [x] 6. **Navbar** : le lien « Timeline » vers `/frise`. Test du composant. Fait, entre « Feeds » et le lien RSS, avec un test de sa place. Vérifié dans Chromium : le lien mène de l'accueil à la frise. Le marquage de la page courante reste pour l'issue #230.
- [x] 7. **E2E** `integration-tests/frise.spec.ts` : des gloses insérées avec et sans année s'affichent dans l'ordre des années, la région défile au clavier, les gloses sans année sont listées à part, le filtre par thème garde les bonnes gloses. Fait, avec un cinquième test : le lien « Timeline » de la navbar mène à la frise. Le défilement au clavier passe par Tab jusqu'à la région, puis les flèches ; les gloses vont de 1968 à 2021 pour que la bande dépasse la fenêtre. La suite e2e entière passe (37 tests).
- [x] 8. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test`, `npm run test:integration`, puis la skill `verify` : la page sur `next dev`, en largeur de bureau et à 320 px. Fait : `type-check`, `lint`, `test:db` (92) et `test:integration` (37) passent. `npm run test` : 1100 tests passent, un échoue hors de la frise, `claude-failure.test.ts`, déjà rouge sur `main` depuis la mise à jour du SDK Anthropic (`311aff2`, 1.16 → 1.22) : pour une erreur sans corps, le message du SDK contient maintenant `(request_id: …)`, et `failureReasonOf` l'ajoute une seconde fois. À corriger sur une branche à part. Dans Chromium sur `next dev`, avec la base de dev : en largeur de bureau, 43 gloses de 1930 à 2030 et la barre de défilement de 12 px ; à 320 px, la frise reste dans sa région (bord droit à 272 px), le filtre et les gloses sans année passent à la ligne, seul le titre de l'en-tête dépasse (#230). Aucune erreur dans la console. Reste visible : au début de la bande, un grand vide au-dessus des premières décennies, la hauteur suivant les 12 lignes des années 2000, plus marqué sur téléphone. Après le rebase sur `main` (PR #228 mergée, `claude-failure` corrigé par `5d9700b`) : `type-check`, `lint` et `npm run test` (1101) passent, ainsi que les e2e de la frise et des gloses.

## Revue de code de la PR #231

Corrections demandées par l'utilisatrice après `/code-review`, une par commit :

- [x] 1. **Traits sous les étiquettes** : le trait d'une étiquette haute passait sur le texte des étiquettes des lignes du dessous. Les traits sont dans leur propre calque, avant la liste, sous les étiquettes opaques.
- [x] 2. **Largeur des majuscules** : 7,4 px par caractère laissait se chevaucher un titre en majuscules et son voisin. Les majuscules comptent 9,8 px et les autres caractères 6,9 px, par point de code. Mesuré sur les 43 étiquettes de la base de dev : l'estimation n'est jamais trop courte (au moins 8,8 px de marge), aucune étiquette n'en chevauche une autre.
- [x] 3. **Nom de la frise** : il donnait les bornes de la graduation (« de 2000 à 2010 » pour une seule glose de 2003). Il donne l'année de la plus ancienne et de la plus récente glose, ou « Frise des gloses de 2003 » quand elles partagent la même.
- [x] 4. **Arrêt du clavier** : la frise prend `tabindex="0"` seulement quand elle dépasse sa largeur, mesurée de nouveau quand sa taille change (`ResizeObserver`).
- [x] 5. **Départ du trait** : il part 12 px dans la marge de l'étiquette, sous son bas plat, et non sous son coin arrondi ; la graduation et l'axe sont décalés d'autant.
- [x] 6. **Échelle à côté de sa police** : `TIMELINE_SCALE` quitte le domaine et devient `LABEL_SCALE` dans `gloss-timeline.tsx`, à côté de `LABEL_TEXT` (`text-[13px]`). `layoutTimeline` et `TimelineScale` restent dans le domaine.

Après les six : `lint`, `npm run test` (1107) et `npm run test:integration` (38) passent.

- [x] **Vide au-dessus des premières décennies** : la bande a une seule hauteur, réglée sur la décennie la plus chargée. Placer des étiquettes sous l'axe ne réduirait pas cette hauteur, seulement le vide de part et d'autre. Mesuré sur les 79 gloses des seeds : 40, 50 ou 60 px par an donnent 10, 9 ou 8 lignes au lieu de 12, pour 4 000, 5 000 ou 6 000 px de large. Décidé avec l'utilisatrice : 40 px par an et des lignes de 32 px au lieu de 38, soit 10 lignes et une bande de 416 px de haut au lieu de 552 (environ 25 % de moins), pour 4 000 px de large. Vérifié dans Chromium : aucune étiquette ne se chevauche. Le vide recule sans disparaître.

## Fichiers touchés

- Domaine : `src/core/domain/glose/timeline.ts`
- Navigateur : `src/components/gloss-timeline.tsx`, `src/pages/frise.tsx`, `src/components/navbar.tsx`
- Tests : miroirs sous `__tests__/`, `integration-tests/frise.spec.ts`
