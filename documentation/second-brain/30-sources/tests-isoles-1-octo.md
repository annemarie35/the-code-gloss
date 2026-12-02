---
type: source
title: "Défense et illustration des tests isolés #1"
date: 2026-12-01
tags: [testing, leadership]
status: lu
source: https://blog.octo.com/defense-et-illustration-des-tests-isoles-1
author: Pierre Top, Christophe Thibaut
format: article
---

# Défense et illustration des tests isolés #1

Publié le 30 décembre 2021 sur le blog OCTO. Premier volet d'une série en trois parties : suite dans [[tests-isoles-2-octo]] et [[tests-isoles-3-octo]].

## Résumé en 3 lignes

- Écrire des tests quand on modifie du code existant, et choisir entre tests isolés et tests intégrés, est une décision de product management autant que technique.
- La vraie question n'est pas le coût d'écrire des tests, mais le coût de ne pas en écrire assez : un changement robuste coûte moins cher qu'un changement fragile une fois le risque de régression compté.
- Ne miser que sur des tests intégrés est une économie « illusoire » ; tester en isolation les comportements conceptuellement isolés est la voie « courageuse », et elle soigne aussi la conception.

## Idées clés

- Tout code devient legacy : budget initial insuffisant, fonctionnalités empilées sans adapter l'architecture, prestataire initial dépassé.
- Première étape sur du legacy : s'assurer qu'il existe des tests exécutables avant et après le changement. Ne pas passer d'une solution legacy à une solution cassée.
- Modèle de coût (chiffres illustratifs, non sourcés) : robuste ≈ 0,61 contre fragile ≈ 1,9, avec une probabilité de régression de 1 % contre 90 %.
- Argument combinatoire : si les composants totalisent ~300 comportements, les couvrir par des tests intégrés demande un nombre de cas combinatoire. Ces tests sont plus lents, plus durs à maintenir, demandent plus de données, donc l'équipe baisse l'attente de couverture en silence. « Il est plus facile de réduire une attente qui n'a jamais été clarifiée, ni même établie »
- Le symptôme typique : le PO sait décrire le comportement à changer, l'équipe l'estime en quelques heures, mais aucun test unitaire n'est écrit (modularité faible, dépendances emmêlées, mocks partout) → « Push and Pray ». « Facile à décrire, Facile à changer, Impossible à tester. »
- Les tests intégrés ne sont pas illusoires en soi : ils complètent les tests isolés pour attraper les défauts d'intégration. L'illusion est de ne compter que sur eux.
- Citations : Jerry Weinberg (« Si le code n'a pas besoin de fonctionner, il peut satisfaire tous les autres critères de qualité ») et John Ruskin (loi de l'équilibre commercial : c'est une folie de ne pas payer assez).

À noter : dans le tableau de l'article, la ligne du projet « courageux » totalise 380 tests (150 + 50 + 50 + 100 + 30) et non les 330 annoncés.

## Ce que j'en pense

<!-- À compléter -->

- D'accord pour présenter le choix des tests comme une décision produit ? Comment le formuler à un PO sans tomber dans le chiffrage inventé ?
- Dans code-gloss, quels comportements ne sont couverts que par des tests intégrés (ou pas du tout) ?

## Application concrète

- [ ] (proposé) Recenser les comportements des gloses (couche legacy : service + repository) et noter pour chacun s'il a un test isolé, un test intégré ou rien.

## Liens

- Sources : [[tests-isoles-2-octo]] · [[tests-isoles-3-octo]] · [[ce-qui-rend-un-changement-couteux]] · [[sandi-metz-rules-for-testing]]
- Notes : [[vitest-mocking-patterns]]
- Area : [[testing]] · [[leadership]]
