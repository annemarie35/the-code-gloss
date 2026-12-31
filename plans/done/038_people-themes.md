# Plan — Thèmes des personnes

> Issue [#266](https://github.com/annemarie35/the-code-gloss/issues/266) · branche `feat/people-themes`

## Contexte

Les gloses, les citations et la page Food ont des `themes` (liste fermée `THEMES`). Les personnes n'en ont pas : `src/pages/people.tsx` affiche `ThemeFilter` mais donne à chaque personne une liste vide (`withoutThemes`), et le nuage de `/tags` lit `'{}'::text[]` pour la table `people`. On leur donne des thèmes sur le modèle des citations (`plans/done/029_quote-tags-themes.md`), en traversant la slice `person` de l'intérieur vers l'extérieur :

```
people-form ─▶ people-api ─▶ pages/api/people.ts ─▶ people-controller (zod) ─▶ add-person / list-people (domain/person) ─▶ pg-person-repository
people-grid ◀─ PersonDto ◀─ person-presenter
```

## Décisions (validées le 2026-12-31)

1. **Thèmes facultatifs, plusieurs par personne**, pris dans `THEMES`, vérifiés par `checkThemes` dans `createPerson` : doublons retirés, thème inconnu refusé en `invalid-person` avec le message de `checkThemes` (`Thème inconnu : …`). Absent → `[]`.
2. **Pas de nombre maximal dans le domaine**, comme les citations. La consigne « 1 à 3 thèmes » vaut pour les seeds et le skill `add-people`.
3. **Colonne `themes text[] NOT NULL DEFAULT '{}'`** sur `people`, avec `people_themes_check` dans un bloc `DO`, sur la même liste que `gloses_themes_check`, `quotes_themes_check` et `food_themes_check`. Le commentaire « Keep in sync with THEMES » la couvre aussi.
4. **Lecture tolérante** : `pg-person-repository.ts` filtre les thèmes avec `isTheme`, comme `pg-quote-repository.ts`.
5. **API** : `themes` (tableau de chaînes, facultatif) dans le schéma zod du POST, le domaine jugeant chaque thème ; `PersonDto.themes: Theme[]` ; `openapi.yaml` (schéma `Person`, body du POST, exemple 400 d'un thème inconnu). Un body sans `themes` reste valide.
6. **Nuage des tags** : `SELECT_ALL_LABELLED_ITEMS` lit les vrais thèmes de `people` au lieu de `'{}'::text[]`.
7. **Seeds** : thèmes donnés aux 116 personnes de `seeds.json` (1 à 3 chacune, déduits de leurs tags, de leur biographie et des gloses qui les citent), tableau validé avant d'écrire. `create_gloses_and_seeds.ts` les insère. `gloses_seeds.sql` n'a pas de personnes (seedées par `seed:database:ts` seulement) : rien à y faire, contrairement à ce que dit l'issue.
8. **Skill `add-people`** : choisir 1 à 3 thèmes comme `add-glose`. `.claude/skills/` est refusé en écriture au shell du sandbox, mais pas à l'outil d'édition : la skill est modifiée directement.
9. **Hors périmètre** : l'outil MCP (il n'expose pas les personnes), l'édition d'une personne, le flux RSS (#264).

## Modern Web Guidance

Skill lancée le 2026-12-31, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt.

| Besoin                    | Requête                          | Guides retenus                                      |
| ------------------------- | -------------------------------- | --------------------------------------------------- |
| Choix de plusieurs thèmes | `checkbox group multiple choice` | `forms`, `checkbox`                                 |
| Thèmes sur la carte       | `list of tags on card`           | `html`                                              |
| Filtre par thème          | —                                | aucun nouveau besoin : `ThemeFilter` reste tel quel |

Guides lus (`retrieve`) : `forms`, `checkbox`, `html`. Les points ci-dessous reprennent ce qui a été accepté pour les citations ; ce sont des propositions, à valider.

- Une case `<input type="checkbox" name="person-themes" value="…">` par thème, dans un `<fieldset>` dont la `<legend>` (« Thèmes ») est le premier enfant (Modern Web Guidance : forms).
- Chaque `<label>` juste après sa case, liée par `for`/`id` (Modern Web Guidance : forms ; checkbox).
- `accent-[#C4338E]`, sans `appearance: none` (Modern Web Guidance : checkbox). `accent-color` : Chrome 93, Safari 15.4, dans la cible du projet ; sinon la case native reste, ce qui suffit.
- Zone cliquable d'au moins 44 × 44 px par case et son libellé (`min-h-11`) (Modern Web Guidance : checkbox).
- Après un refus, les cases gardent leur état (`defaultChecked` depuis `refused`) ; après un succès, elles se décochent (le formulaire est remis à zéro par `useActionState`).
- Sur la carte, les thèmes dans un `<ul aria-label="Thèmes">` de `ThemePill`, rien quand la liste est vide (Modern Web Guidance : html, « use `<ul>` for list content »). Les tags de la carte restent tels quels.

## Étapes (TDD, un commit par étape)

- [x] 0. **Plan** : ce fichier, validé.
- [x] 1. **Migration** : `themes` sur `people` (`ADD COLUMN IF NOT EXISTS`), `people_themes_check` dans un bloc `DO`. `migrations.test.ts` : colonne présente après deux passages, thème inconnu refusé, `{}` par défaut.
- [x] 2. **Domaine et adaptateur Postgres** : `Person.themes`, `PersonInput.themes`, `createPerson` (décisions 1 et 2) ; `INSERT_PERSON`, `SELECT_ALL_PEOPLE`, `pg-person-repository.ts` (décision 4), la fake `inMemoryPersonRepository`. Un seul commit : le type `Person` change pour les deux. Tests du domaine, du use case et testcontainers (avec et sans thèmes, thème inconnu ignoré à la lecture). `INSERT_PERSON` sert aussi au seed TypeScript : il passe déjà les thèmes, `PersonSeed.themes` facultatif jusqu'à l'étape 9.
- [x] 3. **Nuage des tags** : `SELECT_ALL_LABELLED_ITEMS` lit `people.themes` (décision 6). Test testcontainers de `pg-labelled-item-reader`.
- [x] 4. **Presenter, contrôleur et client** : `PersonDto.themes`, schéma zod, `NewPersonRequest.themes: string[]`, `people-form-action.ts` lit `person-themes`. Tests : 201 avec et sans `themes`, 400 `invalid-person` pour un thème inconnu, 400 `invalid-request` pour `themes` qui n'est pas un tableau.
- [x] 5. **OpenAPI** : `themes` dans `Person` et le body du POST, exemples 400 (dont le thème inconnu) ; le corps du POST de la collection Postman ; le test de la spec reste vert.
- [x] 6. **Formulaire** : cases `person-themes` dans `people-form.tsx` (points Modern Web Guidance). Tests.
- [x] 7. **Carte et page** : thèmes sur la carte de `people-grid.tsx` ; `people.tsx` filtre sur les vrais thèmes, sans `withoutThemes` ni `NO_THEMES`. Tests de composant et de page.
- [x] 8. **E2E** : `insertPeople` accepte `themes` ; `read-people.spec.ts` : le test « nobody has a theme yet » devient un filtre qui garde la personne du thème choisi ; ajout d'une personne avec un thème puis filtre ; `tags.spec.ts` compte le thème d'une personne dans le nuage.
- [x] 9. **Seeds** : thèmes des 116 personnes (tableau validé le 2026-12-31) écrits dans `seeds.json` ; `create_gloses_and_seeds.ts` les insère, `PersonSeed.themes` devient obligatoire ; le test des thèmes de `seeds.json` couvre les personnes, et un test vérifie 1 à 3 thèmes par personne. Seed passé dans une base jetable : 116 personnes, toutes avec 1 à 3 thèmes.
- [x] 10. **Documentation** : skill `add-people` (format avec `themes`, règle des 1 à 3 thèmes, thèmes dans la vérification et le compte rendu), modifiée sur cette machine seulement : `.claude/` n'est pas suivi par git. `CLAUDE.md` inchangé : il ne décrit pas la slice des personnes.
- [x] 11. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test` (2042), `npm run test:db` (146), `npm run test:integration` (115). La skill `verify` n'a pas tourné : le serveur du port 3000 sert un autre code (ses personnes n'ont pas `themes`) et la base de dev n'a pas encore la colonne ; le formulaire, la carte et le filtre sont couverts par l'e2e sur le build de la branche. À faire sur la base de dev après le merge : `npm run database:migrations`, sinon `/api/people` répond 500.
