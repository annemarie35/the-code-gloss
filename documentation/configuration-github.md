# Configuration GitHub — code-gloss

> 29 décembre 2026 · ce que le dépôt `annemarie35/the-code-gloss` configure sur GitHub, dans les fichiers et dans les réglages · voir aussi [le plan software factory](../plans/done/028_software-factory.md)

Le circuit d'une modification : une pull request vers `main`, des contrôles qui bloquent, une revue, puis le merge. Une partie vit dans `.github/` et se relit dans le diff. L'autre partie se règle à la main dans l'interface de GitHub : elle n'apparaît dans aucun commit, d'où ce document.

## Les workflows (`.github/workflows/`)

| Workflow                     | Déclencheur                                        | Jobs                                                                                        | Bloque le merge     |
| ---------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------- |
| `validate-pull-requests.yml` | pull request vers `main`                           | `Pass unit tests`, `Pass database tests`, `Pass end to end tests`, `Lint, format and build` | oui, par le ruleset |
| `reviewdog.yml`              | pull request vers `main`                           | `ESLint` : commentaires de lint sur la PR                                                   | non                 |
| `vice-security.yml`          | pull request, push sur `main`                      | `VICE Security Audit` (PR), `VICE Security Audit and badge` (push)                          | non                 |
| `claude-code-review.yml`     | pull request (hors brouillon)                      | `claude-review` : revue par Claude, commentaires inline et synthèse                         | non                 |
| `claude.yml`                 | `@claude` dans une issue, une PR ou un commentaire | `claude` : Claude répond, écrit le plan, puis le code une fois le plan validé               | non                 |
| `mutation-testing.yml`       | chaque lundi à 3 h UTC, ou à la main               | `Mutation testing (code)`, `Mutation testing (postgres)` : Stryker                          | non                 |
| `dependabot-triage.yml`      | chaque mardi à 6 h UTC, ou à la main               | `Triage the Dependabot pull requests` : Claude commente un tri de chaque PR Dependabot      | non                 |
| `weekly-review.yml`          | chaque lundi à 10 h UTC, ou à la main              | `Write the weekly review` : Claude ouvre l'issue de la revue de la semaine                  | non                 |

### Les contrôles de `validate-pull-requests.yml`

- `Pass unit tests` : `npm run test:coverage`, qui échoue sous les seuils de couverture de `vitest.config.mts`, puis `npm run type-check`. Le job tourne dans l'environnement `dev`.
- `Pass database tests` : `npm run test:db`. Testcontainers démarre ses conteneurs Postgres sur le Docker du runner `ubuntu-latest`, sans service à déclarer.
- `Pass end to end tests` : un service `postgres:16-alpine` (utilisateur et mot de passe `e2e`, jetables) dont les identifiants vont dans `POSTGRESQL_*`, Chromium installé par `npx playwright install --with-deps chromium`, puis `npm run test:integration`. Le `webServer` de `playwright.config.ts` construit l'app et démarre les faux serveurs de flux et de Claude. Si le job échoue, les traces des tentatives sont publiées en artefact `playwright-traces` (7 jours).
- `Lint, format and build` : `npm run lint`, `npm run format:check` et `npm run build`, télémétrie Next coupée. Le build échoue aussi sur une spec OpenAPI invalide, lue par `getStaticProps`.

### Sécurité des workflows

- **Actions épinglées par SHA.** Chaque `uses:` vise un commit, le tag en commentaire (`actions/checkout@d23441a… # v6.1.0`). Un tag comme `v6` peut être déplacé sur n'importe quel commit par qui contrôle l'action, et ce commit tourne avec le token du workflow. Dependabot met les SHA à jour (voir plus bas).
- **Permissions minimales.** `validate-pull-requests.yml` a `contents: read` pour tout le workflow. `vice-security.yml` part de `permissions: {}` : le job de PR a `contents: read`, `pull-requests: write` et `security-events: write`, et seul le job de `main` a `contents: write`, pour son badge. Les autres workflows fixent leurs permissions par job.
- **Pour retrouver le SHA d'un tag** : `gh api repos/<owner>/<action>/commits/<tag> --jq .sha`.

### L'agent `@claude` (`claude.yml`)

Une mention `@claude` dans une issue, un commentaire ou une revue lance Claude, qui peut écrire : pousser une branche `claude/…` et commenter les issues et les PR (`contents`, `pull-requests` et `issues` en `write`). Il n'ouvre pas la pull request lui-même : son commentaire donne le lien pour l'ouvrir.

Qui peut le déclencher, en deux barrières :

1. **Le workflow** : le job ne démarre que si l'auteur du texte qui contient `@claude` est `OWNER`, `MEMBER` ou `COLLABORATOR` (`author_association`). Un inconnu qui écrit `@claude` sur ce dépôt public ne consomme pas de runner. Une issue ouverte par un inconnu ne lance rien : il faut qu'une collaboratrice ou un collaborateur commente `@claude` dessous.
2. **L'action** : `claude-code-action` vérifie que l'acteur a le droit d'écriture sur le dépôt (`COLLABORATOR` inclut aussi les accès en lecture seule) et refuse les bots. `allowed_non_write_users` et `allowed_bots` restent vides : ne pas les remplir.

Ce que ce droit d'écriture ne permet pas : pousser sur `main`, que le ruleset refuse à tout autre que le rôle admin, ni merger la pull request ouverte, qui attend les quatre checks et une approbation humaine.

Limites :

- `timeout-minutes: 30` borne une exécution ; `concurrency` fait attendre une deuxième demande sur la même issue ou PR au lieu de la lancer en parallèle.
- `NEXT_TELEMETRY_DISABLED` est posé sur tout le job : un `npm run build` ou un `npm run test:integration` lancé par Claude n'envoie pas de télémétrie à Vercel, comme dans les jobs de `validate-pull-requests.yml`.
- Claude lit tout le fil, commentaires d'inconnus compris : un texte écrit dans une issue publique peut tenter de lui donner des ordres. Relire la pull request qu'il ouvre comme celle d'une contributrice ou d'un contributeur externe.

#### Le plan avant le code

Claude écrit d'abord le plan, et le code seulement une fois le plan validé par le label `plan-validé` sur la pull request.

1. `@claude` dans une issue : **phase plan**. Claude écrit `plans/NNN_<sujet>.md` (numéro suivant le plus grand de `plans/` et `plans/done/`) sur une branche `claude/…` et s'arrête ; son commentaire donne le lien pour ouvrir la pull request.
2. Ouvrir la pull request, relire le plan, puis lui ajouter le label `plan-validé` et y commenter `@claude`.
3. **Phase code** : Claude suit le plan sur la branche de la pull request, coche chaque étape et la committe avant la suivante.

L'étape `Choose the phase, plan or code` choisit la phase avant de lancer Claude. La phase code demande que la pull request porte le label et que le dernier à l'avoir ajouté soit une personne (`User`, pas un bot) avec le droit `write`, `maintain` ou `admin`, vérifié par l'API des événements de l'issue. Sinon, c'est la phase plan, qui tient Claude dans `plans/` par trois moyens :

- les instructions ajoutées au prompt (`--append-system-prompt`) ;
- des règles `deny` de Claude Code sur `Edit` (qui vaut aussi pour `Write`) dans `src/`, `__tests__/`, `integration-tests/`, `infra/`, `documentation/`, `.github/` et les fichiers de la racine. L'action écrit ces réglages dans `~/.claude/settings.json`, où une règle `Edit(/src/**)` viserait `~/.claude/src/` : elles sont donc écrites en chemins absolus (`Edit(//<workspace>/src/**)`), construits depuis `$GITHUB_WORKSPACE`. Pour la racine, `*.*`, `Dockerfile` et `justfile`, pas `*`, qui couvrirait aussi le dossier `plans/` ;
- l'étape `Keep the plan phase inside plans/`, après Claude : si la branche touche un fichier hors de `plans/` depuis son point de départ, le job échoue et un commentaire le signale. C'est la seule barrière mécanique complète : Claude peut encore écrire un fichier par une commande Bash que le mode auto accepte, mais pas sans que le job échoue.

Conséquences :

- La phase code ne vit que sur une pull request : un label sur l'issue ne compte pas, et `@claude` dans une issue reste toujours en phase plan.
- Sans le label, `@claude` sur n'importe quelle pull request, une PR Dependabot comprise, ne peut que répondre ou écrire dans `plans/`. Pour lui faire corriger du code, ajouter le label.
- Retirer le label renvoie la pull request en phase plan à la prochaine demande.
- Le label se crée une fois : `gh label create plan-validé --color 0E8A16`. Il existe sur le dépôt depuis le 29 décembre 2026.

### Secrets

| Secret                    | Portée | Lu par                                 |
| ------------------------- | ------ | -------------------------------------- |
| `CLAUDE_CODE_OAUTH_TOKEN` | dépôt  | `claude-code-review.yml`, `claude.yml` |

Les environnements `dev` et `production` existent, sans secret ni règle de protection. `production` date du déploiement Fly.io, retiré (`plans/done/011_deploiement-fly.md`).

## Modèles d'issue (`.github/ISSUE_TEMPLATE/`)

Trois formulaires portent la definition of ready : une issue est prête quand on peut écrire son plan sans poser de question.

| Formulaire            | Label         | Champs obligatoires                                                                                  |
| --------------------- | ------------- | ---------------------------------------------------------------------------------------------------- |
| `fonctionnalite.yml`  | `enhancement` | objectif, critères d'acceptation, route OpenAPI concernée, trois cases de la definition of ready     |
| `bug.yml`             | `bug`         | observé, attendu, étapes pour reproduire, critères d'acceptation, route OpenAPI, deux cases de ready |
| `tache-technique.yml` | aucun         | objectif, critères d'acceptation, route OpenAPI, deux cases de ready                                 |

- Les couches touchées sont une liste de cases tirée d'`ARCHITECTURE.md`, facultative : une issue peut n'en toucher aucune.
- La route OpenAPI est obligatoire et accepte « Aucune » : la réponse doit être donnée, même quand l'API ne change pas.
- Les exemples des champs obligatoires sont des `placeholder`, jamais des `value` : un texte prérempli compterait comme une réponse.
- `config.yml` désactive les issues vierges : toute issue passe par un formulaire.
- GitHub ne lit les formulaires que sur la branche par défaut : ils n'apparaissent qu'une fois mergés sur `main`.

## Mutation testing (`mutation-testing.yml`)

Chaque lundi à 3 h UTC, Stryker mute le code et relance les tests : un mutant qui survit est un changement de comportement qu'aucun test ne remarque. Les deux configurations tournent en parallèle : `stryker.config.json` (tests unitaires, tout `src/` hors Postgres) et `stryker.db.config.json` (adaptateurs Postgres, testcontainers).

- **Résultat** : le score de chaque job dans le résumé du run (Actions → Mutation testing → le run), et les rapports HTML et JSON en artefacts `mutation-report-code` et `mutation-report-postgres`, gardés 30 jours.
- **Ne bloque rien** : aucun seuil `break` n'est fixé, le job n'échoue que si Stryker lui-même échoue. Le score se suit d'une semaine à l'autre.
- **Mode incrémental** : `--incremental` ne rejoue que les mutants du code ou des tests changés depuis le dernier run. Son fichier (`reports/stryker-incremental*.json`) passe d'un run à l'autre par le cache d'Actions. Le cache n'est sauvé que si le job réussit, et Stryker n'écrit ce fichier qu'à la fin : `timeout-minutes` est au maximum de GitHub (360) pour que le premier run complet aboutisse.
- **À la main** : Actions → Mutation testing → Run workflow. La case `force` rejoue tous les mutants et reconstruit le fichier incrémental.
- **En local** : `npm run test:mutation` et `npm run test:mutation:db`, avec `-- --incremental` pour le même mode.

## Tâches planifiées avec Claude

Deux workflows planifiés font écrire Claude sur des données rassemblées avant lui. Le même schéma pour les deux :

1. Une étape shell rassemble les données avec `gh` et le `GITHUB_TOKEN` du workflow, dans un dossier du checkout (`.triage/`, `.review/`).
2. Claude lit ces fichiers et le code, et écrit un seul fichier Markdown. Il n'a ni Bash (`--disallowedTools Bash`) ni accès au web, et `github_token` lui donne le jeton du workflow, en lecture seule sur le code : il ne peut ni pousser, ni approuver, ni merger.
3. Une dernière étape publie ce fichier, après avoir neutralisé les mentions `@` (une espace de largeur nulle après l'`@`), pour qu'aucune personne ne soit notifiée et qu'aucun `@claude` ne relance un workflow.

Une partie des données vient de l'extérieur (notes de version des paquets, PR et issues d'inconnus) : une injection de prompt ne peut changer que le texte publié, à relire comme tel.

### Tri Dependabot (`dependabot-triage.yml`)

- Chaque mardi à 6 h UTC, le lendemain des mises à jour hebdomadaires de Dependabot.
- Pour chaque PR Dependabot ouverte, Claude lit la description (notes de version, coupée à 65 536 caractères par GitHub), les checks et le diff de `package.json` et des workflows, cherche où le dépôt se sert des paquets, et commente : l'état des checks, un tableau des mises à jour (patch, mineure, majeure, verdict) et une recommandation.
- Le commentaire porte le commit de la PR (`<!-- dependabot-triage:<sha> -->`) : une PR déjà triée à ce commit n'est pas triée de nouveau. Seuls les commentaires de `github-actions[bot]` comptent : un marqueur posté par quelqu'un d'autre ne bloque pas le tri.
- Un workflow déclenché par Dependabot n'a pas les secrets du dépôt : c'est pourquoi le tri est planifié et non lancé à l'ouverture de la PR.
- Permissions : `contents: read`, `pull-requests: write` (le commentaire), `checks: read`, `actions: read`.

### Revue hebdomadaire (`weekly-review.yml`)

- Chaque lundi à 10 h UTC, une issue « Revue hebdomadaire depuis le <date> » ; la revue précédente encore ouverte est fermée avec un lien vers la nouvelle.
- Sections : en bref, CI (jobs en échec, tests e2e rejoués), mutation testing (score des deux derniers runs de `mutation-testing.yml` et évolution), pull requests, issues qui ne répondent pas à la definition of ready, plans en cours dans `plans/`, sécurité, actions proposées.
- Sécurité : `npm audit --package-lock-only` et le nombre d'alertes de code scanning (VICE) par gravité, avec le lien de l'onglet Security. Le détail des alertes n'est visible que du droit d'écriture : Claude ne le reçoit pas, pour qu'il ne finisse pas dans l'issue publique. Les alertes Dependabot demandent une permission que le `GITHUB_TOKEN` ne peut pas recevoir : la revue le dit au lieu de les lire.
- Permissions : `contents`, `actions`, `checks`, `pull-requests` et `security-events` en lecture, `issues: write` (l'issue de la revue).

## Dependabot (`.github/dependabot.yml`)

Deux écosystèmes, chaque semaine, chacun groupé en une seule PR :

- `npm` : toutes les dépendances de `package.json` ;
- `github-actions` : les SHA épinglés des workflows, pour qu'ils ne vieillissent pas.

## Le ruleset de `main` (réglage manuel)

Le ruleset « protect main branch » fait des contrôles une barrière : sans lui, un job rouge n'empêche pas le merge.

### Réglage attendu

| Règle                                 | Valeur                                                                                                                                    |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Enforcement status                    | Active                                                                                                                                    |
| Target branches                       | Default branch (`main`)                                                                                                                   |
| Bypass list                           | Repository admin, Always allow                                                                                                            |
| Restrict deletions                    | oui                                                                                                                                       |
| Block force pushes                    | non, choix de la mainteneuse : les force push restent permis sur `main`                                                                   |
| Require a pull request before merging | 1 approbation, Dismiss stale pull request approvals when new commits are pushed, merge commit seul                                        |
| Require status checks to pass         | `Pass unit tests`, `Pass database tests`, `Pass end to end tests`, `Lint, format and build`, source GitHub Actions, branche à jour exigée |

Ce qui reste hors des checks obligatoires, et pourquoi :

- `claude-review` : sur une PR qui modifie un workflow Claude, l'action se saute elle-même (son fichier doit être identique à celui de `main`) et le check passe au vert sans revue ;
- `ESLint` (reviewdog) et VICE : ils commentent, ils ne bloquent pas. Le lint bloquant est dans `Lint, format and build`.

### Où le régler

1. Ouvrir https://github.com/annemarie35/the-code-gloss/settings/rules/18432657 (onglet **Settings** du dépôt, puis **Rules → Rulesets → protect main branch**).
2. **Bypass list** : **+ Add bypass → Repository admin**.
3. **Branch rules → Require a pull request before merging** : **Required approvals** à `1`, cocher **Dismiss stale pull request approvals when new commits are pushed**.
4. **Block force pushes** : laisser décoché, les force push restent permis (choix du 29 décembre 2026).
5. **Require status checks to pass → + Add checks** : taper le nom du check, puis **cliquer sur la suggestion** marquée GitHub Actions (Entrée seule n'ajoute rien). Le check apparaît dans la liste sous le bouton. Recommencer pour les quatre.
6. **Save changes**, tout en bas de la page : rien n'est gardé sans lui.

GitHub ne propose en suggestion que les checks qui ont tourné récemment : un nouveau job doit passer une fois sur une PR avant d'être rendu obligatoire.

### Pourquoi le bypass admin

GitHub n'autorise jamais l'auteur d'une pull request à l'approuver. Avec une approbation obligatoire et une bypass list vide, la mainteneuse ne peut plus merger ses propres PR sans l'approbation d'une contributrice ou d'un contributeur. Le bypass admin garde la barrière pour les autres et laisse passer ses PR. Il permet aussi de passer outre un check rouge : à n'utiliser qu'en connaissance de cause.

### Vérifier le réglage

```bash
gh api repos/annemarie35/the-code-gloss/rules/branches/main \
    --jq '[.[] | {type, parameters}]'
```

La réponse doit contenir les types `deletion`, `pull_request` (avec `required_approving_review_count: 1`) et `required_status_checks` (avec les quatre `context`). La bypass list se lit avec `gh api repos/annemarie35/the-code-gloss/rulesets/18432657 --jq .bypass_actors`.

## Réglages du dépôt

| Réglage                                                  | Valeur                                  | Où                                 |
| -------------------------------------------------------- | --------------------------------------- | ---------------------------------- |
| Merge                                                    | merge commit seul (ni squash ni rebase) | Settings → General → Pull Requests |
| Allow auto-merge                                         | oui                                     | Settings → General → Pull Requests |
| Automatically delete head branches                       | oui                                     | Settings → General → Pull Requests |
| Workflow permissions (token par défaut)                  | lecture seule                           | Settings → Actions → General       |
| Allow GitHub Actions to create and approve pull requests | non                                     | Settings → Actions → General       |
| Require actions to be pinned to a full-length commit SHA | non, à activer                          | Settings → Actions → General       |

Le dernier réglage ferait refuser par GitHub tout workflow qui reprendrait un tag au lieu d'un SHA : aujourd'hui, seule la relecture du diff l'empêche.

## Pièges connus

- **Renommer un job casse le ruleset.** Un check obligatoire se reconnaît à son nom exact. Après un changement de `name:` dans `validate-pull-requests.yml`, mettre à jour le ruleset, sinon chaque PR attend un check qui ne viendra jamais.
- **Le badge VICE et le ruleset.** Sur un push sur `main`, le job `VICE Security Audit and badge` écrit `.github/vice-badge.json` directement sur `main`, par l'API Contents, avec le `GITHUB_TOKEN`. Le ruleset exige une pull request et des checks pour toute écriture sur `main` : cette écriture sera refusée et le job échouera. À trancher : désactiver le badge (`update-badge: 'false'` dans `vice-security.yml`), ou publier le badge ailleurs que sur `main`.
- **La revue Claude d'une PR qui modifie ses workflows.** `claude-code-review.yml` et `claude.yml` ne tournent que si leur fichier est identique à celui de `main`. Une PR qui les modifie n'a pas de revue Claude : il faut une revue humaine ou un `/code-review` local.
- **Les forks.** Les secrets ne sont pas transmis aux workflows d'une PR venue d'un fork : la revue Claude n'y tourne pas, et l'envoi SARIF de VICE peut échouer.
