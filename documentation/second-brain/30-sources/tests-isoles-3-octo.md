---
type: source
title: "Défense et illustration des tests isolés #3"
date: 2026-12-01
tags: [testing, architecture, leadership]
status: lu
source: https://blog.octo.com/defense-et-illustration-des-test-isoles-3
author: Pierre Top
format: article
---

# Défense et illustration des tests isolés #3

Publié le 29 septembre 2022 sur le blog OCTO. Dernier volet, après [[tests-isoles-1-octo]] et [[tests-isoles-2-octo]].

## Résumé en 3 lignes

- Le legacy n'est pas une question de technologie démodée : c'est « du code qu'il est difficile, coûteux et risqué de faire évoluer », et une équipe à l'état de l'art dégradé en produit en 3 à 6 mois sur un projet neuf.
- L'état de l'art d'un projet (explicite, implicite, découvert en équipe) n'est jamais figé ; on ne passe pas d'un état dégradé à un bien meilleur en quelques semaines.
- Remède « diviser pour régner » : approval tests d'abord, puis refactoring vers la séparation des responsabilités, puis tests isolés, puis retrait de la plupart des approval tests.

## Idées clés

- Le legacy vient de raccourcis : dupliquer au lieu de refactorer, corriger les bugs quand ils apparaissent, sauter la prévention des défauts. Sans tests fins, isolés, répétables et auto-validants, on évite le refactoring et on livre par gros lots.
- État de l'art en trois parts : explicite (PAQ, charte de dev, ADR), implicite (standards du métier), découvert en discutant. Ses améliorations sont rejetées comme « surqualité » tant qu'on n'a pas montré qu'elles coûtent moins cher.
- Changer les personnes clés (tech leads) ne règle rien et ralentit encore.
- Approval tests, comme un étau qui tient la pièce : capturer une sortie (même grosse), approuver la première, puis à chaque diff corriger la régression ou approuver la nouvelle sortie. C'est un contournement assumé, pour éviter des réseaux de mocks complexes.
- Exemple du poker : bug sur le classement d'un brelan. Approval test avec un jeu fixé (mélange remplacé par un paquet fixe passé en paramètre), découpage en modules (comparaison des mains, mises, gains), tests isolés sur l'évaluation des mains, correction, nouveau refactoring.
- Les tests d'intégration gardent un rôle : vérifier l'assemblage des composants, pas tout leur comportement.
- Dette technique = legacy : un écart entre l'état de l'art de l'équipe et ce dont le produit a besoin. Règle : écrire des tests isolés à chaque modification ; si c'est trop dur, des approval tests d'abord.

## Ce que j'en pense

<!-- À compléter -->

- Les approval tests te semblent-ils un vrai outil ou un snapshot testing déguisé qu'on n'ose jamais retirer ?
- Quel est l'état de l'art « implicite » de code-gloss qui mériterait d'être écrit (ADR, CLAUDE.md) ?

## Application concrète

- [ ] (proposé) Essayer un approval test (snapshot Vitest) sur la sortie d'un service legacy des gloses avant de le refactorer, puis le retirer une fois les tests isolés écrits.
- [ ] (proposé) Ajouter dans `documentation/architecture-cible.md` la règle « tests isolés pour le comportement, tests d'intégration pour l'assemblage ».

## Liens

- Sources : [[tests-isoles-1-octo]] · [[tests-isoles-2-octo]] · [[considered-harmful-octo]] · [[sandi-metz-rules-for-testing]]
- Notes : [[vitest-mocking-patterns]]
- Area : [[testing]] · [[architecture]] · [[leadership]]
