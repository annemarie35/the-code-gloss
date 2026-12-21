# Plan — Ranger le limiteur de débit dans `src/infrastructure/http/`

> Branche `refactor/rate-limiter-infrastructure`

## Contexte

`src/lib/rate-limiter.ts` est le dernier fichier de `src/lib/`. Le modèle cible ([architecture-cible.md](../../documentation/architecture-cible.md)) le range dans `src/infrastructure/http/`, à côté de `origin-check.ts` et `read-only.ts`, que les routes importent déjà avec lui. [architecture.md](../../documentation/architecture.md) le liste encore parmi les écarts au modèle cible.

**Périmètre** : un déplacement, sans changement de comportement. `getIp` reste dans le même fichier.

`src/lib` sort des couches extérieures de la règle de dépendance (`eslint.config.mjs`) : le dossier n’existe plus, ses cas de test passent sur `src/infrastructure/http/rate-limiter`.

Les documents datés (`audit-claude.md`, `plan.md`, les ADR, les autres plans) gardent l'ancien chemin : ils décrivent le code de leur date.

## Étapes

- [x] **1. Déplacer le fichier et son test** : `git mv` vers `src/infrastructure/http/rate-limiter.ts` et `__tests__/src/infrastructure/http/rate-limiter.test.ts`, puis les imports et les `vi.mock` des 7 routes et de leurs tests.
- [x] **2. Mettre la documentation à jour** : `CLAUDE.md` (structure), `ARCHITECTURE.md` (règle de dépendance, table des tests, « Never »), `architecture.md` (écart retiré), `architecture-cible.md` (ligne « fait »), la note `rate-limiting-fixed-window.md`.
