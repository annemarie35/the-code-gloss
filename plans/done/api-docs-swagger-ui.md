# Plan — Documentation de l'API avec Swagger UI

> Issue [#211](https://github.com/annemarie35/the-code-gloss/issues/211) · branche `feat/api-docs-swagger-ui`

## Contexte

La spec existe : `documentation/api/openapi.yaml` (OpenAPI 3.1) décrit chaque route de `src/pages/api/` et s'importe dans Bruno. Il reste à la rendre lisible et testable depuis le navigateur, sans outil à installer.

Décisions prises sur les questions ouvertes de l'issue :

- La page est **publique**, en local comme en production. Quand `READ_ONLY=true`, l'application fait répondre 403 `read-only` aux écritures et aux appels à Claude ; la page le laisse voir.
- Elle est liée depuis la **page About** seulement. La navbar ne change pas.

**Périmètre** : une page `/api-documentation`, sa lecture de la spec, le lien depuis About, la documentation. Aucune route d'API ne change, donc `openapi.yaml` non plus.

Pas de tranche hexagonale (décision revue depuis dans `api-docs-hexagonale.md`, qui déplace et renomme les fichiers de lecture de la spec) : la page ne passe par aucun use case. Elle lit un fichier du dépôt au build et affiche une bibliothèque côté navigateur.

## Cible

```
build : getStaticProps(api-docs.tsx) ─▶ documentation/api/openapi.yaml ─▶ parse (yaml) ─▶ props { spec }
navigateur : /api-docs ─▶ next/dynamic(ssr: false) ─▶ src/components/api-docs-viewer.tsx ─▶ swagger-ui-dist (swagger-ui-bundle.js)
« Try it out » ─▶ /api/* du site qui sert la page (servers remplacé par l'origine de la page)
```

## Choix techniques

- **`swagger-ui-dist`** (5.36.0), installé par npm et servi par le site, jamais depuis un CDN. Le composant monte `swagger-ui-bundle.js` dans un nœud du DOM, dans un `useEffect`, et importe sa feuille `swagger-ui.css`. Le bundle embarque sa propre copie de React 18, isolée dans ce nœud : environ 1,8 Mo, chargés sur `/api-documentation` seulement. `src/types/swagger-ui-dist.d.ts` déclare le module, qui n'a pas de types.
- **Pourquoi pas `swagger-ui-react`** (essayé aux étapes 1 et 3) : sous le build Turbopack (`next build`), Swagger UI plantait en dépliant une route d'OpenAPI 3.1 (`refract is not a function`). Turbopack retire `registration.mjs` d'`@swagger-api/apidom-ns-openapi-3-1`, qui attache `refract` aux classes par effet de bord ; le même code marchait avec webpack. Le bundle précompilé de `swagger-ui-dist` échappe à cette optimisation, sans passer le projet à webpack ni activer une option expérimentale de Turbopack.
- **La spec est lue au build** par `getStaticProps`, avec le paquet `yaml` (déjà présent en transitif, 2.9.1, ajouté en dépendance directe). La page embarque la spec dans ses props : pas de route qui sert un fichier, rien d'autre de `documentation/` n'est exposé, et `openapi.yaml` reste la seule source.
- **`.dockerignore` exclut `documentation/`** : l'image de production (`Dockerfile.app`) ne trouverait pas la spec au build. Ajouter l'exception `!documentation/api/openapi.yaml`, sans rouvrir le reste du dossier.
- **`servers`** : la spec liste `http://localhost:3000` puis l'adresse de production. Une fois la page déployée, « Try it out » appellerait localhost, que `connect-src 'self'` bloque. Le composant remplace `servers` par l'origine de la page, en mémoire, sans toucher au fichier : Bruno garde les deux serveurs.
- **CSP** : `next.config.ts` ne change pas. La page ne fait aucune requête hors du site : vérifié par l'e2e (requêtes sortantes et violations CSP dans la console).
- **Télémétrie Scarf** : `swagger-ui-dist` dépend de `@scarf/scarf`, qui envoie des statistiques d'installation à scarf.sh au `npm install`. Proposition : la couper pour tout le monde avec `"scarfSettings": { "enabled": false }` dans `package.json`, avant l'installation (validé). npm 11 ne lance de toute façon aucun script d'installation sans approbation.
- **Les garde-fous de `/api/ask` et de `/api/gloses/[id]/revision-sheet`** ne changent pas : « Try it out » passe par la même route, la même limite par IP et la même vérification d'origine.

## Modern Web Guidance

Skill consulté (CLI `1.0.4`, `--telemetry=false`). Guides retenus : `performance`, `security`, `accessibility`. `restrict-outbound-connections` est écarté : il porte sur une fonctionnalité expérimentale, et Safari 16 ne l'a pas.

Les points marqués sont des propositions, appliquées une fois acceptées :

- Charger Swagger UI par un import dynamique, sur cette page seulement (Modern Web Guidance : performance). C'est déjà ce que demande l'issue ; `next/dynamic` avec `ssr: false` le fait dans le Pages Router.
- Servir la bibliothèque depuis le site (Modern Web Guidance : performance). C'est déjà ce que demande l'issue, pour la CSP.
- Vérifier la page dans la console du navigateur pour toute violation CSP, en exerçant « Try it out » (Modern Web Guidance : security). L'e2e le fait.
- Donner à la page un `<title>` propre, « API · The Code Gloss » (Modern Web Guidance : accessibility). Aucune page n'en a aujourd'hui ; les autres restent hors périmètre.
- Un seul `<h1>` sur la page, et Swagger UI dans le `<main>` (Modern Web Guidance : accessibility). Swagger UI pose le `title` de la spec en `<h1>` : c'est le seul de la page.
- Écart au guide `accessibility` (langue des parties) : l'interface de Swagger UI est en anglais (« Try it out », « Responses »), les descriptions de la spec en français. Un `lang="en"` sur le conteneur serait faux pour les descriptions ; on laisse la langue de la page.

## Étapes

- [x] **1. Installer Swagger UI** : `scarfSettings` dans `package.json` si validé, puis `yaml` et Swagger UI en dépendances directes. D'abord `swagger-ui-react`, remplacé par `swagger-ui-dist` à l'étape 4 (voir « Pourquoi pas `swagger-ui-react` »).
- [x] **2. Lire la spec** : `src/infrastructure/open-api-file/load-openapi-specification.ts`, `loadOpenapiSpecification()` (lit et parse `openapi.yaml`, au build seulement, avec `node:fs`), et `src/infrastructure/open-api-file/openapi-spec.ts`, `withServer(spec, origin)` (fonction pure qui remplace `servers`, chargée par le navigateur : séparée pour que `node:fs` reste hors du bundle), avec leurs tests : la spec lue a les chemins de `src/pages/api/`, et `withServer` ne modifie pas l'objet reçu.
- [x] **3. Composant** : `src/components/api-documentation-viewer.tsx`, qui monte Swagger UI avec la spec et l'origine de la page (prop `origin`, `window.location.origin` par défaut), et importe `swagger-ui.css`. Test : les routes sont listées, et l'origine est le seul serveur proposé.
- [x] **4. Page** : `src/pages/api-documentation.tsx`, `PageLayout` avec le titre « API », `<title>`, `getStaticProps` qui appelle `loadOpenapiSpecification`, et le composant chargé par `next/dynamic` (`ssr: false`) dans un `<main>`, avec un texte de chargement. Tests : la spec passée par `getStaticProps`, le titre, les routes dans le `<main>`, et un seul `<h1>`, celui que Swagger UI pose pour le titre de la spec (aucune page du site n'a de `<h1>`). Le build a révélé deux problèmes, corrigés : le chemin en paramètre de `loadOpenApiSpecification` faisait tracer tout le projet dans la sortie `standalone`, et `swagger-ui-react` plantait sous Turbopack (voir « Pourquoi pas `swagger-ui-react` »).
- [x] **5. Lien depuis About** : un lien « Documentation de l'API » vers `/api-documentation`, souligné (le reset de Tailwind retire le soulignement, et un lien dans un texte doit se distinguer). Test de la page About.
- [x] **6. Image de production** : l'exception `!documentation/api/openapi.yaml` dans `.dockerignore`. Le `docker build -f Dockerfile.app` local passe et génère `/api-documentation` ; l'image ne contient que `openapi.yaml` de `documentation/`, tracé par `getStaticProps`.
- [x] **7. E2E** (`integration-tests/api-documentation.spec.ts`) :
    - la page liste les routes de la spec ;
    - « Try it out » sur `GET /api/gloses` répond 200 avec les gloses insérées ;
    - une écriture qui reçoit 403 `read-only` l'affiche (réponse simulée avec `page.route`, puisque l'e2e n'est pas en `READ_ONLY`). La spec déclare l'en-tête `Origin` obligatoire : Swagger UI n'exécute pas une écriture tant que le champ est vide, même si le navigateur envoie sa propre origine ;
    - aucune requête ne sort du site et la console n'a aucune violation CSP ;
    - les scripts qui contiennent Swagger UI sont chargés par `/api-documentation`, et ni par `/` ni par `/about`.
- [x] **8. Documentation** : `CLAUDE.md` (la page, la lecture de la spec au build, `swagger-ui-dist`, Scarf, l'exception de `.dockerignore`). Les critères de l'issue se cochent à l'ouverture de la pull request.
