---
type: source
title: Considered harmful
date: 2026-12-01
tags: [architecture, leadership]
status: lu
source: https://blog.octo.com/considered-harmful
author: Pierre Top
format: article
---

# Considered harmful

Publié le 6 mai 2024 sur le blog OCTO. C'est le premier volet d'une série dont la suite est [[exceptions-retour-du-goto-octo]].

## Résumé en 3 lignes

- La querelle du GOTO, qui a duré une vingtaine d'années, montre qu'il n'existe pas de règle universelle en développement, seulement des solutions adaptées à un contexte et à une équipe.
- Les « textes sacrés » du craft se contredisent. Ils servent à ouvrir la discussion, pas à l'interdire.
- Pour transmettre le contexte d'une décision quand l'équipe change, il faut l'écrire : standards de code et ADR.

## Idées clés

- **Dijkstra (1968)** juge le GOTO nuisible à la preuve et à la compréhension des programmes. En 1987, une réponse défend encore le GOTO, et Dijkstra répond par « On a Somewhat Disappointing Correspondence ».
- **Knuth (1974)**, dans « Structured Programming with go to Statements », prend une position nuancée : cela dépend du contexte. **Sheil (1981)** conclut que les études empiriques ne tranchent pas. Ce qui compte est la démarche de programmation, pas le mot-clé.
- Le **serment de non-allégeance** d'Alistair Cockburn consiste à examiner les idées de toutes les écoles et à garder celles qui conviennent à la situation.
- Un nouvel arrivant juge souvent « évident » un code à corriger, sans connaître les contraintes qui l'ont façonné. Il faut d'abord comprendre ces contraintes, puis réévaluer la solution si elles ont changé.
- Les équipes tournent, donc la connaissance tacite se perd. Les décisions doivent être écrites.
- Il faut éviter les deux extrêmes : le dogme d'un côté, le relativisme de l'autre (« chacun fait ce qu'il veut »).
- « Ne transformons pas ces textes en arme contre les autres. »

## Ce que j'en pense

<!-- À compléter -->

- Quelle règle de code-gloss est appliquée par dogme plutôt que par contexte ? Par exemple « un fichier de test par fichier source, sans exception ».
- Où s'arrête le « ça dépend » ? À quel moment une règle d'équipe doit-elle devenir non négociable, et être automatisée par un lint ?

## Application concrète

- [ ] (proposé) Écrire l'ADR 003 sur la gestion d'erreurs de code-gloss (voir `plans/done/006_gestion-erreurs.md`), avec le contexte qui justifie le choix et la condition pour le revoir.
- [ ] (proposé) Relire les ADR 001 et 002 et ajouter, s'il manque, un paragraphe « quand revoir cette décision ».

## Liens

- Notes : [[nominal-alternatif-exceptionnel]]
- Sources : [[exceptions-retour-du-goto-octo]]
- Area : [[architecture]] · [[leadership]]
