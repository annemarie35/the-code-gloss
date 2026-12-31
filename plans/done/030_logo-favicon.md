# Plan — Logo et favicon

> Pas d'issue · branche `feat/logo-favicon`

## Contexte

Quatre images ont été déposées à la racine du dépôt : `code-gloss-logo.svg` (la fée entre deux chevrons, suivie des mots « The Code Gloss »), `code-gloss-logo-dark.svg` (la même pour un fond sombre), `code-gloss-favicon.svg` (chevrons et étoile sur fond violet) et `code-gloss-icon.png` (la fée sur fond violet, 1024 × 1024). Le site n'a aujourd'hui ni favicon ni dossier `public/`, et son en-tête est le texte « The Code Gloss » en trois couleurs, dans `src/pages/pageLayout.tsx`.

## Décisions (validées le 2026-12-30)

1. **Le titre reste du texte** : « The Code Gloss » garde ses trois lignes et ses trois couleurs. À sa gauche, la fée seule, sans les mots du logo.
2. **La fée seule** : `public/images/code-gloss-fairy.svg`, tiré de `code-gloss-logo.svg` en gardant ses 36 premiers éléments (la fée, les étoiles, les chevrons) et en retirant les trois derniers (les mots « The », « Code », « Gloss »), avec un `viewBox` recadré à `0 0 280 240`. Les métadonnées C2PA ne sont pas recopiées : elles décrivent le fichier d'origine, que le recadrage modifie. Écarté : afficher le logo entier et masquer les mots en CSS, qui chargerait les mots pour rien.
3. **Rangement** : `public/`, que Next sert à la racine du site.
    - `public/favicon.svg` : `code-gloss-favicon.svg`, tel quel ; remplacé le 2026-12-30 par sa version sur fond crème (chevrons roses, étoile orange), `favicon.ico` regénéré depuis elle
    - `public/favicon.ico` : le favicon en PNG 32 × 32 dans un conteneur ICO, pour les navigateurs qui ne lisent pas un favicon SVG et pour la requête `/favicon.ico` que les navigateurs font d'eux-mêmes
    - `public/apple-touch-icon.png` : `code-gloss-icon.png` réduit à 180 × 180, l'icône de l'écran d'accueil iOS
    - `public/images/` : les originaux `code-gloss-logo.svg`, `code-gloss-logo-dark.svg` (rangé sans être affiché : le site n'a pas de mode sombre) et `code-gloss-icon.png`, et la fée recadrée
4. **Les liens dans `src/pages/_document.tsx`** (nouveau), le `<Head />` commun à toutes les pages, comme le recommande la doc Next 16 du dépôt (`02-pages/.../06-custom-document.md`) : `<link rel="icon" href="/favicon.ico" sizes="32x32">`, `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`, `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`. Le `sizes="32x32"` du `.ico` laisse les navigateurs qui lisent le SVG le préférer. `<Html lang="en">` comme le `layout.tsx` actuel.
5. **La CSP ne change pas** : `img-src 'self'` couvre les fichiers de `public/`.
6. **Les fichiers générés** (`favicon.ico`, `apple-touch-icon.png`, `code-gloss-fairy.svg`) sont produits une fois, hors du dépôt : aucun script n'est ajouté. Le plan dit comment les refaire.

## Modern Web Guidance

Skill lancée le 2026-12-30, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt (cache npm temporaire).

| Besoin              | Requête                     | Guides retenus                                                     |
| ------------------- | --------------------------- | ------------------------------------------------------------------ |
| Favicon             | `site favicon icon`         | aucun guide sur le favicon (`icons` traite les icônes d'interface) |
| Logo dans l'en-tête | `logo image in header`      | `optimize-image-priority`                                          |
| Image décorative    | `decorative image alt text` | `accessibility`                                                    |

Guides lus (`retrieve`) : `icons`, `optimize-image-priority`, `accessibility`.

- La fée en `<img alt="">` : le titre en texte, juste à côté, dit déjà le nom du site, et l'image n'apporte pas d'information (Modern Web Guidance : accessibility, « Do apply `alt=""` to decorative visuals »). Proposition, à valider.
- `width` et `height` sur l'`<img>` (140 × 120, le ratio du `viewBox`), pour réserver sa place et éviter un décalage au chargement (Modern Web Guidance : optimize-image-priority, exemples). Proposition, à valider.
- Pas de `fetchpriority` ni de `loading="lazy"` : la fée est en haut de chaque page mais n'est pas le plus grand élément affiché, et le guide demande d'omettre l'attribut pour la priorité par défaut (Modern Web Guidance : optimize-image-priority, « Prefer default priorities »). Proposition, à valider.
- `next/image` avec `unoptimized` et `loading="eager"` (décidé le 2026-12-30 à l'étape 3, au lieu d'un `<img>`) : la règle `@next/next/no-img-element` avertissait sur `<img>`, la doc Next du dépôt recommande `unoptimized` pour un SVG, qui ne gagne rien à l'optimisation, et `eager` évite le chargement différé que `next/image` applique par défaut, ce qui suit le guide `optimize-image-priority` pour une image en haut de page. Le `<img>` rendu garde sa source, son `alt` vide et sa taille.

## Étapes (TDD, un commit par étape)

- [x] 0. **Plan** : ce fichier, validé.
- [x] 1. **Images** : les quatre images rangées dans `public/` (décision 3), la fée recadrée (36 éléments, 3 ko au lieu de 22), `favicon.ico` (PNG 32 × 32 dans un ICO) et `apple-touch-icon.png` (180 × 180) générés avec Playwright. Vérifié à l'œil : chaque image rendue à sa taille, le favicon lisible à 16 px.
- [x] 2. **Favicon** : `src/pages/_document.tsx` et son test (`__tests__/src/pages/_document.test.tsx`, les composants de `next/document` remplacés par des éléments simples) ; `integration-tests/favicon.spec.ts` : les trois liens sont dans la page, et chaque fichier répond 200 avec son type (`image/svg+xml`, `image/x-icon` ou `image/vnd.microsoft.icon`, `image/png`). React 19 place les `<link>` dans `document.head` : le test les y cherche, et vérifie `Main` et `NextScript` par des fonctions espionnes.
- [x] 3. **Logo** : la fée à gauche du titre dans `pageLayout.tsx`, par `next/image` (voir Modern Web Guidance). Tests dans `__tests__/src/pages/layout.test.tsx` : l'image a un `alt` vide, sa taille, sa source, `loading="eager"`, et n'est pas exposée comme image ; les trois mots du titre restent en texte.
- [x] 4. **Vérifications** : `npm run type-check`, `npm run lint` (sans avertissement), `npm run test` (1471), `npm run test:integration` (60), puis la skill `verify` sur le serveur de dev : les quatre fichiers servis en 200 avec leur type, les trois liens dans le `<head>`, la fée chargée à gauche du titre sur ordinateur et sur mobile, aucune erreur dans la console. L'onglet lui-même ne se capture pas en navigateur sans interface : le favicon y est vérifié par ses liens et ses réponses.

## Refaire les fichiers générés

- `code-gloss-fairy.svg` : copier `code-gloss-logo.svg` sans ses trois derniers `<path>` ni son `<metadata>`, et changer `viewBox="0 0 594 240"` en `viewBox="0 0 280 240"`.
- `apple-touch-icon.png` : rendre `code-gloss-icon.png` dans une page Playwright de 180 × 180 et en faire une capture (`sips` ne peut pas écrire son fichier temporaire dans le sandbox).
- `favicon.ico` : rendre `favicon.svg` en PNG 32 × 32 (capture Playwright, fond transparent), puis l'envelopper dans un en-tête ICO à une image (le format accepte une image PNG).
