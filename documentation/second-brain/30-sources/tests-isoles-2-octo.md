---
type: source
title: "Défense et illustration des tests isolés #2"
date: 2026-12-01
tags: [testing, architecture]
status: lu
source: https://blog.octo.com/defense-et-illustration-des-test-isoles-2
author: Pierre Top, Christophe Thibaut
format: article
---

# Défense et illustration des tests isolés #2

Publié le 1er janvier 2022 sur le blog OCTO. Deuxième volet, après [[tests-isoles-1-octo]] et avant [[tests-isoles-3-octo]].

## Résumé en 3 lignes

- Le code legacy est du code sans tests (Michael Feathers) : fragile, il dissuade les modifications, et la conception se dégrade.
- Le refactoring n'est pas le remède, car il suppose justement des tests isolés pour détecter les régressions.
- L'origine est un désalignement sur l'état de l'art au démarrage du projet ; une fois installé, en sortir est lent et il faut l'annoncer aux parties prenantes.

## Idées clés

- Cercle vicieux : conception initiale forcément imparfaite (on connaît le moins le problème au début), mauvais choix accumulés, pas de tests → livraisons pénibles, enthousiasme qui s'effondre.
- « Le remède au fléau des problèmes de conception qui se sont accumulés en l'absence de test n'est pas le _refactoring_. »
- Le refactoring est une étape du TDD ; XP prévoit le « Merciless Refactor ». Les menus « Refactor » des IDE ne suffisent pas : refactorer demande de comprendre les rôles fonctionnels, pas seulement les relations logiques.
- Le bon moment pour relier comportement et code, c'est l'écriture des tests isolés. Une fois le système trop complexe, l'occasion est manquée.
- Changements « trompeurs » : faciles à décrire pour le PO, faciles à implémenter, mais « impossible[s] à tester, par qui que ce soit ». Leur accumulation fabrique le legacy.
- Trois causes du déficit de tests : projet jugé trop simple, projet « one-shot » qui finit réutilisé, maîtrise insuffisante des tests unitaires, des mocks et du refactoring (avec trop de confiance dans les tests d'intégration et de recette).
- Un projet en crise n'est pas un bon lieu pour apprendre : apprendre les pratiques ralentit forcément. Image : changer de chaussures en pleine randonnée.

## Ce que j'en pense

<!-- À compléter -->

- D'accord que le refactoring sans tests n'est pas un remède ? Les refactorings automatiques sûrs (renommage typé par TypeScript) sont-ils une exception ?
- Laquelle des trois causes reconnais-tu le plus dans les projets que tu as vus ?

## Application concrète

- [ ] (proposé) Avant de migrer une partie des gloses vers l'architecture cible, vérifier qu'un test isolé couvre son comportement actuel, et l'écrire d'abord s'il manque.

## Liens

- Sources : [[tests-isoles-1-octo]] · [[tests-isoles-3-octo]] · [[ce-qui-rend-un-changement-couteux]] · [[sandi-metz-rules-for-testing]]
- Area : [[testing]] · [[architecture]]
