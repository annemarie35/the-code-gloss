---
type: source
title: React Forms Beyond onSubmit
date: 2026-12-08
tags: [frontend, react]
status: lu
source: https://www.gmoniava.com/blog/react-forms-beyond-onsubmit
author: gmoniava.com (pas de nom sur la page)
format: article
---

# React Forms Beyond onSubmit

## Résumé en 3 lignes

- React 19 accepte une fonction dans la prop `action` de `<form>` : plus de `preventDefault()`, la fonction reçoit directement le `FormData` et s'exécute dans une Transition.
- À la fin de l'action, React vide tout seul les champs **non contrôlés**, même quand l'action échoue ; les champs contrôlés se vident à la main.
- L'article compare trois versions du même formulaire : `onSubmit` seul, `action`, et `onSubmit` + `useTransition`.

## Idées clés

- « With `action`, we don't need `event.preventDefault()` » : la valeur des champs vient du `FormData`, sans `useState` par champ.
- `useFormStatus` donne l'état `pending` du formulaire, mais seulement dans un composant rendu **à l'intérieur** du `<form>` (un `SubmitButton`, un bloc de messages), jamais dans le composant qui rend le formulaire.
- Piège des Transitions : un état posé avant le premier `await` peut être différé, si bien qu'un indicateur de chargement maison ne s'affiche jamais ; et les mises à jour après un `await` doivent être enveloppées dans un autre `startTransition`.
- Pour garder ce qui a été tapé après une action, on passe la valeur en `defaultValue` depuis un état mis à jour à la fin de l'action.
- `onSubmit` reste possible avec `useTransition` (`isPending`), `form.reset()` ou `requestFormReset(form)` pour vider les champs.
- Le progressive enhancement (envoi avant le chargement du JavaScript) demande une Server Function et un framework compatible.
- Limites : `useActionState` n'est qu'annoncé (article suivant), rien sur la validation au-delà de `required` et `type="email"`.

## Ce que j'en pense

<!-- Accord, désaccord, limites, contexte où ça ne marche pas -->

> voir comment l'utiliser pour améliorer les formulaires React de code-gloss

- Champs non contrôlés partout : qu'est-ce que le formulaire perd, par exemple le bouton désactivé tant qu'un champ obligatoire est vide ? Le `required` natif te suffit-il ?
- Le progressive enhancement a-t-il un sens pour code-gloss, en Pages Router, sans Server Functions ?

## Application concrète

<!-- Dans code-gloss, au travail, en équipe. Obligatoire. -->

- [ ] (proposé) `people-form.tsx` : rendre prénom, nom et tags non contrôlés (`defaultValue={refused?.firstName ?? ''}` comme les autres champs), supprimer les trois `useState` et leur remise à zéro dans le `useEffect`, et laisser `required` remplacer `isFormValid`. Le reset automatique de React vide déjà le formulaire après un ajout réussi.
- [ ] (proposé) `gloss-terms-form.tsx` : même passage aux champs non contrôlés pour les quatre champs, et vérifier en test ce que le formulaire affiche après un ajout réussi, puisque ses champs contrôlés ne sont jamais remis à zéro.
- [ ] (proposé) `gloss-question.tsx` et `pages/feeds.tsx` passent encore par `onSubmit` : les migrer vers `action` + `useActionState` avec un `*-action.ts`, comme les deux autres formulaires (convention d'`ARCHITECTURE.md`).

## Liens

- Notes : [[server-action-vs-controller]]
- Area : [[frontend]]
- Source liée : [[ai-gets-wrong-web-dev-chrome]] (formulaires accessibles)
