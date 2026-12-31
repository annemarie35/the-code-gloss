# Modern Web Guidance — lire un guide avec `retrieve`

> Écrit le 9 décembre 2026 d'après la version 1.0.4 : le `SKILL.md` du plugin, la lecture du CLI faite pour #210, et la sortie réelle du troisième essai de #207 (`plans/done/018_modern-web-guidance.md`).

## À quoi ça sert

`retrieve` renvoie le texte complet d'un ou plusieurs guides, en Markdown, à partir des `id` trouvés par `search` ([modern-web-guidance-search](modern-web-guidance-search.md)). C'est dans ce texte que se trouvent les règles, le code d'exemple et les replis.

```
search "<requête>" ─▶ id ─▶ retrieve "<id>,<id>" ─▶ guides ─▶ points marqués dans le plan
```

## La commande

Depuis la racine du dépôt, un guide :

```bash
npx -y modern-web-guidance@1.0.4 retrieve "dialog" --telemetry=false
```

Plusieurs guides en une fois, séparés par des virgules, sans espace :

```bash
npx -y modern-web-guidance@1.0.4 retrieve "dialog,platform-controls-dismiss-dialog" --telemetry=false
```

## Quels guides demander

- **Les guides de cas d'usage** qui correspondent au besoin, d'après les `description` de `search`.
- **Le guide de discipline** qui s'applique : `html`, `css`, `js`, `forms`, `accessibility`, `color`, `performance` ou `security`. Il donne les règles générales que le guide de cas d'usage suppose.
- **Les guides cités par un guide** : un guide renvoie à d'autres sous la forme `` `prevent-page-scroll-under-modal-dialog` (via `npx -y modern-web-guidance@latest retrieve "…"`) ``. Ne les demander que s'ils touchent au besoin.

## Lire le résultat

Chaque guide arrive précédé d'une ligne `--- Guide for <id> ---`. Le début réel du guide `dialog` :

````markdown
--- Guide for dialog ---

# Dialog

## Overview

Use the native `<dialog>` element for modal and non-modal dialogs. It provides the accessibility semantics,
focus handling, top-layer rendering and `Esc` handling that custom overlays have to rebuild by hand.

## Choose the overlay type

Pick the first rule that matches. If unsure, use Rule 1.

### Rule 1: The overlay interrupts the user and blocks the page (default)

…

```html
<button type="button" command="show-modal" commandfor="confirm">Delete</button> …
```

- **DON'T** add `role="dialog"`, `aria-modal`, a focus trap, `inert` toggling or an `Esc` handler.
````

Un guide se lit comme une liste de règles : un arbre de choix (« Pick the first rule that matches »), des **DO** et **DON'T**, du HTML, CSS et JavaScript sans framework, et des replis pour les navigateurs qui n'ont pas la fonctionnalité.

**Sortie longue** : au-delà de 9,5 Ko, le CLI écrit la sortie dans un fichier `mwg-guide-*.md` du dossier temporaire et en donne le chemin. Le lire en entier, morceau par morceau s'il le faut : la fin d'un guide porte souvent les replis.

## Passer du guide au plan

Un guide propose, il ne décide pas. Avant d'en tirer un point du plan :

1. **Confronter aux navigateurs pris en charge** : Safari 16 et Chrome 110. Les guides visent par défaut ce qui est « Baseline Widely available », parfois plus récent. Exemple : le guide `dialog` ouvre la modale avec `command="show-modal"` et `commandfor`, des commandes déclaratives bien plus récentes que Safari 16 ; le troisième essai de #207 les a écartées pour `showModal()`.
2. **Confronter aux règles du projet** : `ARCHITECTURE.md`, la CSP de `next.config.ts`, les conventions de test. Un guide qui les contredit se discute dans le plan.
3. **Adapter à React** : les guides sont écrits sans framework. Garder la fonctionnalité de la plateforme (un `<dialog>` reste un `<dialog>`), pas forcément la forme de l'exemple.
4. **Marquer le point** dans le plan avec `(Modern Web Guidance : <id du guide>)`, et nommer le guide dont un point s'écarte. Je choisis ensuite les points qui s'appliquent.

## Dans code-gloss

- **La télémétrie** : `.mwgrc` la refuse depuis la racine du dépôt ; `--telemetry=false` sur chaque commande couvre les autres cas. Active, elle envoie l'identifiant du guide lu.
- **Ce que la commande écrit** : rien dans le dépôt ; seulement le fichier `mwg-guide-*.md` du dossier temporaire pour une sortie longue.
- **Le sandbox de Claude Code** : préfixer avec `NPM_CONFIG_CACHE=$TMPDIR/npm-cache`, sans changer de dossier.
- **L'autorisation** : `retrieve` fait partie des deux commandes que `CLAUDE.md` permet d'autoriser en bloc, avec `search`, dans la version épinglée (`@1.0.4`, pas le `@latest` des renvois entre guides) et avec `--telemetry=false`.
- **Une copie hors ligne** existe dans le plugin installé, sans réseau ni télémétrie, figée à la version du plugin, qui peut différer de la version épinglée du CLI : `~/.claude/plugins/cache/googlechrome/modern-web-guidance/<version>/skills/modern-web-guidance/guides/<catégorie>/<id>.md`, par exemple `guides/ui-components/dialog.md`.

## Liens

- Commande précédente : [modern-web-guidance-search](modern-web-guidance-search.md)
- Parcourir le code existant : [modern-web-guidance-legacy-scan](modern-web-guidance-legacy-scan.md)
- Plan de l'essai : `plans/done/018_modern-web-guidance.md` (#210)
