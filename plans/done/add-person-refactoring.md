# Plan — Ajouter une personne en architecture hexagonale

> Issue [#203](https://github.com/annemarie35/the-code-gloss/issues/203) · branche `refactor/add-person-hexagonal`

## Contexte

C'est la dernière action du flux en couches, après la [lecture](get-people-refactoring.md) et la [suppression](delete-person-refactoring.md) des personnes :

```
components/people-form.tsx ─▶ src/actions/people-actions.ts (addPerson, httpClient)
   ─▶ POST /api/people ─▶ src/core/domain/usecases/add-person.ts
                             ─▶ infra/repositories/person_repository.ts ─▶ PostgreSQL
```

Rien ne valide la personne. Réponses du `POST` actuel, mesurées sur la base e2e :

| Corps envoyé                                           | Réponse actuelle | Attendu               |
| ------------------------------------------------------ | ---------------- | --------------------- |
| Personne valide, en `application/json`                 | 500              | 201                   |
| JSON illisible                                         | 500              | 400 `invalid-request` |
| `null`                                                 | 201, ligne vide  | 400 `invalid-request` |
| `{}`                                                   | 201, ligne vide  | 400 `invalid-person`  |
| Année en texte                                         | 500              | 400 `invalid-request` |
| Prénom de 101 caractères, année `99999`, caractère NUL | 500              | 400 `invalid-person`  |
| `blog_url: "javascript:alert(1)"`                      | 201              | 400 `invalid-person`  |

Autres défauts :

- **Le visiteur ne sait jamais pourquoi un ajout est refusé** : `httpClient` jette le statut et le message, et le formulaire affiche un texte générique, même en lecture seule sur Fly.
- **Un ajout refusé vide une partie du formulaire** : la biographie et le pseudo sont perdus, le prénom, le nom et les tags restent.
- **Aucune limite de débit.**
- **Une personne sans prénom a un titre mal formé** : une espace avant le nom, ou un titre vide.

Modèle : l'ajout d'une glose (`createGlose`, `addGlose`, `glosesController.add`).

## Cible

```
components/people-form.tsx ─▶ components/people-form-action.ts ─▶ client/api/people-api.ts (addPerson, httpRequest)
   ─▶ POST /api/people ─▶ peopleController.add ─▶ usecases/people/add-person.ts ─▶ domain/person/NewPerson.ts (createPerson)
                             │                       ─▶ ports/person-repository ◀─ pgPersonRepository ─▶ PostgreSQL
                             └─ parse-body.ts (zod)  ─▶ ports/clock ◀─ systemClock
```

## Gestion des erreurs

Les règles de l'[ADR 003](../../documentation/adr/003-error-handling-result-vs-exceptions.md), illustrées par [gestion-erreurs.md](../../documentation/gestion-erreurs.md) : une erreur attendue est une valeur `Result`, une exception est réservée à l'imprévu, et le client décide sur `code`, jamais sur le texte.

| Cas                                                                 | Créé par                           | `code`            | HTTP             | Formulaire                                               |
| ------------------------------------------------------------------- | ---------------------------------- | ----------------- | ---------------- | -------------------------------------------------------- |
| Champ obligatoire vide, texte trop long, URL ou année invalide, NUL | `createPerson`                     | `invalid-person`  | 400              | message du domaine, ex. « Le prénom est obligatoire »    |
| JSON illisible, corps qui n'est pas un objet, champ du mauvais type | controller, avec zod               | `invalid-request` | 400              | message de l'API                                         |
| Plus de 10 ajouts par minute                                        | route                              | `too-many-people` | 429              | « Trop de personnes ajoutées, réessaie dans une minute » |
| Lecture seule                                                       | route                              | `read-only`       | 403              | « Le site est en lecture seule pour le moment »          |
| Autre origine, mauvaise méthode                                     | route                              | aucun             | 403 · 405        | texte générique                                          |
| Base en panne, erreur SQL, bug                                      | n'importe où, exception            | aucun             | 500, journalisée | texte générique                                          |
| Réseau coupé                                                        | `http-client.ts` (`kind: network`) | aucun             | —                | texte générique                                          |

- Seule la table `person-error-status.ts` traduit un `kind` en statut : un `kind` sans statut fait échouer `npm run type-check`.
- `save` renvoie une `Person`, sans `Result` : aucune contrainte de la table ne donne d'erreur attendue (deux personnes peuvent avoir le même nom).

## Décisions

1. **Zod vérifie la forme, le domaine garde les règles métier** (#204). `src/adapters/api/parse-body.ts` lit un texte JSON ou un objet déjà lu par Next, avec un schéma et `safeParse`, et renvoie un `Result` : la deuxième brique de #204, après `parse-id.ts`.
    - Le schéma accepte un champ absent ou `null` : c'est `createPerson` qui dit « Le prénom est obligatoire ».
    - Un champ du mauvais type donne « Champ invalide : yearOfBirth ». Les erreurs de zod ne sortent jamais telles quelles.
    - Un champ inconnu est ignoré, comme aujourd'hui.
    - Les gloses, les flux et les questions passeront à ce module dans #204, pas ici.
2. **Le corps du `POST` passe en camelCase** (`firstName`, `blogUrl`, `yearOfBirth`…), comme la réponse du `GET`. La route et le formulaire basculent dans le même commit. La réponse devient `201 { message, person }`, comme pour les gloses.
3. **Règles de `createPerson`**, texte sans espaces autour, champ facultatif vide → `null` :
    - prénom, nom et tags obligatoires, comme dans le formulaire ;
    - longueurs des colonnes : 100 caractères pour les noms et le pseudo, 200 pour les tags, 500 pour les URL ;
    - biographie de 2000 caractères au plus. La colonne n'a pas de limite, et la plus longue des seeds en a 272 ;
    - URL en `http` ou `https` seulement : elles deviennent des liens cliquables, et `<input type="url">` accepte `javascript:` ;
    - année de naissance entière, pas dans le futur, et au moins `-32768`, la limite de la colonne.
4. **Limite de débit : 10 ajouts par minute et par IP**, comme pour les gloses, sur le compteur `${ip}:person-add`, après la lecture seule et l'origine.
5. **Un ajout refusé garde toute la saisie.** Après un succès, le formulaire se vide entièrement : le prénom, le nom et les tags restaient remplis, et un second clic ajoutait un doublon (changé après la revue de la PR).
6. **Pas de validation en double dans le navigateur** : le formulaire garde ses champs `required`, et affiche le message de l'API pour le reste.
7. **Les seeds gardent leur format** (`first_name`…) : `PersonSeed` devient un type écrit dans `infra/import_json_file.ts`, à la place de `Types/Person.ts`.

**Hors périmètre** : les autres entrées de l'API avec zod (#204), la confirmation de suppression (#207), le compteur partagé par les lectures (#159), l'authentification (#193), et les doublons de personnes.

## Étapes (TDD : test rouge → code → vert)

### Filet de sécurité, avant de toucher au code de production

- [x] 1. **Tests Playwright de l'ajout** (`integration-tests/read-people.spec.ts`), verts sur le code actuel
    - Existait : un ajout affiché sans recharger la page.
    - Ajoutés : tous les champs, relus après un rechargement ; les champs obligatoires seuls, sans « null » affiché ; un ajout en erreur, avec un message et les autres cartes toujours là.
    - Fait : huit pannes volontaires (pseudo, année, liens inversés, texte « null », date, ajout non enregistré, erreur masquée, échec annoncé comme un succès), chacune fait échouer le bon test.
    - Ces tests restent inchangés jusqu'à la fin.

### Cœur

- [x] 2. **`createPerson` et ses erreurs**
    - `src/core/domain/person/person-errors.ts` : `InvalidPerson` (`kind: 'invalid-person'`), `PersonError` et la fabrique `invalidPerson`.
    - `src/core/domain/person/NewPerson.ts` : types `PersonInput` et `NewPerson`, fonction `createPerson(input, now): Result<NewPerson, InvalidPerson>`.
    - Tests : chaque règle de la décision 3, aux limites exactes. Les longueurs comptent les caractères comme PostgreSQL (100 emojis acceptés).
    - Toutes les personnes de `seeds.json` respectent ces règles : un test le vérifie.
    - Le comptage des caractères et la détection de NUL sont dans `NewGlose.ts` : les sortir dans `src/core/shared/`, sans changer les tests des gloses.
- [x] 3. **Port, use case et Postgres**
    - `save(person: NewPerson): Promise<Person>` dans `PersonRepository`, et dans le fake.
    - `src/core/usecases/people/add-person.ts` : `({ personRepository, clock }) => async (input) => Result<Person, InvalidPerson>`. Une personne invalide n'est pas enregistrée.
    - `INSERT_PERSON` renvoie la ligne (`RETURNING …`). Les seeds s'en servent aussi et ignorent le résultat.
    - Tests testcontainers (`npm run test:db`) : tous les champs, champs facultatifs à `null`, textes aux longueurs maximales.

### Adaptateurs

- [x] 4. **`parse-body.ts`** (décision 1)
    - Tests : texte JSON, objet déjà lu, JSON illisible, `null`, tableau, nombre, corps absent, champ du mauvais type, champ inconnu ignoré.
- [x] 5. **`peopleController.add`, `person-error-status.ts` et container**, sans changer la route
    - 201 avec le DTO, 400 `invalid-request` sans appeler le use case, 400 `invalid-person`, 500 journalisée sans son message.

### Bascule

- [x] 6. **Route, client et formulaire**, en un seul commit (décision 2)
    - Route : lecture seule, origine, limite de débit, puis `container.peopleController.add(req, res)`.
    - Client : `addPerson(input)` dans `people-api.ts`, qui renvoie `{ person, error }`. Tests : succès, erreur avec et sans `code`, réseau coupé.
    - `src/components/people-form-action.ts`, sur le modèle de `gloss-terms-form-action.ts`.
    - Formulaire : il garde la saisie après un refus (décision 5).
    - `transformPeople` n'ajoute plus d'espace devant un nom sans prénom, pour les lignes déjà en base.
    - Playwright, en plus du filet : un prénom trop long affiche le message du domaine, garde la biographie saisie et n'ajoute personne.

### Fin

- [x] 7. **Suppression du flux en couches**, avec les tests correspondants
    - `src/actions/`, `src/lib/http.ts`, `src/core/domain/usecases/`, `src/core/domain/Types/Person.ts`, `infra/repositories/`.
    - `pino` et `pino-pretty`, que seul `src/lib/http.ts` utilise.
    - Le mécanisme `toleratedCoreImports` d'`eslint.config.mjs` et ses tests : le cœur n'a plus d'exception.
    - Chercher les appelants restants avant chaque suppression.
- [x] 8. **Documentation**
    - `ARCHITECTURE.md` : retirer la section « Layered architecture », ses règles de nommage et l'exception du cœur ; ajouter la règle « zod pour la forme, domaine pour les règles ».
    - `documentation/gestion-erreurs.md` : le tableau des personnes ci-dessus. ADR 003 : une note datée, les personnes sont migrées et il n'y a plus qu'un style.
    - `CLAUDE.md`, `documentation/architecture.md`, `documentation/architecture-cible.md`, collection Postman, `documentation/journal.md`.
    - Cocher dans #204 ce que l'étape 4 a fait.
- [x] 9. **Vérifications finales**
    - `npm run test`, `npm run test:db`, `npm run test:integration`, `npm run type-check`, `npm run lint`, `npm run build`.
    - Le seed TypeScript sur une base jetable, jamais sur la base de dev.
    - `/verify` avec des personnes `verify-…` seulement : ajout, refus, réseau coupé. Comparer le nombre de personnes avant et après.
    - Déplacer ce plan dans `plans/done/`.

## Risques

- **Écrire dans la base de dev** : les tests unitaires ne peuvent plus l'atteindre (`vitest.config.mts`), mais `/verify` écrit dedans. Préfixer par `verify-` et nettoyer même si le script échoue.
- **Limite de débit en e2e** : les specs partagent une IP. Rester sous 10 ajouts par minute sur toute la suite : quatre aujourd'hui, dont un intercepté avant le serveur.
- **Clients du `POST`** : le seul connu est le formulaire. Un client externe qui enverrait `first_name` recevrait « Le prénom est obligatoire ».
- **Conflits** : #207 touchera aussi `people-grid.tsx`, et #193 la même route.

## Ordre conseillé

1 (filet), 2 → 3 (cœur), 4 → 5 (adaptateurs), 6 (bascule), puis 7 → 8 → 9. Un commit par étape, type-check et tests verts à chaque commit.
