---
type: source
title: Les exceptions ou le retour du GOTO
date: 2026-12-01
tags: [architecture, typescript]
status: lu
source: https://blog.octo.com/les-exceptions-ou-le-retour-du-goto
author: Pierre Top
format: article
---

# Les exceptions ou le retour du GOTO

Publié le 12 juin 2024 sur le blog OCTO. C'est la suite de [[considered-harmful-octo]], appliquée à l'API REST Node.js de Pix.

## Résumé en 3 lignes

- Lever une exception ou renvoyer une valeur ? La réponse est « ça dépend du contexte ». L'équipe choisit, puis rend son choix explicite (ADR, règle de lint) pour pouvoir le revoir.
- La grille utile distingue trois scénarios : **nominal**, **alternatif** (prévu) et **exceptionnel** (rare, imprévu). Le désaccord porte sur la frontière entre les deux derniers.
- Dans Pix : les erreurs de domaine levées dans les use cases sont mappées en statut HTTP par un hook. Les appels externes sans SLA renvoient une réponse typée plutôt qu'une exception.

## Idées clés

- **Trois auteurs qui se contredisent** :
    - McConnell, _Code Complete_ (1993), chapitre « Defensive programming » : l'exception est un GOTO qui remonte la pile. « Utilisées judicieusement, elles peuvent réduire la complexité. » Il distingue deux stratégies, l'intégrité (arrêter, comme un appareil médical) ou la robustesse (continuer, comme un traitement de texte). La gestion d'erreurs est donc une exigence fonctionnelle.
    - _Clean Code_ (2008), chapitre de Michael Feathers : préférer les exceptions aux codes de retour pour séparer le nominal du traitement d'erreur. « La gestion des erreurs est importante, mais si elle obscurcit la logique (métier), c'est une mauvaise chose. »
    - Crockford, _How JavaScript Works_ (2018) : les exceptions ont été détournées en structure de contrôle. Il préfère les valeurs de retour et garde les exceptions pour les cas désespérés.
- **Un cas fréquent n'est pas une exception** : il doit être traité comme une règle.
- **La vraie question est organisationnelle** : qui décide qu'un scénario est exceptionnel ? Sans réponse, on finit par lever des exceptions pour tout. Il faut associer le métier à cette définition.
- **Cas Pix 1** : `AlreadyExistingAdminMemberError` est levée dans le use case, puis un hook HapiJS `onPreResponse` la mappe en 422. Le résultat est explicite pour l'appelant, mais magique pour qui découvre le framework, et il couple le domaine à un contrat HTTP défini plusieurs couches plus haut.
- **Cas Pix 2** : pour un SSO externe sans SLA, un wrapper autour d'axios renvoie `{ code, data, isSuccessful }` plutôt que de laisser remonter l'exception, comme le recommande Martin Fowler. L'appelant ne lève une erreur métier que si besoin.
- **Automatiser la décision** : une règle ESLint n'autorise les erreurs de domaine que dans les use cases, une autre interdit d'appeler la bibliothèque HTTP hors du module dédié. Les tests unitaires couvrent la levée et le mapping.
- **Documenter** : un ADR, ou un rétro-ADR qui formule les hypothèses quand la connaissance a été perdue.

## Ce que j'en pense

<!-- À compléter -->

- Dans code-gloss, un flux RSS indisponible est-il un cas alternatif ou exceptionnel ? Et une URL déjà suivie ?
- D'accord avec Crockford, ou plutôt avec Feathers ? Est-ce que TypeScript, avec un type `Result` discriminé, change la donne par rapport au JavaScript de Pix ?

## Application concrète

- [ ] (proposé) Classer les erreurs de la tranche feeds en nominal, alternatif et exceptionnel, dans un ADR 003 (voir `plans/done/006_gestion-erreurs.md`).
- [ ] (proposé) Faire renvoyer un `Result` à `http-feed-reader.ts` et au client HTTP, qui sont des frontières externes, au lieu de lever.
- [ ] (proposé) Ajouter une règle ESLint qui rend la décision vérifiable, par exemple pas de `throw` dans `src/core/usecases`.

## Liens

- Notes : [[nominal-alternatif-exceptionnel]]
- Sources : [[considered-harmful-octo]]
- Area : [[architecture]]
