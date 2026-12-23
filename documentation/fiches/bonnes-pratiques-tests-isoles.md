# Fiche — Bonnes pratiques de test : défendre les tests isolés

Recommandations tirées de la série OCTO « Défense et illustration des tests isolés » (Pierre Top, Christophe Thibaut, 2021-2022). Les notes de lecture détaillées sont dans le second brain : [#1](../second-brain/30-sources/tests-isoles-1-octo.md) · [#2](../second-brain/30-sources/tests-isoles-2-octo.md) · [#3](../second-brain/30-sources/tests-isoles-3-octo.md).

## En une phrase

Le code legacy, c'est du code sans tests, que l'on a donc du mal, de la peine et du risque à faire évoluer. Pour l'éviter ou en sortir, on écrit des **tests isolés à chaque modification**. Les **tests d'intégration** vérifient l'assemblage des composants, pas tout leur comportement.

## Recommandations

### 1. Écrire un test isolé à chaque modification

- **Pourquoi** : si les tests ne sont pas fins, isolés, répétables et auto-validants, l'équipe évite de refactorer et livre par gros lots. Le legacy s'installe vite : une équipe dont l'état de l'art s'est dégradé en produit en 3 à 6 mois, même sur un projet neuf.
- **Comment** : chaque changement de comportement arrive avec le test isolé qui le décrit. Le bon moment pour relier un comportement au code, c'est quand on écrit ce test. Une fois le système trop complexe, l'occasion est passée.

### 2. Tester en isolation ce qui est conceptuellement isolé

- **Pourquoi** : couvrir ~300 comportements seulement par des tests intégrés demande un nombre combinatoire de cas. Ces tests sont plus lents, plus durs à maintenir et demandent plus de données. Résultat, l'équipe baisse en silence son attente de couverture.
- **Comment** : un comportement = un test isolé sur le composant qui le porte. Les tests intégrés complètent l'ensemble pour attraper les défauts d'intégration. Ne compter que sur eux est une économie illusoire.

### 3. Se méfier des changements « faciles à décrire, faciles à changer, impossibles à tester »

- **Pourquoi** : le PO décrit le comportement, l'équipe l'estime en quelques heures, mais personne ne peut écrire de test unitaire (faible modularité, dépendances emmêlées, mocks partout). On fait alors du « Push and Pray ». À force de s'accumuler, ces changements fabriquent le legacy.
- **Comment** : quand un test isolé est impossible à écrire, c'est un signal de conception à traiter, pas une raison de s'en passer.

### 4. Ne pas refactorer sans filet

- **Pourquoi** : le refactoring ne guérit pas une conception abîmée par l'absence de tests, car il a justement besoin de tests isolés pour détecter les régressions. Les menus « Refactor » des IDE ne suffisent pas : refactorer demande de comprendre le rôle fonctionnel du code, pas seulement ses relations logiques.
- **Comment** : le refactoring est une étape du cycle TDD (red → green → refactor), pas un chantier à part.

### 5. Sur du legacy, diviser pour régner avec des approval tests

- **Pourquoi** : quand écrire un test isolé est trop dur, un réseau de mocks complexes coûte plus qu'il ne protège. L'approval test tient le code comme un étau pendant qu'on le transforme.
- **Comment**, en quatre étapes :
    1. **Approval tests** : capturer une sortie (même grosse), approuver la première, puis à chaque diff soit corriger la régression, soit approuver la nouvelle sortie. Rendre les entrées déterministes (dans l'exemple du poker, un paquet fixe passé en paramètre remplace le mélange).
    2. **Refactoring** vers la séparation des responsabilités, protégé par ces approval tests.
    3. **Tests isolés** sur chaque module ainsi dégagé.
    4. **Retrait** de la plupart des approval tests : c'est un contournement assumé, pas une cible.

### 6. Avant tout changement sur du legacy, s'assurer d'avoir des tests exécutables

- **Pourquoi** : il ne faut pas passer d'une solution legacy à une solution cassée.
- **Comment** : vérifier qu'un test exécutable couvre le comportement avant le changement, et qu'il passe encore après.

### 7. Présenter les tests comme une décision produit

- **Pourquoi** : la vraie question n'est pas ce que coûte l'écriture des tests, mais ce que coûte de ne pas en écrire assez. Une fois le risque de régression compté, un changement robuste revient moins cher qu'un changement fragile. Une attente de couverture jamais clarifiée est facile à réduire.
- **Comment** : rendre explicite l'attente de couverture avec le PO. Écrire l'état de l'art de l'équipe (charte de dev, ADR) plutôt que le laisser implicite : tant qu'on n'a pas montré que ses améliorations coûtent moins cher, elles sont rejetées comme de la « surqualité ».

### 8. Ne pas apprendre les pratiques en pleine crise

- **Pourquoi** : apprendre ralentit forcément, et un projet en crise n'est pas le lieu pour ça (« changer de chaussures en pleine randonnée »). Remplacer les tech leads ne règle rien et ralentit encore.
- **Comment** : se former aux tests unitaires, aux mocks et au refactoring en dehors des urgences, et annoncer aux parties prenantes que sortir du legacy sera lent.

## Anti-patterns à repérer

| Anti-pattern                                        | Ce qu'il cache                                                 |
| --------------------------------------------------- | -------------------------------------------------------------- |
| « Les tests d'intégration et la recette suffisent » | couverture combinatoire impossible, attente baissée en silence |
| « Le projet est trop simple pour des tests »        | un projet simple grossit, et un « one-shot » finit réutilisé   |
| Tests remplis de mocks partout                      | modularité faible, dépendances emmêlées                        |
| « On refactorera plus tard »                        | refactorer sans tests isolés, c'est risquer la régression      |
| Approval tests qui ne sont jamais retirés           | l'étau est devenu la structure                                 |

## Checklist avant de modifier du code

- [ ] Un test exécutable couvre-t-il le comportement actuel ? Sinon, l'écrire d'abord (approval test si un test isolé est trop dur).
- [ ] Le nouveau comportement a-t-il son test isolé ?
- [ ] Les tests d'intégration se limitent-ils à vérifier l'assemblage ?
- [ ] Le refactoring se fait-il sous la protection des tests ?
- [ ] Les approval tests temporaires ont-ils été remplacés par des tests isolés ?

## Dans code-gloss

- Avant de migrer une partie des gloses (service + repository legacy) vers l'architecture cible, vérifier qu'un test isolé couvre son comportement actuel, et l'écrire d'abord s'il manque.
- Pour un service legacy difficile à isoler, un snapshot Vitest peut tenir lieu d'approval test, à retirer une fois les tests isolés écrits.
- Feed subscriptions, la tranche de référence de l'architecture cible, montrent la séparation à viser : les entités et les use cases sont testés en isolation avec des fakes en mémoire (`__tests__/fakes/`), et les adapters d'infrastructure (`pg-feed-subscription-repository`, `http-feed-reader`) ont leurs propres tests.

## Pour aller plus loin

- Michael Feathers, _Working Effectively with Legacy Code_ (2004), qui définit le legacy comme du code sans tests
- [Sandi Metz — Rules for good testing](../second-brain/30-sources/sandi-metz-rules-for-testing.md), qui dit quoi tester dans un test isolé
