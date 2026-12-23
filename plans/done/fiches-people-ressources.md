# Plan — Fiches people des personnes non cochées de `ressources.md`

> Branche `feat/add-people`

## Contexte

La section `PEOPLE` de `documentation/ressources.md` liste les personnes citées par les gloses, les citations, les livres et les papiers. Une case cochée signale une fiche dans le tableau `people` de `infra/database/seeds/seeds.json`. Au 2026-12-23, 36 personnes ne sont pas cochées, et aucune n'a déjà de fiche sous un autre nom : il faut les créer toutes.

Chaque fiche suit la skill `add-people` : biographie en anglais, vraie et vérifiable, sans pronom, de 100 à 250 caractères, rattachée aux gloses ou aux citations qui citent la personne. L'année de naissance et le blog restent à `null` sans certitude, et `linkedin_url` reste toujours à `null`.

## Modern Web Guidance

Pas de côté navigateur : on ne change que des données de seed et de la documentation.

## Décisions (validées le 2026-12-23)

1. **Nom** : le nom de la fiche reprend la ligne de `ressources.md`, avec l'initiale du deuxième prénom dans `first_name` quand la personne signe ainsi. La ligne de `ressources.md` ne change que par sa case. Si l'orthographe officielle diffère de la ligne, on le signale avant d'écrire.
2. **Personnes peu documentées** : pour les co-auteurs du TCR (Strømme, Barlindhaug, Johannessen), Wayne Stevens, Timothy Fitz, Emmanuel Gaillot, Thomas Pierrain et Bruno Boucard, la biographie ne dit que ce qui est sûr, d'abord ce que les gloses disent déjà. Si deux faits sûrs manquent, on laisse la fiche de côté, on le dit, et la case reste vide.
3. **Personnes hors software engineering** : Overton, Wilson, Kelling, Box, Dewey et Gibson sont cités par une glose ou une citation. Leur biographie dit d'abord ce qui les rattache au glossaire (la glose ou la citation), puis leur domaine.
4. **William Gibson** : la seule citation qui le nomme lui est attribuée sans certitude. Sa fiche ne la lui attribue pas. Elle présente le romancier (le cyberespace, _Neuromancer_) et reste à valider.
5. **Une étape = un groupe de personnes**, avec deux commits par étape : `feat(db)` pour les fiches, `docs(ressources)` pour les cases (skill `commit-message`). Chaque étape est cochée ici et commitée avec ses fiches avant de passer à la suivante.
6. **Une seule PR** à la fin, pour toute la branche, avec les 10 commits déjà faits (Perlis, Berners-Lee, Liskov, Naur, Kay, Feigenbaum, Hopcroft, Gray, Allen, Kleene, Pearl et Lamport).

## Vérifications de chaque étape

- `node -e "JSON.parse(require('fs').readFileSync('infra/database/seeds/seeds.json','utf8'))"`
- `npx vitest run __tests__/src/core/domain/person/NewPerson.test.ts` : le domaine accepte chaque personne des seeds
- Le seed TypeScript dans une base jetable `verify_seed`, jamais la base de dev : le nombre de lignes de `people` est égal au nombre de fiches, et chaque nouvelle fiche a tous ses champs
- `git diff documentation/ressources.md` : seules les cases des personnes de l'étape ont changé

## Fiches laissées de côté (décision 2)

- Bruno Boucard : un seul fait sûr, avoir nommé l'Outside-in Diamond TDD avec Thomas Pierrain (glose).
- Oddmund Strømme, Lars Barlindhaug, Ole Johannessen : un seul fait sûr, commun aux trois, avoir eu l'idée du TCR à un code camp à Oslo en 2018, selon Kent Beck (glose TCR).
- Timothy Fitz : un seul fait sûr, avoir décrit le déploiement continu chez IMVU dans son billet de 2009 (glose Continuous deployment).
- Emmanuel Gaillot : un seul fait sûr, avoir lancé le coding dojo avec Laurent Bossavit (glose Coding dojo).

## Étapes

- [x] 0. **Plan** : ce fichier, validé.
- [x] 1. **Conception structurée et couplage** : Larry Constantine, Wayne Stevens, Glenford Myers, Meilir Page-Jones (gloses Coupling, Connascence).
- [x] 2. **Architecture** : Mark Richards, Neal Ford, Martin Kleppmann, Brian Foote, Joseph Yoder (Big ball of mud, et les livres de BOOKS).
- [x] 3. **Tests** : Thomas Pierrain, Bruno Boucard, Markus Gärtner, Koen Claessen, John Hughes (Outside-in Diamond TDD, ATDD, Property-based testing). Bruno Boucard laissé de côté (décision 2).
- [x] 4. **BDD et TCR** : Dan North, Chris Matts, Oddmund Strømme, Lars Barlindhaug, Ole Johannessen (BDD, TCR). Strømme, Barlindhaug et Johannessen laissés de côté (décision 2).
- [x] 5. **Livraison et exploitation** : Timothy Fitz, David Farley, Benjamin Treynor Sloss (Continuous deployment, Continuous delivery, SRE). Timothy Fitz laissé de côté (décision 2).
- [x] 6. **Communauté et conception collaborative** : Laurent Bossavit, Emmanuel Gaillot, Alberto Brandolini, Eric S. Raymond (Coding dojo, EventStorming, POLA). Emmanuel Gaillot laissé de côté (décision 2).
- [x] 7. **Fondations** : Alan Turing, Jeannette Wing, Harold Abelson, Gerald Jay Sussman (Turing test, Turing machine, LSP, la citation de SICP).
- [x] 8. **Hors software engineering** : Joseph P. Overton, James Q. Wilson, George L. Kelling, George Box, John Dewey, William Gibson (Overton window, Broken windows theory, citations). Décisions 3 et 4.
- [x] 9. **Fin** : plus aucune case vide dans `PEOPLE` (ou seulement les fiches laissées de côté par la décision 2, listées ici), seed complet rejoué dans une base jetable, puis PR de `feat/add-people` vers `main`.
