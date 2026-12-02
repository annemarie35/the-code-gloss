---
type: source
title: 7 ways to use AI to understand legacy code
date: 2026-12-02
tags: [ai, architecture, testing]
status: lu
source: https://understandlegacycode.com/blog/ai-prompts-to-understand-legacy-code/
author: Nicolas Carlo
format: article
---

# 7 ways to use AI to understand legacy code

Article du blog Understand Legacy Code (date de publication non indiquée, 2026), tiré du talk de Michael Feathers « Working Effectively with AI-Generated Code » à Craft 2026.

## Résumé en 3 lignes

- Le code généré par un agent est du legacy dès sa naissance : personne n'a la « théorie » du programme en tête (Peter Naur, _Programming as Theory Building_, 1985).
- L'IA peut aussi aider à reconstruire cette compréhension, à condition de lui demander plusieurs vues du code (autres échelles, autres formes, réponses à comparer) plutôt que de croire son explication.
- Sept techniques de prompt, toutes pensées pour ne pas faire confiance aveuglément à l'IA : ses réponses sont des hypothèses à vérifier.

## Idées clés

- **Lensing, « les 5 » puis « les 3 »** : demander les 5 responsabilités principales d'une fonction, puis les 3. La liste de 3 n'est pas celle de 5 moins deux : le regroupement suggère un découpage et des noms. Variante : « ces fichiers sont-ils assez liés pour partager un nom ? Lequel ? »
- **Projeter le code dans une autre forme** : diagramme d'état Mermaid ou PlantUML, formule LaTeX, réécriture en Haskell ou en objet. Le but n'est pas de livrer cette version mais de voir autre chose.
- **Demander des features absurdes** (« et si une facture devait gérer plusieurs devises ? ») : montre où la conception plie et où elle résiste, même si l'agent se trompe. Un moyen peu coûteux de repérer les refactorings avant une vraie feature.
- **Demander deux fois, ou « N fois »** : reposer la question dans une session neuve et comparer, ou demander 5 explications sous des angles différents (flux de données, erreurs, effets de bord, performance, règles métier), car l'IA « always sounds confident ».
- **Demander ce qui est inutile**, y compris les tests tautologiques ou redondants. Ça va plus loin qu'un linter, mais « Don't delete anything just because AI said so ».
- **Construire un mini-système** à partir des faits connus (« écris le plus petit programme qui fait exactement ça ») et le comparer au vrai : une partie de la complexité en plus est légitime (cas limites inconnus), le reste non.
- **Se faire interroger avant de pousser** : « ask me 5 questions about it, one at a time » sur les cas limites et ce qui peut casser. La technique que l'auteur recommande en premier. Il juge le trailer « Co-Authored-By: Claude » trompeur : le développeur reste responsable de ses changements.
- **Essayer d'abord, demander ensuite** : contre le risque de perte de compétences (Lisanne Bainbridge, _Ironies of Automation_, 1983), tenter le problème seul puis comparer avec l'IA, au moins sur les parties du système qui comptent.

## Ce que j'en pense

<!-- À compléter -->

- Le code généré par un agent est-il vraiment du legacy dès sa naissance, ou seulement quand on n'a pas écrit les tests isolés qui en portent la théorie (cf. [[tests-isoles-2-octo]]) ?
- Laquelle de ces techniques essaierais-tu en premier sur code-gloss : le quiz avant de pousser, ou les 5 puis 3 responsabilités sur la couche legacy des gloses ?

## Application concrète

- [ ] (proposé) Avant de pousser la prochaine branche écrite avec Claude Code, lui demander 5 questions une par une sur les cas limites et ce qui peut casser.
- [ ] (proposé) Avant de migrer les gloses vers l'architecture cible, demander « les 5 puis les 3 responsabilités » du service et du repository legacy, et comparer avec le découpage entités / use cases / adapters des feeds.
- [ ] (proposé) Demander « Are there any tautological tests in this file? Redundant ones? » sur quelques fichiers de `__tests__/`, et vérifier chaque réponse avant de supprimer quoi que ce soit.

## Liens

- Sources : [[tests-isoles-2-octo]] · [[tests-isoles-3-octo]] · [[harness-engineering-fowler]] · [[ce-qui-rend-un-changement-couteux]]
- Notes : [[agent-harness-guides-and-sensors]]
- Area : [[ai-engineering]] · [[architecture]] · [[testing]]
