# Plan — Des liens Food dans les seeds

> Demande du 2026-12-31 : ajouter aux seeds l'essai https://gwern.net/blog/2024/winning-arms-races · branche `feat/food-page`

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

## Modern Web Guidance

Pas de partie navigateur : seeds, script et SQL seulement.

## Étapes (TDD, un commit par étape)

- [x] 0. **Plan** : ce fichier.
- [x] 1. **Les seeds savent insérer des liens** : `FoodSeed` et `food` dans `Seeds`, `isSeeds` et le log de l'import (`import_json_file.test.ts`) ; `SEED_FOOD` ; la boucle de `create_gloses_and_seeds.ts` par `createFoodItem` (tests : insertion avec ses valeurs, type par défaut, refus nommé avant toute insertion du lien) ; `"food": []` dans `seeds.json`.
- [x] 2. **Le lien de Gwern** : dans `seeds.json` et `gloses_seeds.sql` ; tests « chaque lien de la seed est accepté par `createFoodItem` » (`NewFoodItem.test.ts`) et thèmes des seeds étendus aux liens (`Theme.test.ts`) ; `ressources.md`.
- [ ] 3. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test` ; les deux seeds lancés sur des bases jetables (skill `verify`), la ligne de `food` comparée entre les deux ; plan déplacé dans `plans/done/`.
