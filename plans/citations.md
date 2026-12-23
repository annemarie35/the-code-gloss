# Plan — Citations avec leur auteur, leur source et leur date

> Issue [#233](https://github.com/annemarie35/the-code-gloss/issues/233) · branche `feat/quotes`

## Contexte

On garde les citations marquantes du software engineering à côté des gloses et des personnes. Nouvelle slice `quote`, écrite de l'intérieur vers l'extérieur (ARCHITECTURE.md, « Adding a slice »), sur le modèle de la slice `person` :

```
pages/quotes.tsx ─▶ client/api/quotes-api.ts ─▶ pages/api/quotes.ts ─▶ adapters/api/quotes-controller.ts
   ─▶ usecases/quotes/{list-quotes,add-quote,delete-quote} (domain/quote) ─▶ ports/quote-repository ◀─ infrastructure/postgres/pg-quote-repository
```

## Décisions (validées le 2026-12-22)

1. **Date : une année seule**, facultative, comme `introduction_year` des gloses et `year_of_birth` des personnes. Une citation est souvent datée à l'année près (« 1978 »), et une date complète obligerait à inventer un jour et un mois. Champ `year` dans le domaine, le DTO et l'API (au lieu de `date` dans l'issue, puisque ce n'est pas une date), colonne `year SMALLINT`.
2. **Règles du domaine** (`createQuote(input, now)` renvoie un `Result`, erreur `invalid-quote`) :
    - `text` obligatoire après `trim`, au plus 1000 caractères
    - `author` obligatoire après `trim`, au plus 200 caractères
    - `source` facultative, au plus 500 caractères, texte libre (une URL y reste du texte : pas de lien cliquable)
    - `year` facultative : entier, au moins 1, au plus l'année de `now` sur le fuseau le plus à l'est (`latestYearOnEarth`, comme `checkYearOfBirth`)
    - caractère NUL refusé dans chaque texte (`hasNul`), longueurs comptées avec `characterCount`
3. **Table `quotes`** : `id SERIAL`, `text VARCHAR(1000) NOT NULL`, `author VARCHAR(200) NOT NULL`, `source VARCHAR(500)`, `year SMALLINT CHECK (year > 0)`, `created_at TIMESTAMP WITH TIME ZONE NOT NULL`, dans un `CREATE TABLE IF NOT EXISTS`. Comme pour les gloses, la limite haute de l'année reste au domaine : `now()` n'a pas sa place dans un `CHECK`.
4. **Liste** : de la plus récente à la plus ancienne (`ORDER BY created_at DESC, id DESC`).
5. **Route** `src/pages/api/quotes.ts` : GET (60/min, `too-many-reads`), POST (10/min, `${ip}:quote-add`, `too-many-quotes`), DELETE `?id=` (30/min, `${ip}:quote-delete`, `too-many-deletions`). Écritures : `READ_ONLY` puis même origine, comme `people.ts`.
6. **Suppression** : on extrait de `person-deletion.tsx` un composant générique `deletion-dialog.tsx` (nom affiché, message d'échec), que `PersonDeletion` et la carte de citation utilisent. Écarté : copier `person-deletion.tsx` (deux dialogues à tenir à jour, déjà passés par le guide `dialog` en #207). Le comportement de `PersonDeletion` ne change pas : ses tests restent verts sans modification.
7. **Hors périmètre** : le lien de l'auteur vers une fiche `people`, les seeds de citations, l'outil MCP.

## Modern Web Guidance

Skill lancée le 2026-12-22, CLI `modern-web-guidance@1.0.4`, `--telemetry=false`, depuis la racine du dépôt (cache npm temporaire : le sandbox interdit l'écriture dans `~/.npm`).

| Besoin                      | Requête                          | Guides retenus                                                                       |
| --------------------------- | -------------------------------- | ------------------------------------------------------------------------------------ |
| Affichage d'une citation    | `quotation blockquote markup`    | `html`, `card` (aucun guide sur `<blockquote>`)                                      |
| Erreurs du formulaire       | `form validation error messages` | `forms`, `required-field-feedback`, `accessible-error-announcement`                  |
| Année facultative           | `optional date input field`      | `forms` (`capture-location-agnostic-data` parle de Temporal, inutile pour un entier) |
| Confirmation de suppression | `confirmation modal dialog`      | `dialog`, déjà appliqué par `person-deletion.tsx` (#207)                             |

Guides lus (`retrieve`) : `forms`, `required-field-feedback`, `accessible-error-announcement`, `html`, `card`.

### Affichage

```html
<ul>
    <li>
        <article>
            <figure>
                <blockquote><p>« Le seul moyen d'apprendre un nouveau langage… »</p></blockquote>
                <figcaption>
                    — Dennis Ritchie, créateur du langage C
                    <cite>The C Programming Language</cite>, <time datetime="1978">1978</time>
                </figcaption>
            </figure>
            <footer><button>Supprimer</button></footer>
        </article>
    </li>
</ul>
```

- Les citations dans un `<ul>` (Modern Web Guidance : html). Proposition, à valider.
- Chaque citation dans un `<article>`, l'action de suppression dans un `<footer>` (Modern Web Guidance : card). Proposition, à valider. On s'écarte du guide `card` sur l'en-tête (une citation n'a pas de titre) et sur les `@container` (hors périmètre).
- `<figure>` + `<blockquote>` + `<figcaption>` : le motif du HTML pour une citation attribuée. `<cite>` porte le titre de l'œuvre (la source), pas le nom de l'auteur, selon la spécification HTML. Ces points ne viennent pas d'un guide.
- La ligne de la source et de l'année n'existe pas quand les deux sont vides ; seul ce qui est renseigné s'affiche. Tout est rendu en texte par React, jamais en HTML.

### Formulaire

- `text` dans un `<textarea>`, `author` et `source` en `<input type="text">`, avec `required` et `maxlength` alignés sur le domaine (Modern Web Guidance : forms). Proposition, à valider.
- Astérisque `<span aria-hidden="true">*</span>` dans le libellé des champs obligatoires, expliqué une fois avant le formulaire (« Les champs marqués * sont obligatoires ») (Modern Web Guidance : required-field-feedback). Proposition, à valider.
- Bouton Ajouter **toujours actif** : un clic laisse le navigateur signaler les champs vides et y mettre le focus (Modern Web Guidance : required-field-feedback). Proposition, à valider. On s'écarte ici de `people-form.tsx`, qui désactive le bouton tant que le formulaire est incomplet.
- Année : `<input type="text" inputmode="numeric" pattern="\d{1,4}" maxlength="4">` plutôt que `type="number"`, avec une aide liée par `aria-describedby` (« Facultatif, par exemple 1978 ») (Modern Web Guidance : forms), comme le formulaire des gloses. Proposition, à valider.
- Message d'erreur du serveur sous le formulaire dans un `role="alert"`, message de succès dans un `role="status"` (Modern Web Guidance : forms, section 7). Proposition, à valider.
- Style `:user-invalid` et synchronisation d'`aria-invalid` par un script (Modern Web Guidance : required-field-feedback, accessible-error-announcement) : **non retenu** ici, aucun formulaire du site ne le fait encore ; l'issue [#214](https://github.com/annemarie35/the-code-gloss/issues/214) traite l'accessibilité des formulaires.

Le refus `invalid-quote` reste visible dans l'e2e malgré `required` : un texte fait d'espaces passe `required` et le domaine le refuse après `trim`.

## Étapes (TDD, un commit par étape)

- [x] 0. **Plan** : ce fichier, validé.
- [x] 1. **Migration** : table `quotes` dans `migrations.sql`. `migrate.test.ts` (testcontainers) : la table existe après deux passages, et la base refuse une année < 1.
- [x] 2. **Entité et erreurs** : `src/core/domain/quote/Quote.ts`, `NewQuote.ts` (`createQuote`, `QuoteInput`), `quote-errors.ts`. Tests de toutes les règles de la décision 2. Règle ESLint `throw` étendue à `src/core/domain/quote/**` et `src/core/usecases/quotes/**`, avec un cas dans `__tests__/eslint.config.test.ts`. `latestYearOnEarth` passe de `NewPerson.ts` à `src/core/shared/year.ts` (avec son test), partagé par les deux slices. Trois messages pour l'année, comme les gloses : nombre entier, positive, pas dans le futur.
- [x] 3. **Port et use cases** : `src/core/ports/quote-repository.ts`, `list-quotes.ts`, `add-quote.ts`, `delete-quote.ts`. Fake `__tests__/fakes/in-memory-quote-repository.ts`, typé avec le port ; tests par l'état du fake.
- [x] 4. **Adaptateur Postgres** : `INSERT_QUOTE`, `SELECT_ALL_QUOTES`, `DELETE_QUOTE` dans `sql_queries.ts`, `pg-quote-repository.ts`. Tests testcontainers (`npm run test:db`) : enregistrer avec et sans source et année, lister dans l'ordre, supprimer.
- [x] 5. **Presenter, contrôleur et statuts** : `quote-presenter.ts` (`QuoteDto`), `quote-error-status.ts`, `quotes-controller.ts` (zod via `parseBody`, `parseId`). Tests : 200, 201, 400 `invalid-request` et `invalid-quote`, 500 générique.
- [x] 6. **Container et route** : `quotesController` dans `container.ts`, `src/pages/api/quotes.ts`. Tests de la route (`__tests__/src/api/quotes.test.ts`) : méthodes, 405, `read-only`, origine étrangère, rate limits.
- [x] 7. **OpenAPI** : `/api/quotes` dans `documentation/api/openapi.yaml`, ses statuts et ses `code`s ; le test de la spec reste vert.
- [x] 8. **Client** : `src/client/api/quotes-api.ts` (`listQuotes`, `addQuote`, `deleteQuote`). Tests.
- [x] 9. **Dialogue de suppression générique** : extraire `deletion-dialog.tsx` de `person-deletion.tsx` (décision 6). Tests du nouveau composant ; ceux de `PersonDeletion` inchangés et verts.
- [x] 10. **Liste** : `quotes-list.tsx` (chargement, erreur, liste vide, affichage avec et sans source ni année, suppression). Tests de composant. Un seul composant, sans grille à part. Nom de la suppression : « la citation de <auteur> « <40 premiers caractères du texte>… » », pour distinguer deux citations du même auteur. Une année de moins de quatre chiffres reçoit un `datetime` complété de zéros (`0042`), seul format d'année valide en HTML.
- [x] 11. **Formulaire** : `quotes-form-action.ts` (vide → `null`, année saisie → `Number`, le `pattern` du champ refusant les lettres avant l'envoi) et `quotes-form.tsx`. Tests. Pendant l'envoi, le bouton reste focusable avec `aria-disabled`, et le formulaire ignore un nouvel envoi : sans cette garde, `useActionState` met le second clic en file et la citation part deux fois (test à l'appui). Les champs gardent leur valeur après un refus (`defaultValue` depuis `refused`, comme `people-form.tsx`).
- [x] 12. **Page et navbar** : `src/pages/quotes.tsx`, lien « Quotes » dans `navbar.tsx`. Tests.
- [x] 13. **E2E** : `clearQuotes`, `insertQuotes` dans `prepare-database.ts` (et leurs tests sous `__tests__/integration-tests/`), `integration-tests/quotes.spec.ts` : ajout texte + auteur, refus d'un texte fait d'espaces avec son message, source et année affichées ou absentes, suppression.
- [x] 14. **Documentation** : `CLAUDE.md` (pages de la structure, si besoin), collection Bruno si elle décrit les routes.
- [x] 15. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test`, `npm run test:db`, `npm run test:integration`, puis la skill `verify` sur `/quotes`.
- [ ] 16. **Déploiement** : après le merge, `fly deploy` (la `release_command` crée la table), puis `GET /api/quotes` sur https://the-code-gloss.fly.dev.
