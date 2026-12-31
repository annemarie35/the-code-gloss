# Plan — Des liens Food dans les seeds

> Demandes du 2026-12-31 : ajouter aux seeds l'essai https://gwern.net/blog/2024/winning-arms-races, puis https://j11g.com/the-mythical-man-month-in-the-age-of-ai et https://www.youtube.com/watch?v=0-6-f94n_9M · branche `feat/food-page`

## Contexte

Les seeds (`infra/database/seeds/seeds.json` pour `seed:database:ts`, `gloses_seeds.sql` pour `seed:database:pg`) remplissent les gloses, les personnes, les flux et les citations, pas la table `food`. Le type `Seeds` d'`infra/import_json_file.ts` refuse un fichier sans l'un des quatre tableaux, et `create_gloses_and_seeds.ts` fait passer chaque citation par `createQuote` avant de l'insérer.

Lu sur la page le 2026-12-31 (front matter) : titre `‘Winning’ AI Arms Races: Then What?`, auteur `Gwern`, `created: 2024-11-23`, pas de tags, pas d'image visible.

## Décisions

1. **Un tableau `food` obligatoire dans `seeds.json`**, comme les quatre autres : `isSeeds` le demande, le message d'erreur et le log de l'import le nomment.
2. **Chaque lien passe par `createFoodItem`** avant son insertion, et le seed s'arrête sur le premier refusé, en nommant son titre, comme pour les citations et les flux. Insertion par une requête `SEED_FOOD` de `sql_queries.ts`, sans miniature : le seed ne télécharge rien.
3. **Le champ `media_type` de la seed** suit la colonne (`media_type`, `ARTICLE` par défaut si absent, comme le domaine) ; les autres champs gardent les noms de la table (`title`, `url`, `description`, `author`, `tags`, `themes`).
4. **Le lien de Gwern** :
    - titre : `‘Winning’ AI Arms Races: Then What?`, avec les guillemets typographiques de la page
    - lien : `https://gwern.net/blog/2024/winning-arms-races`
    - auteur : `Gwern`, comme le signe la page
    - type : `ARTICLE` ; thème : `AI`
    - tags : `AGI, Arms race, AI policy` (la page n'en donne pas)
    - description en anglais, comme celles des gloses : le résumé de l'essai, sans rien ajouter à la page
5. **`documentation/ressources.md`** : Gwern dans `PEOPLE`, l'essai dans `PAPERS`, avec un commentaire en français.
6. **Le billet de Jan van den Berg** (lu le 2026-12-31 : titre en `<h1>`, nom du site et du pied de page, publié le 27 octobre 2026, tag `Favorites` seulement) :
    - titre : `The Mythical Man-Month in the age of AI` ; auteur : `Jan van den Berg`
    - type : `ARTICLE` ; thèmes : `AI`, `SOFTWARE_ENGINEERING`
    - tags : `Brooks's law, AI agents, Project management`
    - dans `ressources.md` : Jan van den Berg dans `PEOPLE`, le billet dans `PAPERS` ; Fred Brooks et The Mythical Man-Month y sont déjà
7. **Le talk de Felienne Hermans** (oEmbed de YouTube lu le 2026-12-31 : titre `AI made me doubt everything about programming by Felienne Hermans - DDD Europe 2026`, chaîne `Domain-Driven Design Europe` ; la page de YouTube n'a donné ni description ni date) :
    - titre : `AI made me doubt everything about programming`, sans le nom de l'oratrice ni l'événement, qui vont dans l'auteur et la description ; auteur : `Felienne Hermans`
    - type : `VIDEO` ; thèmes : `AI`, `SOFTWARE_ENGINEERING`
    - tags : `Programming, Epistemology, DDD Europe`
    - description tirée du résumé du programme de DDD Europe 2026 (https://2026.dddeurope.com/program/ai-made-me-doubt-everything-about-programming/), pas des résumés de tiers
    - dans `ressources.md` : le talk dans `TALKS` ; Felienne Hermans est déjà dans `PEOPLE`

## Modern Web Guidance

Pas de partie navigateur : seeds, script et SQL seulement.

## Étapes (TDD, un commit par étape)

- [x] 0. **Plan** : ce fichier.
- [x] 1. **Les seeds savent insérer des liens** : `FoodSeed` et `food` dans `Seeds`, `isSeeds` et le log de l'import (`import_json_file.test.ts`) ; `SEED_FOOD` ; la boucle de `create_gloses_and_seeds.ts` par `createFoodItem` (tests : insertion avec ses valeurs, type par défaut, refus nommé avant toute insertion du lien) ; `"food": []` dans `seeds.json`.
- [x] 2. **Le lien de Gwern** : dans `seeds.json` et `gloses_seeds.sql` ; tests « chaque lien de la seed est accepté par `createFoodItem` » (`NewFoodItem.test.ts`) et thèmes des seeds étendus aux liens (`Theme.test.ts`) ; `ressources.md`.
- [x] 2b. **Le billet de Jan van den Berg et le talk de Felienne Hermans** (décisions 6 et 7) : dans `seeds.json`, `gloses_seeds.sql` et `ressources.md` ; les tests de l'étape 2 les couvrent.
- [x] 3. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test` (2025) ; les deux seeds lancés sur des bases jetables le 2026-12-31 (`verify_seed_ts`, `verify_seed_pg`, supprimées ensuite) : 3 liens dans `food` de chaque côté, identiques champ par champ, description comprise, `created_at` égal à `updated_at` ; plan déplacé dans `plans/done/`. Constaté au passage, hors du plan : `gloses_seeds.sql` n'insère aucune personne (`INSERT INTO people` absent), alors que le seed TypeScript en insère 116.
