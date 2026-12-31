# Thèmes : lesquels manquent ?

31 décembre 2026 · branche `feat/gloses-1960s-1970s`

## Contexte

Les gloses, les citations et les liens Food se rangent dans les thèmes de `THEMES` (`src/core/domain/theme/Theme.ts`) : `OPS`, `CRAFT`, `DATABASE`, `DDD`, `AGILE`, `DESIGN`, `TEST`, `WEB`, `ARCHITECTURE`, `SOFTWARE_ENGINEERING`, `AI`, `COMPUTER_SCIENCE`. La skill `add-glose` demande de prendre le thème existant le plus pertinent, et de proposer un nouveau thème seulement si aucun ne convient.

L'ajout de 27 gloses sur les années 1960 et 1970 (structured programming, sémaphores, Hoare logic, modèle relationnel, MVC…) a obligé à forcer certains classements. Cette fiche fait le point sur les thèmes qui servent de fourre-tout et sur ceux qui manquent.

## Répartition actuelle

Les 108 gloses de `seeds.json`, une glose comptant dans chacun de ses thèmes :

| Thème                  | Gloses | Remarque                                                                  |
| ---------------------- | ------ | ------------------------------------------------------------------------- |
| `CRAFT`                | 30     |                                                                           |
| `DESIGN`               | 20     |                                                                           |
| `ARCHITECTURE`         | 19     |                                                                           |
| `TEST`                 | 17     |                                                                           |
| `OPS`                  | 14     |                                                                           |
| `AGILE`                | 13     | dont 4 qui parlent d'équipes et non d'agilité                             |
| `COMPUTER_SCIENCE`     | 11     | passé de 2 à 11 avec les gloses des années 1960-70, dont 5 de concurrence |
| `SOFTWARE_ENGINEERING` | 9      |                                                                           |
| `DDD`                  | 6      |                                                                           |
| `WEB`                  | 5      | dont 2 de sécurité                                                        |
| `DATABASE`             | 4      |                                                                           |
| `AI`                   | 2      |                                                                           |

## Propositions

### 1. `CONCURRENCY` — recommandé

| Gloses qui iraient dans ce thème         | Rangées aujourd'hui dans           |
| ---------------------------------------- | ---------------------------------- |
| Semaphore                                | `COMPUTER_SCIENCE`                 |
| Mutual exclusion (mutex)                 | `COMPUTER_SCIENCE`                 |
| Monitor                                  | `COMPUTER_SCIENCE`                 |
| CSP (Communicating Sequential Processes) | `COMPUTER_SCIENCE`                 |
| Actor model                              | `ARCHITECTURE`, `COMPUTER_SCIENCE` |
| Mechanical sympathy (possible)           | `SOFTWARE_ENGINEERING`             |

Sans lui, `COMPUTER_SCIENCE` mélange la calculabilité (Turing machine, Rice's theorem), les paradigmes (OOP, ADT, Structured programming) et la concurrence.

Alternative plus large : `DISTRIBUTED_SYSTEMS`, qui accueillerait aussi CAP theorem, Circuit breaker, Idempotence et Event-driven architecture. Mais les sémaphores et les moniteurs ne sont pas distribués : `CONCURRENCY` décrit mieux le groupe.

### 2. `TEAM` (ou `ORGANISATION`) — recommandé

`AGILE` contient des gloses qui parlent d'équipes et d'organisation plus que d'agilité, et d'autres gloses du même ordre sont rangées ailleurs :

| Gloses qui iraient dans ce thème | Rangées aujourd'hui dans |
| -------------------------------- | ------------------------ |
| Two-pizza team                   | `AGILE`                  |
| Truck factor                     | `AGILE`, `CRAFT`         |
| Goodhart's law                   | `AGILE`                  |
| Overton window                   | `AGILE`                  |
| Conway's law                     | `ARCHITECTURE`           |
| Brooks's law                     | `SOFTWARE_ENGINEERING`   |
| Egoless programming              | `CRAFT`                  |
| Blameless postmortem             | `OPS`                    |

Une dizaine de gloses, et `AGILE` redeviendrait le thème des méthodes et des pratiques agiles.

### 3. `SECURITY` — à discuter

Seules IDOR et CSRF en relèvent aujourd'hui, rangées dans `WEB`. C'est peu, mais la sécurité tient une grande place dans le projet : garde SSRF des flux et des miniatures, CSP de `next.config.ts`, authentification par passkey à venir (`plans/012_authentification-passkey.md`). Le thème vaut d'être créé si des gloses de sécurité sont prévues (SSRF, XSS, CSP, passkeys…).

## Ce qui n'en demande pas

- **Les métriques** (Cyclomatic complexity, Function points, DORA, Goodhart's law) : quatre gloses, déjà bien rangées dans `SOFTWARE_ENGINEERING`, `TEST` et `OPS`.
- **Les paradigmes et les langages** (OOP, Structured programming, Abstract data type) : `DESIGN` et `COMPUTER_SCIENCE` suffisent.
- **Les outils** (Version control, Build automation, Unix philosophy) : `OPS`, `CRAFT` et `DESIGN` les couvrent.

## Ce que coûte un nouveau thème

1. L'ajouter à la fin de `THEMES` dans `src/core/domain/theme/Theme.ts`.
2. L'ajouter aux **trois** contraintes de `infra/database/scripts/migrations.sql`, dans le même ordre : `gloses_themes_check`, `quotes_themes_check` et `food_themes_check`. La skill `add-glose` ne cite que la première : la corriger en même temps.
3. Lancer `npm run database:migrations` sur la base de dev, sinon l'API répond 500 pour ce thème.
4. Reclasser les gloses concernées dans `seeds.json` et `gloses_seeds.sql`, et vérifier que les deux seeds donnent toujours les mêmes lignes.
5. Accepter une pastille de plus dans chaque filtre : `ThemeFilter` en affiche déjà 12, sur deux lignes dans la page Food.

## Décision

À prendre : `CONCURRENCY`, `TEAM`, `SECURITY`, ou aucun.
