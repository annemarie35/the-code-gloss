# Plan — Lire les personnes en architecture hexagonale

> Issue [#201](https://github.com/annemarie35/the-code-gloss/issues/201) · branche `refactor/get-people-hexagonal`

## Contexte

Les gloses et les flux sont migrés. Les personnes sont la dernière ressource dans le flux en couches. Ce plan migre leur lecture, comme [celle des gloses](get-gloses-refactoring.md) :

```
pages/people.tsx ─▶ src/actions/people-actions.ts (getAllPeople, httpClient)
   ─▶ GET /api/people ─▶ src/lib/service/get-people.ts (getPeopleInMemory)
                            ─▶ infra/repositories/person_repository.ts (selectAllPeople) ─▶ PostgreSQL
```

Défauts de ce flux :

- **Un cast à la place d'une conversion** : `data as Person`. Le type annonce un `first_name` et un `created_at` toujours présents, alors que les deux colonnes acceptent `NULL`.
- **Un ordre non garanti** : `SELECT *` sans `ORDER BY`.
- **Le service importe son repository**, et la route ne traduit ni ne journalise une erreur de la base.
- **Les noms des colonnes SQL vont jusqu'aux composants** : `first_name`, `year_of_birth`, `created_at`.
- **Une personne sans date** s'affiche « Ajouté le 01 janvier 1970 ».

**Périmètre** : `GET /api/people` et l'affichage de la page `/people`. L'ajout et la suppression restent dans le flux en couches, donc `people-actions.ts`, `src/lib/http.ts`, `person_repository.ts` et `Types/Person.ts` aussi.

Ce qui existe déjà et qu'on réutilise : `orInternalError`, `httpRequest`, `container.ts`, le support e2e et la page `/people` avec ses composants.

## Cible

```
pages/people.tsx ─▶ client/api/people-api.ts (listPeople, httpRequest)
   ─▶ GET /api/people ─▶ peopleController.list ─▶ usecases/people/list-people.ts
                                                     ─▶ ports/person-repository ◀─ pgPersonRepository ─▶ PostgreSQL
```

## Décisions

1. **Les tests Playwright d'abord, sur le code actuel.** Ils passent avant le refactoring, puis à chaque étape sans être modifiés. Le message d'erreur y est cherché par son début (« Une erreur est survenue »), car la décision 6 en change la fin.
2. **L'ajout et la suppression sont dans le filet**, même s'ils ne sont pas migrés : la page recharge la liste après un ajout et supprime une carte par son `id`. Les deux dépendent de la forme des données lues.
3. **Une nouvelle entité `src/core/domain/person/Person.ts`**, en camelCase, avec `createdAt: Date | null`. C'est le choix retenu pour les gloses dans #198, fait ici dès le départ. Les champs facultatifs restent `string | null`, et un prénom `NULL` devient `''`. L'ancien `Types/Person.ts` sert encore à l'ajout et aux seeds : il partira avec eux.
4. **`GET /api/people` renvoie un DTO en camelCase** (`firstName`, `blogUrl`, `yearOfBirth`, `createdAt`…), comme les gloses et les flux. `createdAt` est un texte ISO, ou `null` comme les autres champs absents. La route et la page basculent dans le même commit. Le corps du `POST` garde ses noms actuels.
5. **Les personnes sont triées par id**, comme les gloses. Changé après la fin du plan : les dernières créées d'abord (`created_at DESC NULLS LAST, id DESC`), ce qui a modifié l'ordre attendu par deux tests Playwright.
6. **La page affiche l'erreur reçue**, comme l'accueil. La 429 de la lecture donne « Trop de lectures des personnes, réessaie dans une minute », avec le code `too-many-reads`.
7. **Deux défauts d'affichage corrigés au passage**, comme pour les gloses : pas de date si elle est absente, pas de pastille vide pour un tag vide.
8. **Limite de débit inchangée** : 60 par minute sur le compteur partagé `ip` (#159).

**Hors périmètre**, à reprendre avec la migration de l'ajout et de la suppression :

- `POST` et `DELETE` n'ont pas de limite de débit, et un corps qui n'est pas du JSON provoque une 500 ;
- la page retire la carte même quand la suppression échoue, par exemple en lecture seule sur Fly ;
- les deux exceptions de `toleratedCoreImports` (`add-person.ts`, `delete-person.ts`).

## Étapes (TDD : test rouge → code → vert)

### Filet de sécurité, avant de toucher au code de production

- [x] 1. **Support e2e** (`integration-tests/support/prepare-database.ts`)
    - `E2ePerson`, `clearPeople(connection)` et `insertPeople(connection, people)`, toujours sur `code_gloss_e2e`, comme pour les gloses.
    - Tests dans `__tests__/integration-tests/support/prepare-database.test.ts` (`npm run test:db`) : tous les champs sont insérés, et la base nommée par la connexion n'est jamais touchée.
- [x] 2. **Tests Playwright** (`integration-tests/read-people.spec.ts`), verts sur le code actuel
    - Une personne complète : nom, pseudo, biographie, année de naissance, date d'ajout, tags, liens Blog et LinkedIn avec leur `href`.
    - Une personne avec seulement un prénom, un tag et une date : ni pseudo, ni lien, ni « null » affiché.
    - Plusieurs personnes : toutes les cartes, dans l'ordre d'insertion.
    - Table vide : aucune carte, aucun message d'erreur, et le chargement se termine.
    - API en erreur (`page.route` répond 500) : le message d'erreur s'affiche.
    - Ajout par le formulaire : la nouvelle carte apparaît sans recharger la page, les autres restent.
    - Suppression : la carte disparaît, et elle est toujours absente après un rechargement.
    - Dates insérées à midi UTC. Vérifier que chaque cas peut échouer avec une panne volontaire, puis l'annuler.
    - Fait : dix pannes volontaires (pseudo, biographie, date, liens, ordre, erreur masquée, erreur sur table vide, rechargement après l'ajout, suppression non enregistrée ou trop large), chacune fait échouer le bon test.
- [x] 3. **Point de départ** : `npm run test`, `npm run test:db` et `npm run test:integration` verts, commités avant l'étape 4.

### Cœur

- [x] 4. **Entité, port et use case**
    - `src/core/domain/person/Person.ts` (type seul) et `src/core/ports/person-repository.ts` avec `findAll(): Promise<Person[]>`. Pas de fichier de test : ils ne déclarent que des types.
    - `src/core/usecases/people/list-people.ts` : `({ personRepository }) => async () => personRepository.findAll()`, sans `Result`, car aucune erreur n'est attendue.
    - Fake `inMemoryPersonRepository` et `aPerson` dans `__tests__/fakes/`. Tests : toutes les personnes, liste vide.
    - Règle no-throw (ADR 003) étendue à `src/core/usecases/people/**` et `src/core/domain/person/**`, avec ses cas dans `__tests__/eslint.config.test.ts`.

### Adaptateurs

- [x] 5. **`pgPersonRepository`** (`src/infrastructure/postgres/pg-person-repository.ts`)
    - `SELECT_ALL_PEOPLE` nomme ses colonnes et trie par id. L'ancien flux s'en sert aussi jusqu'à l'étape 8, et reçoit les mêmes champs.
    - Tests testcontainers (`npm run test:db`) : conversion de chaque champ, colonnes `NULL`, ordre après la mise à jour d'une ligne.
- [x] 6. **Presenter, contrôleur et container**, sans changer la route
    - `src/adapters/presenters/person-presenter.ts` : `PersonDto` et `toPersonDto`.
    - `src/adapters/api/people-controller.ts` : `list` répond 200 `{ message, people }`, et une exception donne une 500 journalisée par `orInternalError`.
    - `container.ts` : `peopleController`, avec `listPeople({ personRepository })`.

### Bascule

- [x] 7. **`GET /api/people` et la page**, en un seul commit (décision 4)
    - Route : limite de débit, puis `container.peopleController.list(req, res)`. Les branches `POST` et `DELETE` ne changent pas.
    - Client : `listPeople()` dans `src/client/api/people-api.ts`, qui renvoie `{ people, error }`. Tests : succès, erreur avec et sans `code`, réseau coupé.
    - `messageOf` est déjà copié dans `gloses-api.ts` et `feeds-api.ts` : le déplacer dans `http-client.ts` plutôt que d'en faire une troisième copie.
    - `pages/people.tsx`, `PeopleList` et `PeopleGrid` passent à `PersonDto`, avec les décisions 6 et 7.
    - `npm run test:integration` vert, specs inchangées.

### Fin

- [x] 8. **Suppression de l'ancien flux de lecture**, avec les tests correspondants
    - `src/lib/service/get-people.ts`, `selectAllPeople` dans `person_repository.ts`, `getAllPeople` et `People` dans `people-actions.ts`.
    - Chercher les appelants restants avant chaque suppression.
- [x] 9. **Documentation**
    - `ARCHITECTURE.md` : tranches migrées, flux en couches réduit à l'ajout et à la suppression des personnes, exemples qui citent `get-people.ts`.
    - `CLAUDE.md` (`src/actions/`, fonctions du support e2e), `documentation/architecture.md`, `documentation/architecture-cible.md`.
    - Collection Postman : réponse de `GET /api/people` et sa 429.
    - Une entrée dans `documentation/journal.md`.
- [x] 10. **Vérifications finales**
    - `npm run test`, `npm run test:db`, `npm run test:integration`, `npm run type-check`, `npm run lint`.
    - `/verify` sur la base de dev : liste complète, ajout puis suppression d'une personne `verify-…`, réseau coupé.
    - Déplacer ce plan dans `plans/done/`.

## Risques

- **Compteur de débit partagé par les specs** : les lectures des personnes, des gloses, des flux et du RSS comptent sur la même clé `ip`, avec des plafonds de 60 et 30 par minute. Garder peu de chargements de page par test. Le nom `read-people.spec.ts` fait passer cette spec après `feeds` et `read-gloses`, qui ont les plafonds les plus bas.
- **Deux types `Person` pendant la transition** : `domain/person/Person.ts` pour la lecture, `domain/Types/Person.ts` pour l'ajout et les seeds. Vérifier le chemin à chaque import.
- **Clients de `GET /api/people`** : le seul connu est la page `/people`. Un client externe qui lirait `first_name` ne le trouverait plus.
- **Travail en parallèle** : #193 (passkey) touchera les écritures de `pages/api/people.ts`, et `refactor/glose-created-at` (#198) des fichiers voisins. Conflits probables dans la documentation, faibles dans le code.

## Ordre conseillé

1 → 2 → 3 (filet), 4 (cœur), 5 → 6 (adaptateurs), 7 (bascule), puis 8 → 9 → 10. Un commit par étape, type-check et tests verts à chaque commit.
