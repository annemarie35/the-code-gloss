---
type: source
title: Sandi Metz advice for writing tests
date: 2026-12-01
tags: [testing, ruby]
status: lu
source: https://gist.github.com/Integralist/7944948
author: Integralist (d'après Sandi Metz)
format: article
---

# Sandi Metz advice for writing tests

Gist GitHub (« Rules for good testing ») qui résume les règles de test de Sandi Metz, tirées d'un talk et du livre *Practical Object-Oriented Design in Ruby*. Il complète la série OCTO [[tests-isoles-1-octo]], [[tests-isoles-2-octo]] et [[tests-isoles-3-octo]] : celle-ci explique pourquoi écrire des tests isolés, ce gist dit quoi y tester.

## Résumé en 3 lignes

- Tester l'interface, pas l'implémentation, pour que l'intérieur d'un objet puisse changer sans casser les tests.
- Les objets ne communiquent que par messages, de deux sortes : les queries (renvoient une valeur, ne changent rien) et les commands (ne renvoient rien, changent un état).
- On teste les messages entrants ; pour les messages sortants, on mocke les commands et on stubbe les queries.

## Idées clés

- « testing the interface, and NOT the implementation »
- **À tester** : query entrante → vérifier ce qu'elle renvoie ; command entrante → vérifier ses effets de bord publics et directs.
- **À ne pas tester** : les messages envoyés à soi-même (méthodes privées) et les queries sortantes (aucun effet de bord public), car une query sortante se teste comme query entrante chez l'objet qui la reçoit.
- **Commands sortantes** : vérifier qu'elles sont envoyées, avec un mock. « Command messages should be mocked, while query messages should be stubbed »
- Un message entrant que personne n'utilise : supprimer le code, et son test avec.
- **Contract tests** : vérifier qu'un rôle (une interface) fournit bien l'API attendue, par exemple un module de test Ruby partagé par tous les objets qui jouent ce rôle. C'est utile sur une API tierce quand on monte de version, même si semver promet qu'une rupture n'arrive qu'en majeure.
- Les commentaires discutent la règle « ne pas tester les queries sortantes » : un mauvais argument envoyé à une API externe peut laisser les tests au vert. La réponse donnée : stubber une valeur propre au scénario et vérifier la valeur renvoyée, car vérifier l'appel sortant rend le test fragile (un cache devant l'API, par exemple). Le fil se termine sans tranche.

## Ce que j'en pense

<!-- À compléter -->

- Dans code-gloss, les tests mockent-ils des queries (repository, fetch) en vérifiant l'appel, alors qu'un stub et une vérification de la valeur renvoyée suffiraient ?
- La grille query/command tient-elle dans du code fonctionnel TypeScript, avec peu d'objets et beaucoup de fonctions ?

## Application concrète

- [ ] (proposé) Revoir les tests des use cases des abonnements aux flux : un stub pour les ports en lecture (queries), une vérification d'appel seulement pour les ports qui écrivent (commands).
- [ ] (proposé) Écrire un contract test de `FeedSubscriptionRepository`. L'ancien test du port ne vérifiait que les types (`expectTypeOf`) et a été supprimé (issue #171) ; il faudrait une suite de comportements partagée (save puis findByUrl, doublon, delete) exécutée contre le fake en mémoire et contre l'adapter Postgres.

## Liens

- Sources : [[tests-isoles-1-octo]] · [[tests-isoles-2-octo]] · [[tests-isoles-3-octo]]
- Notes : [[vitest-mocking-patterns]]
- Area : [[testing]]
