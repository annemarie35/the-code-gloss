# Plan — Page Food : des liens vers des articles, des vidéos et d'autres médias

> Issue [#265](https://github.com/annemarie35/the-code-gloss/issues/265) · branche `feat/food-page`

## Contexte

Food recense des contenus précis (un article, une vidéo, un podcast), là où #263 (Ressources) recensera des sources. Aucune table n'a encore de date de modification, aucune liste n'a encore de `PUT`. La CSP n'autorise que `img-src 'self' data:` : une miniature hébergée ailleurs ne s'afficherait pas.

La slice suit celle des citations (`src/core/domain/quote/`, `quotes-controller.ts`, `src/pages/api/quotes.ts`), et zod dès sa naissance, comme `people-controller.ts`.

## Décisions (validées le 2026-12-30)

1. **La miniature est copiée par le serveur** depuis une adresse d'image donnée dans le formulaire. Il la télécharge une seule fois, à l'ajout ou à la modification, la garde en base et la sert depuis `GET /api/food/[id]/thumbnail`. La CSP ne change pas.
2. **La miniature est facultative** : sans elle, la carte montre un bloc de remplacement de la même taille.
3. **Les champs** : titre et lien (obligatoires), description, auteur, type de média, tags, thèmes. `created_at` et `updated_at` sont fixés par le serveur, jamais par le corps de la requête.
4. **Le périmètre** : lister, ajouter, modifier, supprimer. Hors périmètre : l'ajout depuis `/feeds` en un clic, et un outil MCP.
5. **zod dans le contrôleur** : `parseId` pour l'id de `PUT`, `DELETE` et de la miniature, `parseBody(schema, req.body)` pour `POST` et `PUT`, schéma `satisfies z.ZodType<NewFoodInput>`. Une mauvaise forme répond 400 `invalid-request` (« Champ invalide : x »). Le domaine garde les règles et n'importe jamais zod.

## Décisions validées le 2026-12-30, avec le plan

6. **Le nom** : la route `/food`, le lien « Food » dans le menu, après « Quotes ». Le slice s'appelle `food`, l'entité `FoodItem`.
7. **Le type de média** : une liste fermée `ARTICLE`, `VIDEO`, `PODCAST`, `OTHER` (libellés « Article », « Vidéo », « Podcast », « Autre »), obligatoire, `ARTICLE` coché par défaut. Il est écrit en toutes lettres sur la carte et sert de filtre.
8. **Le téléchargement de la miniature** passe par un nouveau port `ThumbnailFetcher` et son adaptateur `httpThumbnailFetcher`, construit sur la garde de `http-feed-reader.ts` : `http` et `https` seulement, adresses publiques seulement (`guardedLookup`, `isPublicAddress`), `agent: false`, 3 redirections au plus, chacune revérifiée, délai de 5 s, **1 Mio au plus**. Le type est lu dans les premiers octets (PNG, JPEG, WebP, GIF), jamais dans l'en-tête `Content-Type` distant ; un SVG ou tout autre contenu est refusé. `FEED_READER_ALLOWED_ADDRESSES` vaut aussi pour lui, dans le `webServer` des e2e seulement, et le container le signale comme pour les flux.
9. **Une miniature qui ne se télécharge pas refuse l'enregistrement** : le formulaire garde la saisie et affiche l'erreur. `invalid-thumbnail` (400 : pas une image acceptée, trop lourde, adresse invalide) et `thumbnail-unavailable` (502 : site injoignable, délai dépassé, statut HTTP en erreur, raison gardée dans les logs).
10. **Le stockage** : une table `food_thumbnails (food_id PRIMARY KEY REFERENCES food ON DELETE CASCADE, content_type, bytes BYTEA)`, à part de `food`, pour que la liste ne lise pas les octets. Le DTO porte `thumbnailUrl: '/api/food/12/thumbnail?v=<updatedAt>'` ou `null`.
11. **La route de la miniature** répond avec le type détecté, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'`, `Cache-Control: public, max-age=31536000, immutable` (le paramètre `v` change à chaque modification), 404 `food-not-found` sans miniature. Rate limit sur un compteur à part `${ip}:food-thumbnail` (300 par minute) : une page de 50 cartes ne doit pas épuiser le compteur GET de 60.
12. **La modification** : `PUT /api/food?id=12` reçoit tout le lien. L'adresse de miniature vide garde la miniature actuelle ; une case « Retirer la miniature » l'enlève ; une nouvelle adresse la remplace. `updated_at` prend l'heure du `Clock`.
13. **Les dates affichées** : « Ajouté le 30 décembre 2026 » (`formatDate`), et « Modifié le … » seulement si la modification diffère de la création, chacune dans un `<time dateTime>`.
14. **Les tags de Food n'entrent pas encore dans le nuage de `/tags`** : un ticket à part, pour ne pas toucher `LabelledItem` ici.
15. **Les limites** : ajout et modification 10 par minute (`${ip}:food-write`, 429 `too-many-food-items`), suppression 30 par minute (`${ip}:food-delete`), comme les citations. `READ_ONLY` refuse `POST`, `PUT` et `DELETE`.

## Modern Web Guidance

Skill lancée le 2026-12-30, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt (cache npm temporaire).

| Besoin                          | Requête                                  | Guides retenus                                               |
| ------------------------------- | ---------------------------------------- | ------------------------------------------------------------ |
| Grille de cartes avec miniature | `card grid with thumbnail images`        | `card`                                                       |
| Réserver la place d'une image   | `image placeholder prevent layout shift` | `optimize-image-priority`                                    |
| Images hors écran               | `lazy load offscreen images`             | `optimize-image-priority`                                    |
| Erreurs de formulaire           | `accessible form validation errors`      | `forms`, `accessible-error-announcement`, `accessibility`    |
| Formulaire de modification      | `edit form in modal dialog`              | `dialog`                                                     |
| Dates                           | `format dates for locale`                | aucun : les résultats ne parlent que de Temporal et d'`Intl` |
| Filtre par type                 | `filter list with radio buttons`         | `forms`                                                      |
| Texte alternatif                | `image alternative text`                 | `accessibility`, `card`                                      |

Guides lus (`retrieve`) : `card`, `forms`, `accessible-error-announcement`, `dialog`, `optimize-image-priority`, `accessibility`. Propositions acceptées le 2026-12-30, hook `useUserInvalid` compris, sans confirmation à la fermeture du dialogue.

**La carte**

- Chaque carte est un `<article>` dans un `<li>` de la grille `<ul>`. Ses régions, dans l'ordre du source : la miniature, l'en-tête, la description, le pied (Modern Web Guidance : card, « Implementation »).
- La miniature est le premier enfant, un `<img>` seul, sans enveloppe ; `aspect-ratio: 16 / 9` et `object-fit: cover` sur l'image elle-même (Modern Web Guidance : card, « fixed-ratio area »).
- Le titre est un `<h2>` qui contient le lien vers le contenu : c'est la destination principale de la carte. Pas de lien étiré sur toute la carte, qui a des boutons à part (Modern Web Guidance : card, « Content cards »).
- L'en-tête est un `<header>`, puisqu'il porte plus que le titre : le type de média et l'auteur (Modern Web Guidance : card, « Header »).
- Le pied est un `<footer>` avec « Modifier » et « Supprimer » en `<button>`, nommés « Modifier <titre> » et « Supprimer <titre> » : le texte visible est au début du nom (Modern Web Guidance : accessibility, « Disambiguate controls », 2.5.3 Label in Name).
- La miniature répète le titre : elle est décorative, `alt=""`. Le bloc de remplacement est un `<div aria-hidden="true">` de la même taille (Modern Web Guidance : accessibility, « Images » ; card).
- **On s'écarte du guide `card`** sur deux points : la carte s'adapte avec les classes Tailwind de la grille (`md:`, `lg:`), comme les citations, pas avec `@container` ; pas de `subgrid` entre les cartes d'une ligne. Les deux sont Baseline Widely available, mais les autres grilles du site ne s'en servent pas.

**La miniature**

- `width` et `height` sur chaque `<img>`, pour réserver la place avant le chargement.
- `loading="lazy"` sur les cartes à partir de la quatrième ; rien sur les trois premières. Pas de `fetchpriority="high"` : la boîte à questions et le titre de la liste passent avant les miniatures, aucune n'est le LCP probable (Modern Web Guidance : optimize-image-priority, « Optimize lazy loading », « Prefer default priorities »).
- `next/image` en `unoptimized` : il rend un `<img>` servi tel quel, sans `/_next/image` ni `sharp`, et sans l'avertissement `@next/next/no-img-element` qu'un `<img>` écrit à la main lèverait. `loading="eager"` sur les trois premières cartes, puisque `next/image` charge en différé par défaut.

**Le formulaire**

- Un `<form>` nommé par son titre (`aria-labelledby`), puisque la page aura la boîte à questions, le formulaire d'ajout et celui de modification (Modern Web Guidance : forms, « Semantic Structure »).
- Chaque `<label for>` placé avant son champ et au-dessus ; « * » `aria-hidden` dans le label des champs obligatoires, `required` sur le champ, et la phrase « Les champs marqués * sont obligatoires » en tête, comme le formulaire des citations (Modern Web Guidance : forms, « Accessible Labeling »).
- Le lien et l'adresse de la miniature en `type="url"`, avec `autoCorrect="off"`, `autoCapitalize="none"` et `spellCheck={false}`. Un texte d'aide lié par `aria-describedby` dit le format attendu (« https://… »), le poids maximal et les formats acceptés pour la miniature (Modern Web Guidance : forms, « Autofill and Input Hints » ; accessibility, « Labels and hints »).
- Le type de média en 4 boutons radio dans un `<fieldset>` avec `<legend>` (2 à 5 choix exclusifs), les thèmes en cases à cocher dans un autre `<fieldset>` (Modern Web Guidance : forms, « Selection Control Decision Matrix »).
- Les contraintes natives (`required`, `maxLength`) ; le bouton d'envoi n'est jamais désactivé d'avance, il passe en `aria-disabled` pendant l'envoi, comme les autres formulaires (Modern Web Guidance : forms, « Constraints and Validation »).
- `aria-invalid` synchronisé avec `:user-invalid` : `false` au départ, `true` quand le champ est en erreur après une saisie ou un envoi raté, le message d'erreur du champ ajouté à `aria-describedby` seulement à ce moment-là, une seule région `aria-live="polite"` pour la page. Un petit hook `useUserInvalid` dans `src/components/ui/`, testé (Modern Web Guidance : accessible-error-announcement). **Écart pris à l'écriture** : le hook suit le repli JavaScript du guide dans tous les navigateurs (un champ est en erreur une fois modifié puis quitté, ou après un envoi raté, d'après `validity`), et le style d'erreur suit `aria-invalid` (`aria-[invalid=true]:`, `peer-aria-[invalid=true]:block`) au lieu de `:user-invalid`. L'état visible et l'état lu restent ainsi les mêmes, y compris dans Safari 16.0 à 16.4, qui n'a pas `:user-invalid`. **Alternative plus simple** : la validation native seule, comme les autres formulaires du site.
- L'erreur du serveur dans un `role="alert"`, le succès dans un `role="status"` (Modern Web Guidance : forms, « JavaScript and AJAX » ; accessibility, « Live Regions »).

**La modification dans un `<dialog>` modal**

- « Modifier » ouvre un `<dialog>` par `showModal()`, nommé par son `<h1>` (`aria-labelledby`), comme `DeletionDialog` ; le premier champ reçoit le focus. Pas de `role="dialog"`, `aria-modal`, piège à focus ni gestion d'Échap : le navigateur les fournit et rend le focus au bouton « Modifier » à la fermeture (Modern Web Guidance : dialog, Rule 1, « Accessible name and initial focus »).
- `overscroll-behavior: contain` sur `dialog:modal` et sur `::backdrop` (avec `overflow: hidden`), pour que la page ne défile pas derrière ; c'est un plus que Safari ignore (Modern Web Guidance : dialog, « prevent-page-scroll-under-modal-dialog »).
- Un bouton « Annuler » et la touche Échap ferment sans enregistrer, sauf pendant l'envoi (le `cancel` est empêché, comme dans `DeletionDialog`).
- **On s'écarte du guide `dialog`** sur trois points : pas de `command="show-modal"` ni de `commandfor` (Safari 26.2), mais `showModal()` depuis le script ; pas de `closedby` (absent de Safari), Échap suffit ; et pas de confirmation avant de fermer un formulaire modifié, que le guide recommande avec `closedby="none"`. Cette confirmation peut s'ajouter si tu la veux.

**Le filtre**

- Le filtre par type de média en boutons radio, « Tous » compris, dans un `<fieldset>` « Type de média », comme `TagCloudFilter`, et le filtre par thème existant (`ThemeFilter`). La liste se filtre dans la page, sans envoyer de formulaire (Modern Web Guidance : forms, « Selection Control Decision Matrix »).
- Le nombre de liens affichés dans le titre de la liste (« Food (12) ») et dans une région `role="status"` après chaque changement de filtre (Modern Web Guidance : accessibility, « When to announce live regions » ; RGAA 7.5).
- **On s'écarte du guide `forms`** : pas d'élément `<search>` autour des filtres. Il arrive dans Safari 17, et Safari 16 n'en ferait pas un repère.

## RGAA 4.1 : critères visés

| Critère                      | Sur cette page                                                                                                         |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1.2 Images décoratives       | miniature `alt=""`, bloc de remplacement `aria-hidden`                                                                 |
| 3.2 et 3.3 Contrastes        | textes à 4,5:1 au moins, bordures des champs et focus à 3:1 au moins, mesurés à l'étape de la page                     |
| 3.1 Pas que la couleur       | le type de média écrit en toutes lettres ; le lien courant du menu garde sa bordure                                    |
| 6.1 Liens explicites         | le lien du titre porte le titre du contenu ; « Modifier » et « Supprimer » nommés avec le titre                        |
| 7.1 et 7.3 Scripts           | `<dialog>` natif, boutons natifs, tout se fait au clavier                                                              |
| 7.5 Messages de statut       | succès en `role="status"`, erreurs en `role="alert"`, nombre de liens filtrés en `role="status"`                       |
| 8.6 Titre de la page         | « Food · The Code Gloss »                                                                                              |
| 9.1 Titres                   | le `<h1>` de `ListHeading`, un `<h2>` par carte, le `<h1>` du dialogue                                                 |
| 9.3 Listes                   | les cartes dans un `<ul>` ; `role="list"` sur ce `<ul>` en grille, que Safari ne lit plus comme une liste hors `<nav>` |
| 10.7 Focus visible           | le contour de focus du site sur chaque lien, bouton et champ                                                           |
| 11.1, 11.2 Étiquettes        | un `<label for>` visible par champ, jamais le `placeholder` seul                                                       |
| 11.5, 11.6 Regroupements     | `<fieldset>` et `<legend>` pour le type de média, les thèmes et le filtre                                              |
| 11.10, 11.11 Contrôle saisie | champs obligatoires signalés, format indiqué, message d'erreur qui dit comment corriger                                |
| 12.8 Ordre de tabulation     | l'ordre du source, sans `tabindex` positif                                                                             |
| 13.2 Nouvelle fenêtre        | les liens s'ouvrent dans le même onglet, comme le pied de page                                                         |

Remarque, hors de ce ticket : la page est en `lang="en"` et ses formulaires sont en français (RGAA 8.7). C'est le cas de tout le site.

## Étapes (TDD, un commit par étape)

- [x] **1. Domaine** : `src/core/domain/food/` : `MediaType.ts` (`MEDIA_TYPES`, `isMediaType`, `mediaTypeLabel`), `FoodItem.ts`, `NewFoodItem.ts` avec `createFoodItem(input, now): Result<NewFoodItem, InvalidFoodItem>` (titre 1 à 300 caractères, lien `http` ou `https` de 2 000 caractères au plus, description 2 000, auteur 200, tags, thèmes, type de média, pas de NUL), `food-errors.ts` (`invalid-food-item`, `food-not-found`, `invalid-thumbnail`, `thumbnail-unavailable`). Extension de la règle ESLint qui interdit `throw` à `src/core/{domain,usecases}/food/`, avec son cas dans `__tests__/eslint.config.test.ts`. `web-address.ts` partage la vérification du lien et de l'adresse de miniature, `thumbnail.ts` porte les types acceptés et le poids maximal, et `normalizeTags` sort de `NewQuote.ts` vers `src/core/domain/tag/normalize-tags.ts` pour servir aux deux
- [x] **2. Ports** : `food-repository.ts` (`findAll`, `findById`, `save`, `update`, `delete`, `findThumbnail`) et `thumbnail-fetcher.ts` (`fetch(url): Promise<Result<Thumbnail, InvalidThumbnail | ThumbnailUnavailable>>`)
- [x] **3. Use cases** avec `inMemoryFoodRepository` et `fakeThumbnailFetcher` dans `__tests__/fakes/` : `list-food`, `add-food` (télécharge la miniature si une adresse est donnée, sinon aucune), `update-food` (garde, remplace ou retire la miniature ; `updated_at` du `Clock`), `delete-food`, `read-food-thumbnail`
- [x] **4. Détection d'image** : `src/infrastructure/thumbnail/image-signature.ts` lit le type dans les premiers octets (PNG, JPEG, WebP, GIF), refuse le reste, SVG compris
- [x] **5. Téléchargeur** : `http-thumbnail-fetcher.ts`, la garde SSRF partagée avec `http-feed-reader.ts` (extraite dans `src/infrastructure/http/guarded-download.ts`, qui dit si le contenu est trop gros, d'un type refusé ou inaccessible) (adresses publiques, redirections revérifiées, délai, 1 Mio), testé contre un serveur `node:http` local avec l'adresse autorisée, et refusé sans elle
- [x] **6. Schéma** : tables `food` et `food_thumbnails` dans `migrations.sql` (`media_type` et `themes` en `CHECK`, `created_at` et `updated_at` `NOT NULL DEFAULT now()`), cas dans `migrations.test.ts`, et le test des thèmes de `Theme.test.ts` étendu à `food_themes_check`
- [x] **7. Adaptateur Postgres** : `pg-food-repository.ts`, testé avec testcontainers (`npm run test:db`), la liste sans les octets, la miniature remplacée ou retirée dans la même requête que le lien (des CTE : `PgPoolQuery` n'ouvre pas de transaction)
- [x] **8. Contrôleur** : `food-controller.ts`, `food-error-status.ts` (`satisfies Record<FoodError['kind'], number>`), `food-presenter.ts` (DTO avec `thumbnailUrl`), schéma zod, tests de chaque mauvaise forme (champ du mauvais type, corps absent, id non numérique, `createdAt` ignoré)
- [x] **9. Container et routes** : `container.ts`, `src/pages/api/food.ts` (`GET`, `POST`, `PUT`, `DELETE`, 405 et `Allow` sinon), `src/pages/api/food/[id]/thumbnail.ts` (en-têtes de la décision 11), tests dans `__tests__/src/api/`, et les routes dans `documentation/api/openapi.yaml` et la collection Postman
- [x] **10. Client** : `src/client/api/food-api.ts` (`listFood`, `addFood`, `updateFood`, `deleteFood`) ; `httpRequest` accepte `PUT`
- [x] **11. Composants** : `food-card.tsx`, `food-list.tsx` (filtres, compte, `role="status"`), `food-form.tsx` et `food-form-action.ts` (ajout), `food-edit-dialog.tsx` (modification), le hook `useUserInvalid` si la proposition est acceptée
- [x] **12. Page et menu** : `src/pages/food.tsx` (`GlossQuestion`, `ListHeading` « Food » et « Add a link » vers `/food#add-food`, la liste, le formulaire), le lien « Food » dans `LINKS` de la navbar, et les seuils du menu replié revérifiés avec un lien de plus
    - Mesuré avant l'icône de la documentation de l'API : avec Food, les liens ne tenaient plus sur la ligne de la marque, même à la largeur maximale de la barre (1164 px demandés pour 1160). Après le rebase sur cette icône (seuil à 1240 px, 1141 px de barre sans Food), l'estimation donne environ 1214 px avec Food, 1182 px en `px-3` : les liens passent à `px-2.5` sur ordinateur (environ 1154 px pour 1160), le menu replié reste sous 1240 px, et les e2e de 1239 et 1240 px sont gardés. À mesurer dans le vrai navigateur à l'étape 14
- [x] **13. e2e** : `integration-tests/food.spec.ts` : ajout avec une miniature servie par le serveur de fixtures, affichage, filtre, modification dans le dialogue, suppression ; une miniature refusée (SVG) garde la saisie ; contrôle au clavier du dialogue
- [x] **14. Clôture** : CLAUDE.md (la route de la miniature, `FEED_READER_ALLOWED_ADDRESSES` qui vaut aussi pour les miniatures), vérification dans le vrai navigateur (`/verify`), contrastes mesurés, plan déplacé dans `plans/done/`
    - Base de dev : `npm run database:migrations` a créé `food` et `food_thumbnails`
    - Navigateur (`next dev` en lecture seule, deux lignes `verify-` insérées en SQL puis supprimées) : miniature servie et décodée (64 px), carte sans miniature, dialogue modal au fond assombri, focus sur le titre, Échap qui ferme, pas de défilement horizontal à 375 px, aucune erreur dans la console. Les écritures sont vérifiées par l'e2e, le serveur de dev refusant les écritures
    - Contrastes mesurés (sRGB) : titre de carte 14,67:1, méta et dates 7,56:1, Modifier 7,03:1, Supprimer et messages d'erreur 6,42:1, légende des filtres 13,33:1, bouton Ajouter le lien 4,99:1 : tous au-dessus de 4,5:1 (RGAA 3.2)
    - Retouches : les classes `overscroll-*` du dialogue retirées (`globals.css` les donne à tous les `dialog:modal`), les radios du filtre à la taille de celles du formulaire
