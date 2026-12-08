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

## Application concrète

<!-- Dans code-gloss, au travail, en équipe. Obligatoire. -->

- [ ] (proposé) Reprendre la section passkeys de l'article comme checklist dans `plans/authentification-passkey.md`, avant d'écrire le code.
- [ ] (proposé) Passer `people-form.tsx` et `gloss-terms-form.tsx` au crible de la section formulaires : `aria-invalid`, `aria-describedby`, indications de format au-dessus des champs.
- [ ] (proposé) Tester Modern Web Guidance sur une branche jetable et comparer ce que l'agent produit pour un composant, avec et sans (guide feedforward au sens de [[agent-harness-guides-and-sensors]]).

## Liens

- Notes : [[agent-harness-guides-and-sensors]] · [[content-security-policy]]
- Area : [[ai-engineering]] · [[frontend]] · [[security]]
