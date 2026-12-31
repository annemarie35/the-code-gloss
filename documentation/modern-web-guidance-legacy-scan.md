# Modern Web Guidance — chercher les motifs anciens avec `legacy-scan`

> Écrit le 9 décembre 2026 d'après la version 1.0.4 : le `README.md` et le `SKILL.md` du plugin, et la lecture du CLI faite pour #210. La commande n'a pas encore été lancée sur code-gloss : la forme exacte de sa sortie reste à confirmer au premier scan.

## À quoi ça sert

`legacy-scan` parcourt le code et signale les motifs que la plateforme web remplace aujourd'hui : un piège à focus écrit à la main au lieu d'un `<dialog>`, un sanitizer maison au lieu de `setHTML()`, etc. Chaque constat renvoie à un guide de Modern Web Guidance.

C'est l'inverse du travail habituel :

| Commande                 | Point de départ                      | Usage dans code-gloss                                                  |
| ------------------------ | ------------------------------------ | ---------------------------------------------------------------------- |
| `search` puis `retrieve` | un besoin (« confirm dialog »)       | au début de chaque issue, règle « Modern Web Guidance » de `CLAUDE.md` |
| `legacy-scan`            | le code existant, sans besoin précis | ponctuellement, pour un audit ou une issue de modernisation            |

## Ce qu'il couvre, et ce qu'il ne couvre pas

- **Environ 20 % des guides** seulement : ceux qui ont une règle de détection déterministe. Un scan sans constat ne veut pas dire que le code est moderne.
- **Une recherche de motifs, pas une analyse** : un repli volontaire (pour Safari 16 par exemple), un helper partagé entre fichiers ou un code tiers ressortent aussi. Chaque constat est à vérifier.
- **Pas pour une tâche précise** : la skill interdit de le lancer pour ajouter, corriger ou auditer une fonctionnalité ou un composant nommé. Pour `people-form.tsx` (#214), c'est `search` et `retrieve`.

## Avant de lancer

- **Node 22 au moins** : le projet est en 24 (`.nvmrc`).
- **Depuis la racine du dépôt**, où `.mwgrc` refuse la télémétrie, et avec `--telemetry=false` quand même (voir `CLAUDE.md`).
- **Ce qui part chez Google** avec la télémétrie active : le type de commande, sans les chemins ni les résultats. Aucun envoi du code n'a été trouvé à la lecture du CLI, mais `legacy-scan.mjs` est minifié et n'a été fouillé que par mots-clés.
- **Ce qu'il lit** : les fichiers du projet, et la liste de `git ls-files`. Il n'écrit rien dans le dépôt.
- **Réseau** : `npx` télécharge le paquet. Dans le sandbox de Claude Code, `~/.npm` est en lecture seule : préfixer avec `NPM_CONFIG_CACHE=$TMPDIR/npm-cache`, sans changer de dossier.
- **Autorisation** : `CLAUDE.md` n'autorise en bloc que `search` et `retrieve`. `legacy-scan` est donc approuvé à chaque lancement, et toujours avec la version épinglée, `@1.0.4`.

## Lancer le scan

À la main, sur le code qui part dans le navigateur :

```bash
npx -y modern-web-guidance@1.0.4 legacy-scan src --telemetry=false
```

Avec `--json`, pour une sortie à traiter ou à donner à un agent :

```bash
npx -y modern-web-guidance@1.0.4 legacy-scan src --json --telemetry=false
```

Restreindre le chemin limite le bruit : `src/components` et `src/pages` pour l'interface, `src/styles` pour le CSS. `infra/`, `integration-tests/` et `__tests__/` ne partent pas dans le navigateur.

## Lancer le scan avec Claude Code

Le plugin installé (`CLAUDE.md`, section « Modern Web Guidance »), une demande large suffit, sans nommer de composant :

```
Lance legacy-scan de modern-web-guidance sur src/, depuis la racine du dépôt
avec --telemetry=false. Ne modifie rien : vérifie chaque constat et fais-moi
un rapport.
```

La skill suit alors quatre étapes :

1. **Scanner** : `legacy-scan <chemin> --json`. Le `SKILL.md` écrit cette commande avec `@latest` et sans `--telemetry=false` : l'agent remplace `@latest` par `@1.0.4` et ajoute `--telemetry=false`, comme le demande `CLAUDE.md`.
2. **Vérifier** : chaque constat porte une grille `keepWhen` / `dropWhen`. L'agent écarte les faux positifs : replis, helpers partagés, code tiers, ressemblances.
3. **Rapporter** : les constats retenus, en rappelant que le scan ne couvre qu'environ 20 % des guides.
4. **Moderniser**, seulement si on l'a demandé : `retrieve` du guide de chaque constat, remplacement, puis nouveau scan des fichiers modifiés.

## Passer du rapport au code

Ne pas moderniser dans la foulée du scan :

- **Une issue par sujet**, comme #213 et #214, à partir des constats retenus.
- **Au début de l'issue**, la règle de `CLAUDE.md` s'applique : le plan marque chaque point venu d'un guide avec `(Modern Web Guidance : <id du guide>)`, et je choisis ceux qui s'appliquent.
- **Les règles du projet passent avant** : `ARCHITECTURE.md`, la CSP de `next.config.ts`, et les navigateurs pris en charge. Un guide qui propose une API plus récente que Safari 16 ou Chrome 110 demande un repli.
- **Un repli gardé reste signalé** : le scan suivant le retrouvera. Ne pas modifier du code sain pour obtenir zéro constat.

## Liens

- Trouver un guide : [modern-web-guidance-search](modern-web-guidance-search.md)
- Lire un guide : [modern-web-guidance-retrieve](modern-web-guidance-retrieve.md)
- Plan de l'essai : `plans/done/018_modern-web-guidance.md` (#210)
- Fiche de lecture : `documentation/second-brain/30-sources/ai-gets-wrong-web-dev-chrome.md`
- Dépôt de l'outil : https://github.com/GoogleChrome/modern-web-guidance
