# Plan — Supprimer une personne en architecture hexagonale

> Issue [#205](https://github.com/annemarie35/the-code-gloss/issues/205) · branche `refactor/delete-person-hexagonal`

## Contexte

La lecture des personnes est migrée ([plan](done/get-people-refactoring.md)), leur suppression passe encore par le flux en couches :

```
pages/people.tsx ─▶ src/actions/people-actions.ts (deletePerson, httpClient)
   ─▶ DELETE /api/people ─▶ src/core/domain/usecases/delete-person.ts
                               ─▶ infra/repositories/person_repository.ts ─▶ PostgreSQL
```

Défauts de ce flux :

- **`?id=12abc` supprime la personne 12** : `parseInt` ignore ce qui suit les chiffres.
- **La carte disparaît même quand la suppression échoue**, sans message : la page ignore l'erreur renvoyée. Sur Fly, en lecture seule, la personne semble supprimée puis revient au rechargement.
- **Aucune limite de débit.**
- **Une lecture en retard peut remettre une personne supprimée à l'écran**, ou écraser une liste plus récente.
- **Une erreur de la base n'est ni traduite ni journalisée** par notre code.
- **Le use case importe son repository** depuis `infra/` : une des deux dernières exceptions à la règle de dépendance du cœur.

**Périmètre** : `DELETE /api/people` et le bouton « Supprimer ». L'ajout est dans #203 : `addPerson`, `insertPerson`, `Types/Person.ts`, `src/lib/http.ts` et `src/actions/` restent donc en place.

Modèle : la suppression d'un abonnement (`unsubscribeFromFeed`, `feedsController.unsubscribe`).

## Cible

```
pages/people.tsx ─▶ client/api/people-api.ts (deletePerson, httpRequest)
   ─▶ DELETE /api/people ─▶ peopleController.delete ─▶ usecases/people/delete-person.ts
                                                          ─▶ ports/person-repository ◀─ pgPersonRepository ─▶ PostgreSQL
```

## Décisions

1. **Supprimer une personne qui n'existe pas répond 200**, comme pour les flux et comme aujourd'hui : le résultat voulu est atteint. Une personne déjà supprimée dans un autre onglet disparaît donc de l'écran sans erreur. Le use case renvoie `Promise<void>`, sans `Result`, car aucune erreur n'est attendue.
2. **`parseId` devient un module partagé, écrit avec zod** (`src/adapters/api/parse-id.ts`) : la première brique de #204. Il remplace la fonction privée de `feeds-controller.ts`, au lieu d'en faire une copie.
    - Accepté : un entier positif, dans les limites d'un `integer` Postgres.
    - Le texte est vérifié avant la conversion : `z.coerce.number()` accepterait `1e3` ou `" 1 "`.
    - Seul changement pour les flux : un id trop grand donne une 400.
3. **Limite de débit : 30 suppressions par minute et par IP**, sur un compteur dédié (`${ip}:person-delete`), après le contrôle de lecture seule et celui de l'origine. C'est plus que les 10 ajouts de gloses, car supprimer plusieurs cartes à la suite est un usage normal. Réponse 429 `too-many-deletions`.
4. **L'erreur de suppression s'affiche dans la carte**, près du bouton. Le message de la page est au-dessus de la grille : avec des centaines de cartes, il serait hors de l'écran.
5. **La page retient les id supprimés** et les retire de toute liste reçue ensuite. Ignorer simplement les lectures lancées avant une suppression, comme le propose l'issue, perdrait une personne ajoutée juste avant. Un id n'est jamais réutilisé (`SERIAL`). Entre deux lectures, seule la dernière lancée compte.
6. **Mêmes réponses en cas de succès** : 200 `{ message: 'Personne supprimée avec succès' }`. Un id invalide donne 400 « Identifiant de personne invalide », avec le code `invalid-request`.

**Hors périmètre** :

- l'ajout d'une personne (#203) et le nettoyage final du flux en couches, qui se fera avec lui ;
- la lecture du corps des requêtes avec zod (reste de #204) ;
- le compteur partagé par les lectures (#159) et l'authentification (#193) ;
- une confirmation avant de supprimer.

## Étapes (TDD : test rouge → code → vert)

Le filet de sécurité existe déjà : `integration-tests/read-people.spec.ts` supprime une personne, puis recharge la page. Ce test passe à chaque étape sans être modifié.

### Cœur et adaptateurs

- [x] 1. **Port, use case et fake**
    - `delete(id: number): Promise<void>` dans `PersonRepository`.
    - `src/core/usecases/people/delete-person.ts`, testé par l'état de `inMemoryPersonRepository` : la bonne personne disparaît, les autres restent, un id inconnu ne change rien.
    - `pgPersonRepository.delete`, dans le même commit puisque le port l'exige. Mêmes cas contre un vrai Postgres (`npm run test:db`).
- [x] 2. **`parseId` partagé** (décision 2)
    - Tests : `1` et `2147483647` acceptés ; `12abc`, `0`, `-1`, `1.5`, `1e3`, `" 1 "`, une chaîne vide, `2147483648`, un paramètre absent ou répété refusés.
    - `feeds-controller.ts` l'utilise. Ses tests existants ne changent pas, avec un cas en plus pour l'id trop grand.
    - Confirmé avant la correction : `GET /api/feeds/99999999999/items` répondait 500.
- [x] 3. **`peopleController.delete` et container**, sans changer la route
    - 200, 400 sans appeler le use case, et 500 journalisée par `orInternalError`.

### Bascule

- [x] 4. **Route `DELETE /api/people`** : lecture seule, origine, limite de débit, puis `container.peopleController.delete(req, res)`.
    - Tests : délégation, 403 avant de compter, 429 sans suppression.
- [x] 5. **Client et page**
    - `deletePerson(id)` dans `people-api.ts`, qui renvoie `{ error }`. Tests : succès, erreur avec et sans `code`, réseau coupé.
    - Page : la carte reste en cas d'échec, avec le message (décision 4), qui disparaît à la tentative suivante.
    - Page : une lecture en retard ne remet pas une personne supprimée, et n'écrase pas une lecture plus récente (décision 5).
    - Playwright : une suppression refusée (`page.route` répond 403 `read-only`) garde la carte et affiche le message. Ce test échoue sur le code actuel.

### Fin

- [x] 6. **Suppression de l'ancien flux**, avec les tests correspondants
    - `deletePerson` et `DeletePersonResult` dans `people-actions.ts`, `deletePerson` dans `person_repository.ts`, `src/core/domain/usecases/delete-person.ts`.
    - Son exception dans `toleratedCoreImports`, et les cas de `__tests__/eslint.config.test.ts` qui s'en servent.
- [ ] 7. **Documentation**
    - `ARCHITECTURE.md` et `CLAUDE.md` : seul l'ajout d'une personne reste dans le flux en couches.
    - `documentation/architecture.md`, `documentation/architecture-cible.md`, collection Postman (statuts et codes du `DELETE`), `documentation/journal.md`.
    - Cocher dans #204 ce que l'étape 2 a fait.
- [ ] 8. **Vérifications finales**
    - `npm run test`, `npm run test:db`, `npm run test:integration`, `npm run type-check`, `npm run lint`.
    - `/verify` sur la base de dev, avec des personnes `verify-…` seulement : suppression réussie, `?id=<id>abc` refusé sans rien supprimer, réseau coupé.
    - Déplacer ce plan dans `plans/done/`.

## Risques

- **Supprimer de vraies données de dev** pendant les vérifications : ne viser que des lignes `verify-…`, et comparer le nombre de personnes avant et après.
- **Limite de débit en e2e** : les specs partagent une IP, mais le compteur dédié ne compte que les suppressions, peu nombreuses.
- **Conflits** : #203 touchera la même route, le même port et la même page. Faire l'une après l'autre. #193 (passkey) ajoutera une garde aux mêmes écritures.

## Ordre conseillé

1 → 2 → 3 (serveur), 4 → 5 (bascule), puis 6 → 7 → 8. Un commit par étape, type-check et tests verts à chaque commit.
