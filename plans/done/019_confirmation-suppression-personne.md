# Plan — Confirmer la suppression d'une personne

> Issue [#207](https://github.com/annemarie35/the-code-gloss/issues/207) · branche `fix/confirm-person-deletion`

## Contexte

Sur `/people`, un double-clic sur « Supprimer » peut supprimer deux personnes : la première carte disparaît, la suivante prend sa place sous la souris et reçoit le second clic. Rien ne demande de confirmation, et une suppression ne peut pas être annulée.

Quatre essais de cette issue ont été faits sur des branches jetables (`plans/done/018_modern-web-guidance.md`, étapes 5 à 7). Ce plan reprend ce qu'ils ont montré, sans reprendre leur code.

## Décisions (2026-12-09)

1. **Forme** : un `<dialog>` modal, comme le recommande le guide `dialog` (G1).
2. **Focus après une suppression réussie** : sur le titre « People » (`tabIndex={-1}`), comme proposé.
3. **Points ajoutés par les guides** : G7, G9 et G10 sont retenus.
4. **Code** : réécrit en TDD à partir de ce plan, sans cherry-pick des essais.

## Modern Web Guidance

Skill lancée le 2026-12-09, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt (cache npm temporaire : le sandbox interdit l'écriture dans `~/.npm`).

Recherches (`search`) :

| Besoin                                 | Requête                               | Guides retenus                                                                     |
| -------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------- |
| Confirmation d'une action destructive  | `confirmation modal dialog`           | `dialog`, `platform-controls-dismiss-dialog`, `declarative-dialog-popover-control` |
| Bouton inactif pendant l'envoi         | `accessible disabled button`          | `accessibility`, `html`                                                            |
| Focus après la disparition d'une carte | `manage focus after removing element` | `accessibility`, `html`                                                            |
| Annonce de l'erreur                    | `announce error message alert`        | `accessibility` (les autres guides portent sur les champs de formulaire)           |
| Double-clic                            | `prevent double click submit`         | aucun guide ne correspond                                                          |

Guides lus (`retrieve`) : `dialog`, `platform-controls-dismiss-dialog`, `declarative-dialog-popover-control`, `accessibility`, `html`.

### Ce que conseillent les guides

La colonne « Plan » dit ce que ce plan en fait, après les décisions.

| #   | Conseil du guide                                                                                                                                                             | Guide                                          | Plan                                                                                                                                                                                             |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G1  | Une confirmation d'action destructive est un `<dialog>` **modal** (règle 1, le cas par défaut)                                                                               | `dialog`                                       | **Appliqué** (décision 1)                                                                                                                                                                        |
| G2  | La confirmation ne doit pas déplacer de bouton sous le pointeur : le bouton destructif apparaît là où rien ne bouge, pour qu'un second clic au même endroit ne détruise rien | `dialog`                                       | **Appliqué** : la modale s'ouvre au centre, loin du bouton « Supprimer » de la carte ; « Annuler » vient en premier                                                                              |
| G3  | `autofocus` sur l'action sûre (« Annuler ») d'une confirmation destructive                                                                                                   | `dialog`                                       | **Appliqué autrement** : React n'écrit pas l'attribut `autofocus` (il appelle `focus()` au montage, quand la modale est encore fermée), donc `focus()` sur « Annuler » juste après `showModal()` |
| G4  | `aria-disabled="true"` garde le focus là où `disabled` le perd, mais il faut alors bloquer soi-même clics et clavier                                                         | `accessibility`                                | **Appliqué** : `aria-disabled` sur les deux boutons pendant l'envoi, et leurs clics sont ignorés                                                                                                 |
| G5  | Une erreur d'API est critique : `role="alert"` (`assertive`)                                                                                                                 | `accessibility`                                | **Appliqué** : l'échec s'affiche en `role="alert"` dans la modale                                                                                                                                |
| G6  | Quand l'élément qui a le focus disparaît, déplacer le focus vers **un élément voisin logique** ou rendre le focus au bouton déclencheur                                      | `html`                                         | **S'en écarte en partie** (décision 2) : le titre « People » (`tabIndex={-1}`, motif que cite le guide `accessibility` pour la cible d'un lien d'évitement), pas la carte voisine                |
| G7  | Deux contrôles aux effets différents ne partagent pas le même nom accessible dans une même vue ; le nom contient le texte visible                                            | `accessibility`                                | **Appliqué** (décision 3) : `Annuler la suppression de X`, `Supprimer définitivement X`, comme `Supprimer X` aujourd'hui                                                                         |
| G8  | Pas de gestionnaire clavier sur un élément natif pour Entrée et Espace                                                                                                       | `accessibility`                                | **Appliqué** : de vrais `<button>`, aucun gestionnaire clavier                                                                                                                                   |
| G9  | Cible d'au moins 24 × 24 px                                                                                                                                                  | `accessibility`                                | **Appliqué** (décision 3) : `min-h-6 min-w-6` et du padding sur les trois boutons, mesuré dans Playwright (jsdom ne calcule pas de mise en page)                                                 |
| G10 | Tester au clavier seul, et lancer un contrôle automatique (axe, Lighthouse)                                                                                                  | `accessibility`                                | **Appliqué** (décision 3) à l'étape 6                                                                                                                                                            |
| D1  | Ouvrir avec `command="show-modal"` / `commandfor`, sinon `showModal()`                                                                                                       | `dialog`, `declarative-dialog-popover-control` | **S'en écarte** : `command` date de Safari 26.2, hors de Safari 16. `showModal()` par une ref (Safari 15.4), sans le polyfill `invokers-polyfill`                                                |
| D2  | Ni `role="dialog"`, ni `aria-modal`, ni piège à focus, ni gestionnaire d'Échap : le navigateur les fournit                                                                   | `dialog`, `accessibility`                      | **Appliqué**. Seule exception : un `cancel` empêché pendant l'envoi, pour que la modale ne se ferme pas sur une réponse attendue (le guide prévient qu'un second Échap peut passer outre)        |
| D3  | Nommer le dialogue par `aria-labelledby` vers son titre, un `<h1>`                                                                                                           | `dialog`, `accessibility`                      | **Appliqué** : `<h1>` « Supprimer X ? », et `aria-describedby` vers « Cette action est définitive. »                                                                                             |
| D4  | Fermer par `<form method="dialog">` (ou `command="close"`), lire puis remettre à `''` le `returnValue`                                                                       | `dialog`                                       | **S'en écarte** : « Supprimer définitivement » ne doit pas fermer la modale avant la réponse, et `command` est hors de Safari 16 ; « Annuler » appelle `close()`, aucun `returnValue` à lire     |
| D5  | `closedby` en amélioration progressive seulement (absent de Safari)                                                                                                          | `dialog`, `platform-controls-dismiss-dialog`   | **Appliqué** : pas de `closedby`, Échap ferme déjà une modale partout ; pas de fermeture au clic dehors, qui ferait perdre la confirmation sur un clic de trop                                   |
| D6  | `overscroll-behavior: contain` sur `dialog:modal` et `::backdrop` (avec `overflow: hidden`), jamais `overflow: hidden` sur `body`                                            | `dialog`                                       | **Appliqué** dans `globals.css`, en amélioration progressive                                                                                                                                     |
| D7  | Ne pas écrire de code pour rendre le focus à la fermeture                                                                                                                    | `dialog`                                       | **Appliqué** pour « Annuler » et Échap ; après une suppression réussie le bouton déclencheur disparaît, d'où G6                                                                                  |
| D8  | Pas d'annonce dans un contenu rendu inerte par la modale                                                                                                                     | `accessibility`                                | **Appliqué** : l'erreur s'affiche dans la modale, pas dans la carte                                                                                                                              |

Choix du projet, qu'aucun guide ne traite : « Supprimer définitivement » ignore un clic qui appartient à un double-clic (`event.detail > 1`).

## Conception

`PersonDeletion` (`src/components/person-deletion.tsx`) remplace le bouton de la carte :

- « Supprimer » (`Supprimer X`) ouvre la modale avec `showModal()` (D1), sauf si elle est déjà ouverte ; il n'envoie rien.
- La modale : `<h1>` « Supprimer X ? » (D3), « Cette action est définitive. », puis « Annuler » (focus à l'ouverture, G3) et « Supprimer définitivement » (G7).
- « Supprimer définitivement » appelle `onConfirm()`, qui renvoie le message d'erreur ou `null`. Pendant l'envoi : `aria-disabled` sur les deux boutons, clics ignorés, Échap sans effet (G4, D2).
- Échec : la modale reste ouverte, l'erreur s'affiche en `role="alert"` (G5, D8), le focus reste sur « Supprimer définitivement » pour réessayer. Un nouvel essai, ou une réouverture, efface l'erreur.
- Réussite : `close()` puis `onDeleted()`, que `PeopleGrid` utilise pour mettre le focus sur le titre « People » (G6).
- `PersonDeletion` garde l'état de l'envoi et l'erreur : la page n'a plus besoin de `deletingIds` ni de `deletionErrors`, son `handleDelete` renvoie l'erreur.
- jsdom n'a ni `showModal()` ni `close()` : `setup-tests.ts` les simule (attribut `open`, évènement `close`). L'inertie de la page, Échap et le retour du focus sont vérifiés dans Playwright.

## Étapes (TDD : test rouge → code → vert)

- [x] 1. **`PersonDeletion`** et `__tests__/src/components/person-deletion.test.tsx` : rien n'est envoyé à l'ouverture, modale nommée et décrite (D3), focus sur « Annuler » (G3), noms accessibles (G7), annulation, double-clic sur « Supprimer » sans envoi, clic de double-clic ignoré sur « Supprimer définitivement », `aria-disabled` et clics ignorés pendant l'envoi (G4), erreur en `role="alert"` puis nouvel essai (G5), fermeture et `onDeleted` après une réussite ; simulation de `showModal()` dans `setup-tests.ts` ; styles D6 et cibles de 24 px (G9)
- [x] 2. **`PeopleGrid`** utilise `PersonDeletion` à la place du bouton ; ses tests, ceux de `PeopleList` et de la page `/people` passent au parcours en deux temps ; la page perd `deletingIds` et `deletionErrors`
- [x] 3. **Focus après une suppression réussie** sur le titre « People » (G6) : test de la page, puis le code ; `PeopleList` garde la grille et son titre quand la liste lue est vide, sinon supprimer la dernière personne faisait disparaître le titre qui devait recevoir le focus
- [x] 4. **Playwright** (`integration-tests/read-people.spec.ts`) :
    - adapter les deux tests qui cliquent sur « Supprimer » ;
    - annulation par le bouton et par Échap, focus rendu à « Supprimer » (D7) ;
    - page inerte derrière la modale ;
    - double-clic sur « Supprimer », sur « Supprimer définitivement » ;
    - nouvel essai après un refus ;
    - deux clics au même endroit sur deux cartes de même hauteur ;
    - focus sur « People » après une suppression (G6) ;
    - cibles d'au moins 24 × 24 px (G9) ;
    - vérifier que les tests de double-clic échouent sur l'ancien code
- [x] 5. **Navigateurs** : rien au-delà de Safari 16 et Chrome 110 (`showModal()` et `close()`, `useId`, `aria-disabled:` de Tailwind, `event.detail`) ; pas de `command` (D1) ni de `closedby` (D5), `overscroll-behavior` en amélioration progressive (D6) ; vérifié dans le CSS compilé :
    - `backdrop:bg-black/50` passait par `color-mix(in oklab, var(--color-black) 50%, transparent)` sous `@supports (color: color-mix(…))` : Safari 16.2 à 17.3 et Chrome 111 à 121 ont `color-mix()` mais ne transmettent pas les variables de `:root` à `::backdrop` (Safari 17.4, Chrome 122), donc fond transparent ; remplacé par `backdrop:bg-[#00000080]`, qui compile sans variable
    - `showModal()`, `close()`, l'évènement `cancel` et `:modal` : Safari 15.4 et Chrome 105 au plus tard ; `[aria-disabled=true]`, `event.detail`, `focus()` sur un titre en `tabIndex={-1}` : partout
    - hors périmètre : Tailwind v4 lui-même vise Safari 16.4 et Chrome 111 (`@property`, `color-mix()`), pour tout le site
- [x] 6. **Vérifications** : `npm run test`, `npm run type-check`, `npm run lint`, `npm run test:integration`, puis `/verify` dans le vrai navigateur ; parcours au clavier seul et audit axe ou Lighthouse de `/people` (G10)
    - [x] `npm run test` (916), `type-check`, `lint`, `test:integration` (28) ; hors sandbox, qui interdit d'écouter un port local
    - [x] parcours au clavier seul, dans Playwright et dans le vrai navigateur
    - [x] audit axe ponctuel de `/people` : aucune violation avec la modale ouverte ni avec l'erreur ; contraste du bouton « Supprimer » corrigé à l'étape 1 (`text-red-700`) ; restent `<title>`, `lang`, `main` et landmarks, communs à tout le site, hors périmètre
    - [x] `/verify` sur le serveur dev, dans Chromium et dans WebKit (Playwright) : ouverture, Annuler, Échap, double-clics, refus puis nouvel essai, réussite, rechargement. Au clavier, même comportement dans les deux. À la souris, WebKit, comme Safari, ne donne pas le focus à un bouton cliqué : après « Annuler » le focus revient au `body` et non à « Supprimer », et après un refus il est sur la modale et non sur « Supprimer définitivement » ; l'erreur reste annoncée (`role="alert"`). Comportement de la plateforme, laissé tel quel (D7)
    - [x] essai dans un vrai Safari 16, le 2026-12-09 : rien à signaler
- [x] 7. **PR** qui ferme #207 : [#216](https://github.com/annemarie35/the-code-gloss/pull/216) ; branches locales `trial/207-*` supprimées (772c9fd, 79e436a, b2eb999, 45122c9)
- [x] 8. **Exception de `onConfirm`** (relecture de la PR, 2026-12-10) : une exception laissait `sending` à `true`, si bien que « Annuler » et Échap ne faisaient plus rien et que la page restait inerte jusqu'au rechargement. `PersonDeletion` l'attrape, affiche « Une erreur est survenue dans la suppression d'une personne » et rend les boutons actifs. Deux tests du composant, et un essai dans Chromium avec un `throw` temporaire dans `handleDelete`
- [x] 9. **Modale fermée pendant l'envoi** (relecture de la PR, 2026-12-10) : dans Chrome 120 et suivants, un second Échap donne un `cancel` non annulable et ferme la modale malgré `preventCloseWhileSending`. La réouverture sur un échec n'avait aucun test : un test du composant ferme la modale pendant l'envoi, répond un refus et vérifie que la modale se rouvre avec l'erreur. Il échoue sans la réouverture

## Hors périmètre

- Annuler une suppression après coup (corbeille, « Annuler » temporaire) : demanderait une suppression différée côté serveur.
- La même confirmation pour les gloses et les flux : une issue par écran si le besoin existe.
