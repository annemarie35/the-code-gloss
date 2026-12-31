# Plan — La documentation de l'API en architecture hexagonale

> Suite de `plans/done/024_api-docs-swagger-ui.md` (issue #211) · branche `feat/api-docs-swagger-ui`

## Contexte

La page `/api-documentation` s'écarte deux fois de la règle de dépendance d'`ARCHITECTURE.md` :

- `src/components/api-documentation-viewer.tsx`, exécuté dans le navigateur, importe `src/infrastructure/`. `CLAUDE.md` le documente comme une exception.
- `src/pages/api-documentation.tsx` importe directement le lecteur de la spec, un adaptateur piloté, sans passer par `src/composition/`.

ESLint ne signale ni l'un ni l'autre, et accepte aussi `node:fs` dans `src/core/`.

**Périmètre** : le comportement de la page ne change pas, `openapi.yaml` non plus.

## Cible

```
build :      pages/api-documentation.tsx (getStaticProps) ─▶ composition/api-documentation-container.ts
               ├─▶ core/usecases/api-documentation/read-api-documentation.ts ─▶ core/ports/openapi-specification-reader.ts
               └─▶ infrastructure/open-api-file/file-openapi-specification-reader.ts (implémente le port)
navigateur : components/api-documentation-viewer.tsx ─▶ core/domain/api-documentation/openapi-specification.ts
```

## Choix techniques

- **Un `openapi.yaml` invalide lève une exception** : c'est un bug qui doit arrêter le build, pas une erreur attendue au sens de l'ADR 003. Le port rend donc la spec, sans `Result`.
- **Le chemin du fichier reste statique** dans l'adaptateur : en paramètre, Turbopack trace tout le projet dans `.next/standalone`.
- **Un conteneur dédié** garde `yaml` hors des autres routes.
- **`getStaticProps` peut appeler un conteneur** : il s'exécute sur le serveur et Next le retire du bundle du navigateur. `ARCHITECTURE.md` le précise.

Modern Web Guidance : sans objet, rien ne change côté navigateur.

## Étapes

- [x] **1. Domaine** : `openapi-specification.ts` (type et `withServer`) et son test passent dans `src/core/domain/api-documentation/`. La slice rejoint la règle ESLint qui interdit `throw`. L'exception de `CLAUDE.md` disparaît.
- [x] **2. Port, cas d'usage, adaptateur, conteneur** : `OpenApiSpecificationReader`, `readApiDocumentation` avec un fake, `fileOpenApiSpecificationReader` à la place de `load-openapi-specification.ts`, `api-documentation-container.ts`, et `getStaticProps` qui passe par le conteneur.
- [x] **3. Garde-fous ESLint** : aucun module Node dans `src/core/`, et aucun import de `src/infrastructure/` depuis `src/components/`, `src/client/` et les pages hors `api/`, `import()` compris, avec leurs cas de test.
- [x] **4. Documentation** : `ARCHITECTURE.md`, `CLAUDE.md`, puis le plan dans `plans/done/`.
