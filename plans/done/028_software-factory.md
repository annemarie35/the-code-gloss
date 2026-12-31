# Plan — Software factory

## Contexte

Faire de la chaîne issue → plan → code de l'agent → contrôles → revue → merge un circuit où chaque étape bloque ce qui ne passe pas. Une bonne partie existe déjà (guides pour l'agent, revue Claude des PR, `@claude`, Dependabot, VICE), mais la CI ne lance qu'une partie des contrôles et rien ne les rend obligatoires.

Pas de partie navigateur : aucun guide Modern Web Guidance ne s'applique.

## Étapes

### 1. Contrôles : une CI qui bloque

- [x] 1.1 `validate-pull-requests.yml` : lint, format et build bloquants, à côté des tests unitaires et du type-check
- [x] 1.2 Job `test:db` (testcontainers sur `ubuntu-latest`)
- [x] 1.3 Job e2e Playwright avec un service Postgres
- [x] 1.4 Seuil de couverture dans `vitest.config.mts`, au niveau actuel
- [x] 1.5 Actions épinglées par SHA dans tous les workflows, permissions minimales (`vice-security.yml` n'a pas besoin de `contents: write` sur `pull_request`)

### 2. Merge

- [x] 2.1 Protéger `main` : checks de l'étape 1 obligatoires, une revue humaine (réglage GitHub, fait à la main, décrit dans `documentation/configuration-github.md`). Bypass pour le rôle admin ; les force push restent permis

### 3. Entrée

- [x] 3.1 Modèles d'issue dans `.github/ISSUE_TEMPLATE/` avec une definition of ready : objectif, critères d'acceptation, couches touchées, route OpenAPI concernée
- [x] 3.2 Adapter ou retirer les skills venus d'un autre projet (`backlog`, `just`, `onboard` parlent de CineMatch). Retirés : `backlog`, `just`, `onboard`, `check`, `commit`. Réécrits pour code-gloss : `accept-contributor` et `pr-merge` (merge commit, checks obligatoires, bypass admin seulement sur accord). `.claude/` n'est pas versionné : le changement reste local à la machine

### 4. Production

- [x] 4.1 `claude.yml` : droits d'écriture (`contents`, `pull-requests`, `issues`) pour qu'une issue donne une PR, déclenchement réservé aux collaborateurs avec droit d'écriture
- [x] 4.2 L'agent commence par écrire le plan dans `plans/` et attend sa validation avant le code : label `plan-validé` sur la pull request, posé par une personne avec le droit d'écriture

### 5. Boucle de retour

- [x] 5.1 Stryker en workflow planifié hebdomadaire : `mutation-testing.yml`, lundi 3 h UTC, mode incrémental, score dans le résumé, rapports en artefacts
- [x] 5.2 Tâches planifiées : tri des PR Dependabot, revue hebdomadaire. Workflows `dependabot-triage.yml` (mardi) et `weekly-review.yml` (lundi) : les données rassemblées par `gh`, Claude sans Bash écrit un fichier, une étape le publie

## Ordre conseillé

1 → 2 → 3 → 4 → 5 : l'agent n'obtient le droit d'écrire qu'une fois les contrôles bloquants en place.
