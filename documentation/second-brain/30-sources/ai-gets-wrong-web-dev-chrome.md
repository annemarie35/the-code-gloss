---
type: source
title: Top 10 things AI gets wrong in web dev
date: 2026-12-08
tags: [ai, frontend, security]
status: lu
source: https://developer.chrome.com/blog/top-10-things-ai-gets-wrong-in-web-dev?hl=fr
author: Philip Walton (Chrome for Developers)
format: article
---

# Top 10 things AI gets wrong in web dev

## Résumé en 3 lignes

- Sans guidage, les agents de code suivent mal les bonnes pratiques du web moderne : environ 50 % des checks de la suite d'évaluation de Google réussis, contre environ 90 % avec Modern Web Guidance (chiffres au 9 novembre 2026).
- Dix domaines où ils se trompent : accessibilité (focus, reduced motion, formulaires), UX (gestes, dialogs/popovers, dark mode), performance (INP, CLS) et sécurité (DOM XSS, passkeys).
- Le fil rouge : l'agent réécrit à la main en JavaScript ce que la plateforme fait déjà nativement (`<dialog>`, `popover`, `inert`, Scroll Snap, `setHTML()`…).

## Idées clés

- « unguided coding agents pass only about 50% of the checks in our eval suite » : la mesure vient d'evals qui comparent la même consigne avec et sans les skills.
- **Accessibilité des formulaires** : pas de `:user-invalid` réimplémenté au blur, `aria-invalid` synchronisé avec l'erreur affichée, indications de format persistantes au-dessus du champ et reliées par `aria-describedby` plutôt qu'un placeholder.
- **Dialogs et overlays** : `<dialog>` modal ou `inert` plutôt que des pièges à tab, `popover` pour le light dismiss, `@starting-style` et `transition-behavior` pour les animations d'entrée et de sortie.
- **Dark mode** : `<meta name="color-scheme">`, `light-dark()`, un choix à trois états qui permet de revenir au réglage de l'OS, et l'événement `storage` pour garder les onglets synchronisés.
- **Performance** : `scheduler.yield()` / `postTask()` plutôt que des files `setTimeout`, `content-visibility`, `aspect-ratio` sur les médias, unités `dvh`/`svh`.
- **Sécurité** : « models did not add a Content Security Policy (CSP) or cross-origin isolation header without explicit prompting ». Même quand on le demande, plus de la moitié des checks échouent : sanitizers maison, politique Trusted Types qui laisse tout passer, CSP à nonce sans `'strict-dynamic'`. Recommandé : `setHTML()` natif, DOMPurify chargé à la demande en repli.
- **Passkeys** : `parseCreationOptionsFromJSON()` / `parseRequestOptionsFromJSON()` et `credential.toJSON()` plutôt que des helpers Base64URL, `getClientCapabilities()` avant d'afficher l'UI, `signalUnknownCredential()`, `AbortSignal` sur la réauthentification, `uiMode: "immediate"`.
- Limites données par l'article : la liste n'est pas exhaustive, les lacunes vont évoluer avec les modèles, et plusieurs API ne sont disponibles que dans certains navigateurs. Les chiffres viennent de la propre suite d'évaluation de Google, qui publie aussi l'outil qu'elle mesure.

## Ce que j'en pense

<!-- Accord, désaccord, limites, contexte où ça ne marche pas -->

- Est-ce que tu retrouves ces erreurs dans ce que Claude Code a produit pour code-gloss (formulaires, CSP) ?
- Une évaluation faite par l'éditeur de la solution qu'elle mesure te suffit-elle, ou faudrait-il la refaire sur ton propre code ?

## Constat de l'essai sur code-gloss

Essai du 8 au 9 décembre 2026 sur la confirmation de suppression d'une personne (#207), une branche jetable par essai. Plan et tableau complet : `plans/done/018_modern-web-guidance.md` (#210).

- **Sans consigne qui la nomme, l'agent n'appelle pas la skill** : avec la consigne complète et le plugin actif, aucun guide n'a été lu (deuxième essai). Nommée dans la consigne, elle est appelée tout de suite (troisième essai).
- **Les guides changent la forme** : avec eux, un `<dialog>` modal natif ; sans eux, une confirmation dans la carte. La consigne pèse autant : une consigne d'une phrase avait déjà mené au `<dialog>`.
- **Ce que la plateforme apporte bien** : Échap, focus piégé et rendu à la fermeture sans code, et le seul essai qui place le focus après une suppression réussie.
- **Ce qui reste à juger** : un échec ferme la modale, il faut la rouvrir ; une simulation globale de `<dialog>` dans jsdom ; plus de code et de temps (environ 16 min contre 4 à 7).
- **Ce que les guides ne savent pas** : les navigateurs pris en charge (Safari 16, Chrome 110) ; ils se règlent dans `CLAUDE.md`, pas dans la skill.
- **Pas de différence sur les critères de #207** : dans Chromium, aucun essai ne supprime sur un double-clic ni sur une touche Entrée maintenue.
- **Télémétrie** : `.mwgrc` n'est lu que depuis la racine du dépôt ; un agent qui lance le CLI depuis un dossier temporaire l'envoie quand même. D'où `--telemetry=false` sur chaque commande.

Décision : garder, consultée par défaut au début de chaque issue ; dans le plan, chaque point venu d'un guide est marqué et ne s'applique qu'une fois accepté (`CLAUDE.md`, section « Modern Web Guidance »). Quatre essais sur une seule tâche donnent une impression, pas une mesure : les 50 % / 90 % de l'article ne sont ni confirmés ni infirmés.

## Application concrète

<!-- Dans code-gloss, au travail, en équipe. Obligatoire. -->

- [x] Lire les guides passkeys de Modern Web Guidance avant la première étape de `plans/012_authentification-passkey.md` (section « Avant de commencer »), à la place d'une checklist tirée de l'article.
- [ ] (proposé) Passer `people-form.tsx` et `gloss-terms-form.tsx` au crible de la section formulaires : `aria-invalid`, `aria-describedby`, indications de format au-dessus des champs.
- [x] Tester Modern Web Guidance sur une branche jetable et comparer ce que l'agent produit pour un composant, avec et sans (guide feedforward au sens de [[agent-harness-guides-and-sensors]]) : voir le constat ci-dessus.

## Liens

- Notes : [[agent-harness-guides-and-sensors]] · [[content-security-policy]]
- Area : [[ai-engineering]] · [[frontend]] · [[security]]
