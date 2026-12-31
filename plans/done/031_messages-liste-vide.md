# Plan — Messages de liste vide

> Pas d'issue · branche `feat/empty-states`

## Contexte

La page Quotes dit « Aucune citation pour le moment » quand il n'y a aucune citation, et « Aucune citation pour ces thèmes » quand le filtre les cache toutes (`quotes-list.tsx`, prop `emptyMessage`). Les autres pages n'affichent rien, une grille vide, ou un message qui ne distingue pas les cas. On leur donne le même modèle : le message ne s'affiche qu'une fois la liste chargée, sans erreur.

## Décisions (validées le 2026-12-30)

1. **Gloses** (`/`) : « Aucune glose pour le moment », « Aucune glose pour ces thèmes » quand le filtre cache tout. Le message va dans `GlossTermsList`, prop `emptyMessage` comme `QuotesList`. Le titre `Gloses Terms (n)` reste absent d'une liste vide, comme aujourd'hui.
2. **People** (`/people`) : « Aucune personne pour le moment », à la place de la grille vide, sous le titre `People` (`PeopleGrid`). Pas de filtre par thème sur cette page.
3. **Timeline** (`/frise`) : trois messages dans `GlossTimeline`. « Aucune glose pour le moment » sans glose, « Aucune glose pour ces thèmes » quand le filtre cache tout, et « Aucune glose datée à placer sur la frise. » quand il ne reste que des gloses sans année.
4. **Feeds** (`/feeds`) : « Aucun flux pour le moment » remplace « Ajoutez une URL de flux RSS pour afficher les articles. », une fois les abonnements chargés. Avant, « Chargement des données en cours », comme Quotes : aujourd'hui le message de page vide s'affiche pendant le chargement.

## Modern Web Guidance

Skill lancée le 2026-12-30, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt (cache npm temporaire). Requêtes `empty state message list` et `loading status message` : aucun guide ne traite d'un message de liste vide (`skeleton` et `spinner` sortent du périmètre). On reprend le `<p>` de `QuotesList`.

## Étapes

- [x] 0. Plan dans `plans/031_messages-liste-vide.md`
- [x] 1. Gloses : `GlossTermsList` (`emptyMessage`), page d'accueil (message des thèmes), tests unitaires et e2e (`read-gloses.spec.ts`)
- [x] 2. People : `PeopleGrid`, tests unitaires et e2e (`read-people.spec.ts`)
- [x] 3. Timeline : `GlossTimeline` (`emptyMessage`), page `frise`, tests unitaires et e2e (`frise.spec.ts`)
- [x] 4. Feeds : état de chargement et message vide, tests unitaires et e2e (`feeds.spec.ts`)
- [x] 5. `npm run lint`, `npm run type-check`, `npm run test`, `npm run test:integration` ; plan déplacé dans `plans/done/`
