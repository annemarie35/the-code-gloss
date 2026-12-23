# Limiter et monitorer la consommation de Claude Code

Suite de l'analyse du 21 décembre (`2026-12-21.md`) : 96 % des jetons étaient des lectures de cache, une seule session de deux heures en a consommé 33,5 M, et ils étaient facturés sur la clé API parce que `ANTHROPIC_API_KEY` était dans l'environnement.

## Plan d'action

### 1. Ne plus payer Claude Code avec la clé de l'application

`.envrc` exporte `ANTHROPIC_API_KEY` pour `/api/ask` et la fiche de révision. direnv la charge dans le shell où `claude` démarre, et Claude Code l'utilise alors à la place de l'abonnement : c'est ce qui a facturé le 21 décembre sur la Console.

- [ ] Garder « Use custom API key » désactivé dans `/config`, et vérifier avec `/status` la méthode d'authentification au début d'une session
- [ ] Pour être sûre, lancer Claude Code sans la variable : `ANTHROPIC_API_KEY= claude`, ou un alias dans `~/.zshrc`
- [ ] Créer une clé dédiée à l'application dans la Console, dans un workspace à part, avec une limite de dépense mensuelle : un débordement de Claude Code ne pourra plus vider le solde de l'application

### 2. Une session par sujet

Chaque appel relit tout le contexte. Le 21 décembre, la session de 10:44 a enchaîné le refactor de `rate-limiter.ts`, la PR, l'issue #211, le débogage de la 404 et des questions sur npm, avec un contexte moyen de 163 000 jetons relu 200 fois.

- [ ] `/clear` entre deux sujets indépendants : après un commit poussé, après une PR ouverte
- [ ] `/compact` quand un même sujet continue mais que le contexte dépasse 100 000 jetons
- [ ] `/context` pour voir ce qui occupe le contexte (fichiers lus, sorties d'outils, MCP)
- [ ] Passer à une nouvelle session plutôt que de poser une question annexe (« ma version de npm est-elle à jour ? ») dans une session déjà chargée

### 3. Choisir le modèle et l'effort selon la tâche

- [ ] Opus pour la conception, les plans et les revues ; Sonnet (`/model sonnet`) pour les tâches mécaniques : commit, push, renommage, mise à jour de `JOURNAL.md`, création d'issue
- [ ] Un effort bas pour les tâches simples

### 4. Limiter ce qui multiplie les appels

- [ ] Les sous-agents repartent chacun d'un contexte neuf : `/code-review` et les agents d'exploration en lancent plusieurs. Les garder pour une revue avant PR, pas après chaque petit commit
- [ ] Le mode auto fait relire les appels d'outils par un classifieur, qui consomme aussi des jetons (probablement une partie des 2,5 M non expliqués du 21 décembre). Pour une longue série de commandes sûres, une liste d'autorisations (`/fewer-permission-prompts`) coûte moins qu'un passage au classifieur à chaque appel
- [ ] Demander des sorties courtes : lire une partie d'un fichier plutôt que tout le fichier, filtrer les logs de tests (`| tail`)

### 5. Garder les fichiers chargés à chaque appel courts

`CLAUDE.md` et `ARCHITECTURE.md` font ensemble environ 30 Ko, soit autour de 8 000 jetons relus à chaque appel. Le cache les rend peu chers, mais ils comptent dans chaque lecture.

- [ ] Déplacer les détails rarement utiles (déploiement Fly, Swagger UI) dans des documents liés, lus à la demande

## Monitorer

| Outil                                            | Ce qu'il montre                                                              | Quand                                  |
| ------------------------------------------------ | ---------------------------------------------------------------------------- | -------------------------------------- |
| Ligne d'état (`~/.claude/statusline-command.sh`) | Contexte de la session en jetons, coût de la session (`cost.total_cost_usd`) | En permanence                          |
| `/context`                                       | Répartition du contexte de la session                                        | Quand la ligne d'état passe à l'orange |
| `/cost`                                          | Coût et durée de la session en cours                                         | Fin de session                         |
| `/status`                                        | Méthode d'authentification : abonnement ou clé API                           | Début de session                       |
| `documentation/usages-costs/usage.py`            | Jetons par session et par jour, à partir des transcripts locaux              | Chaque semaine, ou devant une facture  |
| Console Anthropic, pages Usage et Cost           | Ce qui est réellement facturé sur la clé API, par jour et par clé            | Chaque semaine                         |
| Console Anthropic, limites de workspace          | Plafond de dépense mensuel                                                   | À régler une fois                      |

### Ligne d'état

Elle est déjà configurée, avec ces seuils par défaut :

- contexte : orange à 200 000 jetons, rouge à 400 000
- coût de la session : orange à 5 $, rouge à 15 $

Le 21 décembre, la session la plus chère n'a jamais dépassé l'orange du contexte. Abaisser les seuils dans `~/.zshrc` :

```bash
export STATUSLINE_CTX_WARN=80000
export STATUSLINE_CTX_STUPID=150000
export STATUSLINE_COST_WARN=2
export STATUSLINE_COST_ALERT=5
```

### Script `usage.py`

```bash
python3 -I documentation/usages-costs/usage.py 2026-12-21
```

Il donne, pour un jour à l'heure de Paris, les jetons de chaque session (entrée, sortie, lectures et écritures de cache), son heure, son dossier et son modèle. Il ne voit pas les appels que Claude Code ne note pas dans les transcripts (classifieur du mode auto, compaction, titres) : la Console reste la référence pour la facture.

### Console Anthropic

La Console seule sait ce qui a été facturé. Avec une clé par usage (application, Claude Code s'il en garde une), ses pages Usage et Cost séparent les deux. La recharge automatique (jusqu'à 50 $ sous 10 $) masque une dérive : une limite de dépense par workspace l'arrête.
