# Modern Web Guidance — trouver un guide avec `search`

> Écrit le 9 décembre 2026 d'après la version 1.0.4 : le `SKILL.md` du plugin, la lecture du CLI faite pour #210, et la sortie réelle du troisième essai de #207 (`plans/done/018_modern-web-guidance.md`).

## À quoi ça sert

`search` part d'un besoin et renvoie les guides qui y répondent, sous forme d'identifiants à passer ensuite à `retrieve` ([modern-web-guidance-retrieve](modern-web-guidance-retrieve.md)). C'est la première commande du travail sur une issue : la règle « Modern Web Guidance » de `CLAUDE.md` la fait lancer avant d'écrire le plan.

```
besoin ─▶ search "<requête>" ─▶ [{ id, description }, …] ─▶ retrieve "<id>,<id>" ─▶ guides en Markdown
```

Pour partir du code existant plutôt que d'un besoin, c'est `legacy-scan` ([modern-web-guidance-legacy-scan](modern-web-guidance-legacy-scan.md)).

## Quand la lancer

- **Pour tout besoin côté navigateur** : HTML, CSS, JavaScript client, accessibilité, formulaires, dialogs, performance (LCP, INP, CLS), sécurité côté client, passkeys.
- **Pas pour le reste** : la skill dit de ne pas s'en servir pour les routes d'API, le SQL, Docker, la CI, la configuration des outils ou les tests. Pour une issue sans partie navigateur, le plan le dit en une ligne et s'arrête là.

## La commande

Depuis la racine du dépôt :

```bash
npx -y modern-web-guidance@1.0.4 search "confirmation modal dialog" --telemetry=false
```

La version est épinglée par `CLAUDE.md` : le `SKILL.md` écrit `@latest`, l'agent le remplace par `@1.0.4`. Quand la skill la lance, elle ajoute aussi `--skill-version <version>`, qui permet au CLI de signaler une skill trop ancienne.

## Écrire la requête

La qualité des résultats tient à la requête. Les règles de la skill :

- **2 à 5 mots, en anglais**, sous la forme « verbe + objet de l'interface », avec le nom de la fonctionnalité HTML, CSS ou JS quand on le connaît.
- **Un seul besoin par requête** : `"responsive table dark mode"` se coupe en deux recherches.
- **Pas de nom de framework, de produit ni de fichier** : ni `React`, ni `Tailwind`, ni `people-form`, ni `code-gloss`. Ils brouillent la recherche et, la télémétrie active, ils partiraient chez Google.
- **Nommer le composant implicite** : « supprimer avec confirmation » se cherche `"confirmation modal dialog"` ou `"confirm dialog"`, pas `"confirm destructive action"` ; « choisir une date » se cherche `"date picker input"`.

| À éviter                                        | Pourquoi                 | Plutôt                                               |
| ----------------------------------------------- | ------------------------ | ---------------------------------------------------- |
| `"dialog"`                                      | trop court               | `"light dismiss dialog"`                             |
| `"responsive table dark mode"`                  | deux besoins             | `"responsive data table"`, puis `"dark mode toggle"` |
| `"close React settings modal on outside click"` | framework et application | `"light dismiss dialog"`                             |
| `"delete a person on /people"`                  | intention métier         | `"confirmation modal dialog"`                        |

## Lire le résultat

La commande renvoie du JSON : une liste de `{ "id", "description" }`, du plus pertinent au moins pertinent. Le début de la sortie réelle de `"confirmation modal dialog"` :

```json
[
    {
        "id": "dialog",
        "description": "Build a modal or non-modal dialog component that is accessible, manages focus appropriately, and can be dismissed the way users expect on each platform."
    },
    {
        "id": "declarative-dialog-popover-control",
        "description": "Toggle the visibility of a dialog or popover from a button without writing JavaScript."
    },
    {
        "id": "platform-controls-dismiss-dialog",
        "description": "Create a modal dialog that can be closed via standard platform-specific user actions, such as pressing the `Esc` key on desktop platforms, ..."
    },
    {
        "id": "html",
        "description": "Action-oriented guidelines for modern HTML architecture, semantics, native interactive APIs (Dialog, Popover, Details), focus management, ..."
    },
    {
        "id": "prevent-page-scroll-under-modal-dialog",
        "description": "Prevent the underlying page from scrolling while a modal dialog is open."
    }
]
```

Choisir d'après les `description`, pas d'après le rang :

- **Un guide correspond** : passer directement à `retrieve`, avec son `id`. Ajouter le guide de discipline qui s'applique s'il est dans la liste (`html`, `css`, `js`, `forms`, `accessibility`, `performance`, `security`).
- **Résultat vide ou sans rapport** : reformuler une fois avec le nom concret du composant (`dialog`, `modal`, `popover`, `table`, `form`). Sinon, parcourir le catalogue : `list --categories`, puis `list -c <catégorie>`.
- **Toujours rien** : le sujet n'est pas couvert. Continuer sans guide, et l'écrire dans le plan.

## Dans code-gloss

- **Une recherche par besoin de l'issue**, notée dans le plan avec les `id` retenus.
- **La télémétrie** : `.mwgrc` la refuse, mais seulement quand le CLI part de la racine du dépôt. `--telemetry=false` sur chaque commande couvre le cas où un agent la lance depuis un dossier temporaire, comme au troisième essai. Avec la télémétrie active, `search` envoie le texte de la requête, les guides trouvés et leur score.
- **Le sandbox de Claude Code** : `~/.npm` y est en lecture seule. Préfixer avec `NPM_CONFIG_CACHE=$TMPDIR/npm-cache`, sans changer de dossier.
- **L'autorisation** : `search` fait partie des deux commandes que `CLAUDE.md` permet d'autoriser en bloc, avec `retrieve`, dans la version épinglée et avec `--telemetry=false`. Jamais `@latest`, ni `npx -y modern-web-guidance@latest *`.
- **Les résultats ne décident de rien** : ils mènent à des guides, et les guides à des propositions que le plan marque et que je choisis.

## Liens

- Commande suivante : [modern-web-guidance-retrieve](modern-web-guidance-retrieve.md)
- Plan de l'essai : `plans/done/018_modern-web-guidance.md` (#210)
- Dépôt de l'outil : https://github.com/GoogleChrome/modern-web-guidance
