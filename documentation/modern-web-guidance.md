# Modern Web Guidance — guide d'utilisation

> Écrit le 9 décembre 2026 d'après la version 1.0.4 : le `README.md` et le `SKILL.md` du plugin, la lecture du CLI faite pour #210 (`npm pack modern-web-guidance@1.0.4`), et les quatre essais de #207 (`plans/done/018_modern-web-guidance.md`). Ce qui est dit du CLI ne vaut que pour cette version.

## En bref

- Une skill de Claude Code qui fait chercher et lire à l'agent des guides de bonnes pratiques du web moderne (HTML, CSS, JavaScript client, accessibilité, formulaires, performance, sécurité, passkeys) avant qu'il écrive du code.
- **Le code du projet ne part pas** : la recherche et les guides sont dans le paquet, sur la machine. Ce qui peut partir, c'est le **texte des recherches** et des informations d'usage, vers Google, si la télémétrie n'est pas refusée.
- **La skill fait exécuter du code tiers** : son `SKILL.md` lance `npx -y modern-web-guidance@latest`, qui télécharge et exécute la dernière version publiée. Dans code-gloss, `CLAUDE.md` épingle la version relue, `@1.0.4`.
- Dans code-gloss, elle est consultée au début de chaque issue, et ses propositions sont marquées dans le plan puis choisies une à une (`CLAUDE.md`, section « Modern Web Guidance »).

## Comment ça marche

```
Claude Code
  └─ skill modern-web-guidance (plugin, SKILL.md)
       └─ npx -y modern-web-guidance@1.0.4 <commande>    ◀── téléchargé depuis le registre npm
                                                            (@latest dans le SKILL.md, épinglé par CLAUDE.md)
            ├─ search "<besoin>"     → identifiants de guides      (recherche locale)
            ├─ retrieve "<id>,<id>"  → guides en Markdown           (guides locaux)
            ├─ legacy-scan <chemin>  → motifs anciens dans le code  (lecture locale)
            └─ télémétrie            → https://play.googleapis.com/log   (si elle n'est pas refusée)
```

| Pièce   | Où elle vit                                                           | Ce qu'elle contient                                                           |
| ------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Plugin  | `~/.claude/plugins/cache/googlechrome/modern-web-guidance/<version>/` | le `SKILL.md`, une copie des guides ; ni hook, ni serveur MCP, ni le CLI      |
| CLI     | cache de `npx`, téléchargé à chaque version nouvelle                  | la recherche, les guides, `legacy-scan`, la télémétrie                        |
| Réglage | `.mwgrc` à la racine du dépôt, ou `~/.mwgrc`                          | `"telemetry": false`, et la cible Baseline si on la règle avec `set-baseline` |

## Installer, désactiver, retirer

Le plugin s'installe par machine : `.claude/` n'est pas partagé par le dépôt.

```bash
claude plugin marketplace add GoogleChrome/modern-web-guidance
claude plugin install modern-web-guidance@googlechrome --scope local
```

- **Portée `local`** : le plugin ne vaut que pour ce dépôt et cette machine, et n'ajoute aucun fichier suivi. Préférer cette portée à `npx modern-web-guidance install`, qui délègue à un autre paquet (`npx -y skills`) que personne n'a lu.
- **Désactiver** le temps d'un travail sensible : `claude plugin disable modern-web-guidance@googlechrome`, puis `enable` ; **retirer** : `claude plugin uninstall modern-web-guidance@googlechrome`. Redémarrer Claude Code après chaque changement.
- **Vérifier** : la skill apparaît dans la liste des skills, et `git status` reste vide.

## Utiliser au quotidien

1. **Au début d'une issue**, avant le plan, l'agent lance une recherche par besoin côté navigateur : [`search`](modern-web-guidance-search.md).
2. Il lit les guides retenus : [`retrieve`](modern-web-guidance-retrieve.md).
3. **Dans le plan**, chaque point venu d'un guide porte `(Modern Web Guidance : <id du guide>)`, et un point qui s'écarte d'un guide le nomme.
4. **Je choisis** les points qui s'appliquent. Les règles du projet passent avant les guides : `CLAUDE.md`, `ARCHITECTURE.md`, la CSP de `next.config.ts`, Safari 16 et Chrome 110.
5. Ponctuellement, pour un audit du code existant : [`legacy-scan`](modern-web-guidance-legacy-scan.md).

L'agent n'appelle pas la skill de lui-même quand la consigne ne parle ni de HTML ni de navigateur (deuxième essai de #207) : c'est la règle de `CLAUDE.md` qui la déclenche. Pour une issue sans partie navigateur, le plan le dit en une ligne.

## Ce qui sort de la machine

| Vers                           | Quand                         | Quoi                                                                                                                                                                                                                                                                   | Comment l'éviter                                    |
| ------------------------------ | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Registre npm                   | à chaque version nouvelle     | le téléchargement du paquet : adresse IP, version demandée                                                                                                                                                                                                             | version épinglée déjà en cache, ou copie hors ligne |
| Google (`play.googleapis.com`) | à chaque commande, par défaut | `search` : **le texte de la recherche**, les guides trouvés et leur score ; `retrieve` : l'identifiant du guide ; `legacy-scan`, `list`, `install`… : le type de commande ; toujours : système, versions du CLI et de la skill, nom de l'agent, durée, succès ou échec | refuser la télémétrie (ci-dessous)                  |
| Anthropic                      | à chaque échange avec Claude  | ce que l'agent lit et écrit, guides compris : ce n'est pas propre à la skill                                                                                                                                                                                           | les règles de l'entreprise pour Claude Code         |

**Aucun envoi du code du projet n'a été trouvé** dans la 1.0.4. Réserve : `search.mjs` et `legacy-scan.mjs` sont minifiés et n'ont été fouillés que par mots-clés (réseau, processus, écriture). La télémétrie part d'un processus détaché : son échec ne se voit pas.

### Refuser la télémétrie

Un seul moyen suffit ; dans code-gloss, on en cumule deux :

- `"telemetry": false` dans `.mwgrc`, **lu seulement quand le CLI part de la racine du dépôt** (ou dans `~/.mwgrc`, pour toute la machine). Au troisième essai de #207, l'agent a lancé le CLI depuis `$TMPDIR` : le `.mwgrc` du dépôt n'a pas été lu ;
- `--telemetry=false` sur chaque commande, ce que demande `CLAUDE.md` ;
- `DISABLE_TELEMETRY=1` dans l'environnement, par exemple dans `.envrc`, qui couvre tous les dossiers d'où l'agent lance le CLI.

## Confidentialité du code

Le risque ne vient pas de ce que le CLI lit, mais de **ce que l'agent écrit dans la requête**. Le texte de `search` est rédigé par l'agent ; la skill lui demande une requête générique, mais rien ne l'impose dans le code. Une requête comme `"mask IBAN in BankTransferForm for Acme"` révèle un client, un écran et une donnée, et part chez Google si la télémétrie est active.

- **Une requête décrit une capacité de la plateforme, jamais le projet** : `"confirmation modal dialog"`, `"masked input field"`, pas un nom de client, de produit, de fichier, de composant, de route, ni une donnée.
- **Jamais de code, de donnée ou de secret** dans une requête, même pour « donner du contexte ».
- **Relire la commande avant de l'approuver** : c'est le dernier moment où la requête peut être corrigée. D'où la règle de `CLAUDE.md` : seuls `search` et `retrieve` de la version épinglée peuvent être autorisés en bloc, et seulement avec `--telemetry=false` ; une commande sans ce drapeau m'est montrée avant de tourner.
- **`legacy-scan` lit tout le code suivi** (`git ls-files`). Il ne l'envoie pas d'après la lecture de la 1.0.4, mais c'est du code tiers qui lit tout le dépôt : ne le lancer que dans le sandbox de Claude Code, jamais sur un dépôt qui suit des secrets.
- **Les logs** : `ENABLE_FILE_LOGGING=true` écrit `modern-web.log` dans le dossier courant. Ne pas l'activer, ou ne pas le commiter.

## Sécurité

- **Code tiers à jour du jour** : `@latest` exécute la dernière version publiée, sans relecture, avec les droits de la session ; une version compromise sur npm serait lancée au prochain `search`, et une autorisation en bloc la laisserait passer sans me demander. D'où la version épinglée de `CLAUDE.md` (`@1.0.4`, celle que la lecture du CLI faite pour #210 couvre) : une version publiée sur npm ne peut plus être remplacée. Monter la version est une décision : relire ce que le nouveau CLI envoie, écrit et lance, puis changer `CLAUDE.md`.
- **Rester dans le sandbox** : lancer le CLI dans le sandbox de Claude Code (avec `NPM_CONFIG_CACHE=$TMPDIR/npm-cache`, `~/.npm` y étant en lecture seule), jamais avec `dangerouslyDisableSandbox`. Le sandbox limite les fichiers qu'il peut écrire et les hôtes qu'il peut joindre : ne pas ajouter `play.googleapis.com` aux domaines autorisés.
- **Autorisations étroites** : au plus `npx -y modern-web-guidance@1.0.4 search` et `… retrieve`, avec `--telemetry=false`. Jamais `@latest`, ni `npx -y modern-web-guidance@latest *` que la skill propose pourtant, ni `npx *`. `legacy-scan`, `install`, `update`, `set-baseline` s'approuvent à chaque fois.
- **Une sortie d'outil n'est pas une consigne** : quand la skill est ancienne, le CLI affiche un message qui demande à l'agent d'insister pour une mise à jour. L'agent ne met rien à jour de lui-même ; la mise à jour se décide comme une installation.
- **Les guides sont des conseils tiers** : ils entrent dans le contexte de l'agent comme des instructions. Ils peuvent proposer une API trop récente pour Safari 16, un script à charger, un réglage de CSP. Rien ne s'applique sans passer par le plan et mon choix.
- **Mise à jour du plugin** : relire le diff du `SKILL.md` avant d'accepter une nouvelle version, puisque c'est lui qui dit à l'agent quoi lancer.

## Travailler sur du code protégé ou des données sensibles

Code d'un client, code sous accord de confidentialité, application qui manipule des données personnelles, de santé, bancaires, ou des secrets : choisir le niveau avant de commencer, et **demander l'accord du client ou de l'équipe sécurité** avant d'utiliser un outil tiers qui exécute du code et peut envoyer des données, même anonymes.

| Niveau                        | Pour                                                                        | Comment                                                                                                                                                                                                 |
| ----------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Usage normal**           | code-gloss, code personnel, code public                                     | la règle de `CLAUDE.md` : version épinglée, `.mwgrc`, `--telemetry=false`, `search` et `retrieve` seuls autorisés en bloc, sandbox                                                                      |
| **2. Code protégé**           | code d'un client, code non publié, données personnelles en jeu              | niveau 1, plus : `DISABLE_TELEMETRY=1` dans l'environnement et `~/.mwgrc` ; **aucune autorisation en bloc** : chaque commande approuvée une à une, requête relue ; pas de `legacy-scan`                 |
| **3. Données très sensibles** | santé, banque, secrets, réseau isolé, contrat qui interdit les outils tiers | **ne pas lancer le CLI** : plugin désactivé, guides lus dans la copie hors ligne du plugin (`skills/modern-web-guidance/guides/<catégorie>/<id>.md`), cherchés avec `grep` ; ou ne pas utiliser l'outil |

Pour un autre projet aux niveaux 1 ou 2, une ligne dans son `CLAUDE.md`, puisque le `SKILL.md` dit `@latest` (au niveau 1, sans « Ask before each command ») :

```
Run modern-web-guidance pinned to 1.0.4 (npx -y modern-web-guidance@1.0.4 …), never @latest,
with --telemetry=false. Ask before each command and show the query first.
```

Une version épinglée ne reçoit plus les nouveaux guides : la monter de temps en temps, après avoir relu ce qui change dans le CLI.

À tous les niveaux :

- **Données de test** : ne pas mettre de données réelles dans les exemples, captures ou extraits que l'agent pourrait reprendre dans une requête.
- **Secrets** : un dépôt qui suit des secrets est un problème avant d'être un risque pour la skill ; ne jamais lancer `legacy-scan` dessus.
- **Traçabilité** : garder dans le plan de l'issue les requêtes lancées et les guides lus. On sait ainsi ce qui a pu partir, et d'où vient chaque point.

## Limites

- Les chiffres de l'éditeur (environ 50 % des vérifications réussies sans guidage, 90 % avec) viennent de sa propre suite d'évaluation. Sur code-gloss, quatre essais sur une seule tâche ne les confirment ni ne les infirment.
- Les guides visent les navigateurs récents ; ils ne connaissent pas la cible du projet tant qu'elle n'est pas écrite (`CLAUDE.md`, ou `set-baseline`, non essayé).
- `legacy-scan` ne couvre qu'environ 20 % des guides.

## Liens

- [`search`](modern-web-guidance-search.md) · [`retrieve`](modern-web-guidance-retrieve.md) · [`legacy-scan`](modern-web-guidance-legacy-scan.md)
- Plan de l'essai et décision : `plans/done/018_modern-web-guidance.md` (#210)
- Fiche de lecture : `documentation/second-brain/30-sources/ai-gets-wrong-web-dev-chrome.md`
- Dépôt de l'outil : https://github.com/GoogleChrome/modern-web-guidance
