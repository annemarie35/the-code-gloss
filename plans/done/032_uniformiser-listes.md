# Plan — Uniformiser le bloc des listes

> Pas d'issue · branche `feat/gloses-empty-grid`

## Contexte

Quotes est le modèle : sous le formulaire et le filtre, un bloc gris (`p-6 bg-gray-100`) avec un titre `h1` centré, puis la liste ou le message vide centré (`text-center text-gray-600`). Le bloc et son titre ne s'affichent qu'une fois la liste lue, sans erreur. Gloses (`e03259c`) et People l'ont, Timeline et Feeds non.

## Décisions (validées le 2026-12-30)

1. **Gloses** : le bloc et le titre restent sur une liste vide ; le titre d'une liste vide est « Gloses Terms », sans « (0) ».
2. **Timeline** : un bloc gris titré « Timeline » autour de la frise et de « Date inconnue », avec les messages vides centrés. Le titre reprend le nom du menu, comme People et Quotes.
3. **Feeds** : un bloc gris titré « Feeds » autour des articles, une fois les abonnements lus. « Aucun flux pour le moment » et « Chargement des articles... » y sont centrés en `text-gray-600`. Le formulaire, les abonnements et l'erreur restent au-dessus.
4. **Chargement** : « Chargement des données en cours » prend le style de Quotes (un `<div>` sans classe) sur Feeds et Timeline.
5. **Filtre par thème sur People**, avec `ThemeFilter` et `filterByThemes` tels qu'ils sont. Les personnes n'ont pas encore de thèmes en base : la page les filtre comme des personnes sans thème, donc un thème choisi les cache toutes et la page dit « Aucune personne pour ces thèmes ». Le message ne s'affiche que s'il y a des personnes, comme sur les autres pages. Les thèmes en base, l'API et le formulaire sont hors périmètre.

## Modern Web Guidance

Skill lancée le 2026-12-30, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt (cache npm temporaire). Requêtes `section heading empty state card container` et `toggle button filter list` : aucun guide ne change ces choix. `ThemeFilter` reste tel quel, `card` est déjà appliqué (#233).

## Étapes

- [x] 1. Gloses : bloc et titre sur une liste vide, titre sans compte (`e03259c`)
- [x] 2. Plan dans `plans/032_uniformiser-listes.md`
- [x] 3. Timeline : bloc gris et titre dans `GlossTimeline`, chargement en `<div>`, tests unitaires et e2e (`frise.spec.ts`)
- [x] 4. Feeds : bloc gris et titre, messages centrés, chargement en `<div>`, tests unitaires et e2e (`feeds.spec.ts`)
- [x] 5. People : filtre par thème, `emptyMessage` de `PeopleGrid`, tests unitaires et e2e (`read-people.spec.ts`)
- [x] 6. `npm run lint`, `npm run type-check`, `npm run test`, `npm run test:integration` ; plan déplacé dans `plans/done/`
