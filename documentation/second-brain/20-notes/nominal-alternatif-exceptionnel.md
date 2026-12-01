---
type: note
title: Nominal, alternatif, exceptionnel
date: 2026-12-01
tags: [architecture, typescript]
status: digéré
---

# Nominal, alternatif, exceptionnel

Une exception ne sert qu'aux cas **exceptionnels**, c'est-à-dire rares et imprévus. Un cas **alternatif**, prévu même s'il n'est pas le chemin heureux, est une valeur de retour que l'appelant doit traiter. Un cas qui arrive souvent n'est plus une exception. Où passe la frontière entre alternatif et exceptionnel dépend du contexte : l'équipe la décide avec le métier, puis l'écrit.

## Exemple

Dans code-gloss, pour la lecture d'un flux RSS :

| Scénario                                  | Catégorie                                           | Forme               |
| ----------------------------------------- | --------------------------------------------------- | ------------------- |
| Le flux répond et se parse                | nominal                                             | valeur              |
| Le flux distant est en panne ou trop gros | alternatif : un site externe sans SLA tombe souvent | `Result` en erreur  |
| L'abonnement demandé n'existe pas         | alternatif                                          | `Result` en erreur  |
| La base PostgreSQL ne répond plus         | exceptionnel                                        | exception, 500, log |

```ts
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }
```

Avec un `Result`, le compilateur oblige l'appelant à regarder `ok` avant de lire la valeur. Une exception, elle, reste invisible dans la signature.

## Quand l'utiliser / ne pas l'utiliser

- **`Result`** : frontières externes (HTTP, flux tiers), erreurs de saisie, règles métier qui refusent. Bref, tout ce qu'un appelant doit pouvoir traiter.
- **Exception** : invariant cassé, infrastructure indisponible, bug. L'appelant direct ne peut rien en faire, seul un point central l'attrape, la journalise et renvoie une erreur générique.
- **Piège** : lever partout « parce que c'est plus court » transforme l'exception en GOTO caché. À l'inverse, un `Result` pour chaque erreur de base de données alourdit le code sans rien apporter.

## Liens

- Sources : [[exceptions-retour-du-goto-octo]] · [[considered-harmful-octo]]
- Area : [[architecture]]
- Voir aussi : [[server-action-vs-controller]]
