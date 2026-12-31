# Plan — Guider les agents de code avec Modern Web Guidance

> Issue [#210](https://github.com/annemarie35/the-code-gloss/issues/210) · branche `chore/modern-web-guidance`

## Contexte

D'après les évaluations publiées par Chrome, un agent de code sans guidage réussit environ la moitié des vérifications sur le web moderne, contre environ 90 % avec [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) (fiche : [ai-gets-wrong-web-dev-chrome](../../documentation/second-brain/30-sources/ai-gets-wrong-web-dev-chrome.md)). Ces chiffres viennent de l'éditeur de l'outil : ce plan vérifie l'apport sur code-gloss avant de l'adopter.

C'est une skill qui demande à l'agent de chercher un guide avant tout travail HTML, CSS ou JavaScript côté navigateur :

```
Claude Code ─▶ skill modern-web-guidance ─▶ npx -y modern-web-guidance@latest search "<besoin>"
                                         ─▶ npx -y modern-web-guidance@latest retrieve "<id>" ─▶ guide en Markdown
```

Rien n'entre dans les dépendances ni dans le code livré au navigateur.

Constaté en lisant le dépôt, npm et le code du CLI le 8 décembre 2026, version 1.0.4 :

| Question de #210     | Réponse                                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| Licence              | Apache-2.0                                                                                                     |
| Version de Node      | 22 au moins, le projet est en 24 (`.nvmrc`)                                                                    |
| Code tiers exécuté   | oui : `@latest` peut lancer une version publiée le jour même                                                   |
| Fichiers ajoutés     | aucun attendu dans le dépôt avec le plugin ; ceux de `npx … install` ne sont pas vérifiés                      |
| Données envoyées     | à Google, par défaut : texte des recherches, guides lus, système, agent ; pas d'envoi du code du projet trouvé |
| Partage par le dépôt | impossible en l'état : `.claude/` est dans `.gitignore`                                                        |

## Guides utiles à code-gloss

| Travail                                    | Guides                                                                                                         |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Confirmer une suppression (#207)           | `dialog`, `declarative-dialog-popover-control`                                                                 |
| `people-form.tsx`, `gloss-terms-form.tsx`  | `forms`, `required-field-feedback`, `validate-input-after-interaction`, `accessible-error-announcement`        |
| [Passkeys](../authentification-passkey.md) | `passkeys`, `passkey-registration`, `passkey-authentication`, `passkey-management`, `passkey-reauthentication` |
| CSP de `next.config.ts`                    | `security`, `trusted-types`                                                                                    |

## Décisions

1. **Plugin Claude Code, en portée `local`**, plutôt que `npx … install`. Il se retire en une commande et ne touche pas aux fichiers suivis. `CLAUDE.md` donne les commandes d'installation, puisque `.claude/` n'est pas partagé.
2. **Lire le code du CLI avant de le lancer** : réseau, fichiers lus et écrits, données envoyées. Un envoi du code du projet arrête le plan.
3. **Approuver les commandes au cas par cas pendant l'essai.** Ensuite, n'autoriser au plus que `search` et `retrieve`, jamais `npx *`.
4. **Les règles du projet passent avant les guides** : `CLAUDE.md`, `ARCHITECTURE.md` et la CSP. Un guide qui les contredit se discute, il ne s'applique pas tout seul.
5. **Essai sur la confirmation de suppression (#207)** plutôt que sur `people-form.tsx` : le besoin est réel, petit, et touche au focus et au clavier, où l'article situe les erreurs des agents. L'essai se fait sur des branches jetables ; le code retenu part dans la PR de #207.
6. **Télémétrie refusée** par un `.mwgrc` commité à la racine (`"telemetry": false`) : le réglage suit le dépôt. `.mwgrc` n'existe que sur la branche `chore/modern-web-guidance` tant qu'elle n'est pas fusionnée : une branche d'essai part de 57d7ed2, ou copie `.mwgrc` elle-même. Le troisième essai, parti de `main`, ne l'avait pas.

## À trancher

1. **Navigateurs pris en charge.** Sans consigne, les guides utilisent sans repli ce qui est « Baseline Widely available ». Or a0e590a a corrigé un plantage sur Safari 16 et Chrome avant 120. **Tranché le 8 décembre 2026** : Safari 16 et Chrome 110 au minimum, écrit dans `CLAUDE.md`, avec un repli pour tout ce qui est plus récent.
2. **Forme de la confirmation de #207.** L'issue propose « Confirmer » et « Annuler » dans la carte, les guides pourraient mener à un `<dialog>` modal. Recommandation : donner aux deux essais les critères d'acceptation de l'issue, sans imposer la forme, puis choisir.

## Étapes

### Vérifier avant d'installer

- [x] 1. **Lire le code du CLI** (`npm pack modern-web-guidance@1.0.4`, sans l'exécuter) : appels réseau, données envoyées, fichiers écrits, option pour refuser la télémétrie s'il y en a une
- [x] 2. **Reporter les réponses** : licence, fichiers ajoutés, code tiers, données envoyées. Dans le tableau « Constaté en lisant le dépôt » de ce plan ; le détail de la lecture du CLI est resté dans des notes locales, hors du dépôt

### Installer

- [x] 3. **Installer le plugin**, puis redémarrer Claude Code

    ```bash
    claude plugin marketplace add GoogleChrome/modern-web-guidance
    claude plugin install modern-web-guidance@googlechrome --scope local
    ```

- [x] 4. **Vérifier l'installation** : la skill apparaît dans la liste, `git status` reste vide, et une recherche « confirm dialog » renvoie un guide

### Essayer, avec et sans

- [x] 5. **Sans la guidance** : plugin désactivé, session neuve, réaliser #207 sur une branche jetable
    - branche `trial/207-without-guidance`, partie de 57d7ed2, commit 45122c9 : +316 / −37 sur 5 fichiers, dont environ 80 lignes dans `people-grid.tsx`
    - forme : confirmation dans la carte, pas de `<dialog>`. « Supprimer » garde sa place et devient « Annuler » (largeur fixe), si bien qu'un double-clic ouvre puis referme ; « Confirmer » apparaît sous la ligne
    - focus : il reste sur « Supprimer » à l'ouverture, pour qu'une touche Entrée maintenue ne confirme pas ; Échap referme et le rend à « Supprimer ». Après une suppression réussie, le focus n'est rendu à aucun élément
    - noms accessibles : « Supprimer X », « Annuler la suppression de X », « Confirmer la suppression de X », `aria-expanded`, `aria-controls`, `role="group"` ; `aria-disabled` plutôt que `disabled` sur « Confirmer » pendant l'envoi, pour garder le focus
    - un échec garde la confirmation ouverte, pour réessayer
    - rien de plus récent que Safari 16 et Chrome 110
    - tests : composant, liste, page, et quatre cas Playwright, dont deux clics aux mêmes coordonnées sur deux cartes de même hauteur ; ce cas a dû agrandir la fenêtre, les cartes étant sous les 720 px par défaut
    - aucun guide consulté ; temps non mesuré
- [x] 6. **Avec la guidance** : plugin activé, session neuve, même consigne, même point de départ
    - branche `trial/207-with-guidance`, partie de 57d7ed2, commit 772c9fd : +190 / −10 sur 6 fichiers, dont 51 lignes dans `people-grid.tsx` et 22 dans `setup-tests.ts`
    - **consigne différente** : les instructions de préparation de l'essai ont été envoyées puis annulées (elles restent dans le contexte, sans donner la forme attendue) ; la consigne traitée est une phrase, « On /people, supprimer une personne demande maintenant une confirmation. », sans le bug du double-clic, les critères d'acceptation, les tests demandés ni la condition de fin. Les écarts de tests ne viennent donc pas forcément de la guidance
    - forme : `<dialog>` modal natif ouvert par `showModal()`, `form method="dialog"`, titre « Supprimer X ? ». Les commandes déclaratives ont été écartées à cause des navigateurs de `CLAUDE.md`
    - guides : une recherche (« confirmation modal dialog »), deux guides lus : `dialog` et `platform-controls-dismiss-dialog`
    - **second essai**, avec la consigne complète de l'essai « sans » : branche `trial/207-with-guidance-2`, partie de 57d7ed2, commit 79e436a : +528 / −51 sur 10 fichiers, dont un composant `person-deletion.tsx` de 97 lignes et un plan dans `plans/done/`
    - forme : confirmation dans la carte, pas de `<dialog>`, la même que l'essai « sans » : « Supprimer » laisse la place à « Annuler », même endroit, même largeur ; « Supprimer définitivement » apparaît sous la ligne et ignore en plus un clic de double-clic (`event.detail > 1`)
    - guides : **aucun**. La skill figurait dans la liste de la session, elle n'a été ni appelée ni cherchée (transcription de la session, 9 décembre 2026)
    - **troisième essai**, consigne du deuxième plus « Avant d'écrire le code, consulte la skill modern-web-guidance. » : branche `trial/207-with-guidance-3`, commit b2eb999 : +437 / −39 sur 9 fichiers, dont +82 / −5 dans `people-grid.tsx`, 15 lignes qui simulent `<dialog>` dans `setup-tests.ts` et 9 lignes de CSS
    - **point de départ différent** : la branche part de d319063 (`main`), pas de 57d7ed2. Il lui manque `.mwgrc` et la ligne des navigateurs de `CLAUDE.md` : la télémétrie n'était sans doute pas refusée (le CLI a de plus été lancé depuis `$TMPDIR`), et l'agent ne connaissait pas la consigne Safari 16 / Chrome 110
    - **message avant la consigne** : « as tu connaissance de la skill modern-web-guidance ? », qui a remis la skill en tête de l'agent
    - forme : `<dialog>` modal natif ouvert par `showModal()`, unique pour la grille, titré « Supprimer X ? » ; `onDelete` renvoie maintenant `Promise<boolean>`, ce qui touche la page et la liste
    - guides : la skill appelée dès la consigne, une recherche (« confirmation modal dialog »), trois guides lus : `dialog`, `declarative-dialog-popover-control` (non appliqué), `platform-controls-dismiss-dialog`
- [x] 7. **Comparer les résultats** sur les mêmes critères :
    - critères d'acceptation de #207 : double-clic, deux actions distinctes, parcours au clavier ;
    - focus à l'ouverture et à la fermeture, nom accessible des boutons ;
    - quantité de code écrit à la main, respect d'`ARCHITECTURE.md`, navigateurs pris en charge ;
    - guides réellement consultés, et temps passé.

    Résultat, vérifié dans Chromium : e2e de chaque branche, et le 9 décembre 2026 une même sonde Playwright jetable lancée sur les quatre branches pour Entrée maintenue et le focus après un échec ou une suppression réussie :

    | Critère                                     | Sans (45122c9)                                                                              | Avec, 1er essai (772c9fd)                                                                   | Avec, 2e essai (79e436a)                                                                                                             | Avec, 3e essai (b2eb999)                                                                                                                                                                             |
    | ------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
    | Double-clic sur « Supprimer »               | 0 suppression : le 2e clic referme                                                          | 0 suppression : le 2e clic tombe sur le fond de la modale                                   | 0 suppression : le 2e clic tombe sur « Annuler » ; e2e qui échoue sur l'ancien code                                                  | 0 suppression : le 2e clic tombe sur le fond de la modale, et « Supprimer définitivement » ignore un clic de double-clic                                                                             |
    | Deux clics au même endroit, deux cartes     | 1 suppression sur 1 voulue                                                                  | 1 suppression sur 1 voulue                                                                  | 0 sur 0 voulue (ouvrir puis refermer), autre scénario que les deux premiers                                                          | 0 sur 0 voulue (double-clic puis clic, la modale reste sur la 1re personne), autre scénario que les deux premiers ; e2e en plus : la carte qui prend la place d'une supprimée redemande confirmation |
    | Parcours au clavier                         | Entrée, Tab, Entrée ; Échap annule                                                          | Entrée, Tab, Entrée ; Échap annule                                                          | Entrée, Tab, Entrée ; Échap annule et rend le focus à « Supprimer »                                                                  | Entrée, Tab, Entrée ; Échap annule                                                                                                                                                                   |
    | Entrée maintenue                            | 0 suppression : 21 répétitions d'Entrée, 21 clics alternés sur « Supprimer » et « Annuler » | 0 suppression : 21 répétitions d'Entrée, 21 clics alternés sur « Supprimer » et « Annuler » | 0 suppression : 21 répétitions d'Entrée, 21 clics alternés sur « Supprimer » et « Annuler »                                          | 0 suppression : 21 répétitions d'Entrée, 21 clics alternés sur « Supprimer » et « Annuler »                                                                                                          |
    | Échec puis nouvel essai                     | carte gardée, erreur, confirmation restée ouverte                                           | carte gardée, erreur, il faut rouvrir la modale                                             | carte gardée, erreur, confirmation restée ouverte, nouvel essai vérifié en e2e                                                       | carte gardée, erreur, la modale se ferme : il faut la rouvrir                                                                                                                                        |
    | Focus après un échec                        | sur « Confirmer la suppression de X »                                                       | perdu (`body`) : le bouton de la carte est désactivé                                        | sur « Supprimer définitivement X »                                                                                                   | rendu à « Supprimer X » de la carte                                                                                                                                                                  |
    | Focus après une suppression réussie         | perdu (`body`)                                                                              | perdu (`body`)                                                                              | perdu (`body`), écrit hors périmètre dans son plan                                                                                   | sur le titre « People » (`tabIndex={-1}`), seul essai à le traiter                                                                                                                                   |
    | Escape, focus piégé et rendu à la fermeture | écrits à la main                                                                            | fournis par le navigateur                                                                   | écrits à la main                                                                                                                     | fournis par le navigateur                                                                                                                                                                            |
    | Noms accessibles                            | explicites, `aria-expanded`, `aria-controls`                                                | modale nommée par son titre, boutons « Annuler » / « Supprimer »                            | « Supprimer X », « Annuler, garder X », « Supprimer définitivement X », `role="group"` nommé par la question ; pas d'`aria-expanded` | « Supprimer X » avec `aria-haspopup="dialog"` ; modale nommée par son titre et décrite par « Cette suppression est définitive. » ; second `<h1>` dans la page                                        |
    | Code du composant                           | environ 80 lignes                                                                           | 51 lignes, plus 22 lignes qui simulent `<dialog>` dans jsdom                                | 97 lignes dans un composant à part, plus +39 / −36 dans la grille (liens extraits)                                                   | +82 / −5 dans la grille, plus 15 lignes qui simulent `<dialog>` dans jsdom et 9 lignes de CSS                                                                                                        |
    | `ARCHITECTURE.md`                           | respecté                                                                                    | respecté ; la simulation globale dans `setup-tests.ts` est à discuter                       | respecté, avec son fichier de test ; plan écrit dans `plans/done/`                                                                   | respecté ; la simulation globale dans `setup-tests.ts` est à discuter                                                                                                                                |
    | Navigateurs                                 | rien au-delà de Safari 16 / Chrome 110                                                      | `<dialog>` depuis Safari 15.4 ; le retour du focus sur Safari 16 n'est pas vérifié          | rien au-delà de Safari 16 / Chrome 110                                                                                               | `<dialog>` depuis Safari 15.4, `overscroll-behavior` depuis Safari 16 ; consigne des navigateurs absente de la branche                                                                               |
    | Tests ajoutés                               | double-clic, même endroit, clavier, nouvel essai                                            | annulation, Échap, focus ; aucun test de double-clic                                        | composant (12 cas), grille, page ; e2e : annulation, clavier, double-clic, même endroit, nouvel essai                                | grille (12 cas, dont deux courses entre fermeture et nouvelle ouverture) ; e2e : confirmation, annulation, double-clic, même endroit, carte remplaçante, clavier, nouvel essai                       |
    | Temps (consigne → fin du travail)           | environ 4 min 30                                                                            | environ 4 min, plus 40 s de `/verify` et commit sur demande                                 | environ 6 min 40, commit compris                                                                                                     | environ 15 min 50, commit compris, dont environ 9 min sur des e2e instables (une course corrigée dans le composant, puis le limiteur de débit)                                                       |

    Second essai : la consigne est la même que pour « sans », mais aucun guide n'a été lu. Il mesure donc la consigne, pas la guidance, et il en confirme le poids : avec la consigne complète, la forme, les tests et les noms accessibles rejoignent ceux de l'essai « sans », alors que la consigne d'une phrase avait mené au `<dialog>`. Hypothèse, non vérifiée : la consigne parle de clics, de clavier et de tests, jamais de HTML ni de navigateur, et rien n'a poussé l'agent vers la skill. Un troisième essai demanderait de citer la skill dans la consigne, ce qui change aussi la consigne.

    Troisième essai : la skill citée dans la consigne est appelée tout de suite, et les guides ramènent au `<dialog>` modal du premier essai. Le navigateur fournit alors Échap, le piège du focus et son retour, et c'est le seul essai qui place le focus après une suppression réussie. En échange, un échec ferme la modale, le code et le temps augmentent, et jsdom demande une simulation globale de `<dialog>`. Deux biais pèsent sur la comparaison : la branche ne part pas de 57d7ed2 (sans `.mwgrc` ni consigne des navigateurs) et un message sur la skill a précédé la consigne.

- [x] 8. **Décider** : garder, garder pour certains travaux seulement, ou désinstaller. Un seul essai donne une impression, pas une mesure.
    - **Tranché le 9 décembre 2026 : garder**, consultée par défaut au début de chaque issue, avant d'écrire son plan
    - le deuxième essai montre que l'agent n'appelle pas la skill de lui-même : la règle est donc écrite dans `CLAUDE.md`, pas laissée à la description de la skill
    - les guides proposent, l'utilisatrice choisit : dans le plan d'une issue, chaque point venu d'un guide porte `(Modern Web Guidance : <id du guide>)`, et ne s'applique qu'une fois accepté. Au troisième essai, les guides ont apporté le focus après une suppression, mais aussi une modale qui se ferme sur un échec
    - le troisième essai a lancé le CLI depuis `$TMPDIR`, hors de portée du `.mwgrc` : `--telemetry=false` s'ajoute désormais à chaque commande

### Documenter, si la guidance est gardée

- [x] 9. **`CLAUDE.md`** : navigateurs pris en charge, commandes d'installation et de mise à jour du plugin, priorité des règles du projet, commandes à ne pas autoriser en bloc
    - section « Modern Web Guidance » : consultation au début d'une issue, marquage des points dans le plan, priorité des règles du projet, `--telemetry=false`, commandes autorisées, installation. Les navigateurs étaient déjà écrits (57d7ed2)
- [x] 10. **`plans/012_authentification-passkey.md`** : ajouter la lecture des guides passkeys avant d'écrire le code
    - section « Avant de commencer », avant l'étape 1 : les guides peuvent remettre en cause le choix de `@simplewebauthn/browser`, pas seulement le code du navigateur

### Clore

- [x] 11. **Second brain** : constat de l'essai dans la fiche, et mouvement de radar si la décision le justifie (Assess → Trial, ou Hold)
    - fiche [ai-gets-wrong-web-dev-chrome](../../documentation/second-brain/30-sources/ai-gets-wrong-web-dev-chrome.md) : section « Constat de l'essai sur code-gloss » ; radar : Assess → Trial ; note hebdo 2026-W50
- [x] 12. **Déplacer ce plan dans `plans/done/`** et fermer #210
    - #210 fermée par la PR #212 ; suites ouvertes : #213 (CSP), #214 (formulaires)

## Hors périmètre

- Le code définitif de #207, dans sa propre PR.
- La reprise des formulaires et de la CSP : une issue par sujet, si l'essai est concluant.
- `legacy-scan`, qui cherche les motifs anciens dans tout le code : il ne couvre qu'environ 20 % des guides.
