# Plan — Générer une fiche de révision d'entretien pour une glose

> Issue [#223](https://github.com/annemarie35/the-code-gloss/issues/223) · branche `feat/revision-sheet`, partie de `refactor/gloss-card-component` (pas encore mergée), qui crée `GlossCard`

## Contexte

Une glose donne une définition courte. Pour préparer un entretien, on veut une fiche plus complète, structurée, à relire juste avant et à restituer à l'oral. Un bouton dans la carte (`src/components/gloss-card.tsx`) demande à Claude une fiche sur le concept de la glose, pour un entretien de dev fullstack senior.

On suit la boîte à question (`/api/ask`, `plans/done/007_question-gloses.md`), en plus simple : pas de MCP ni d'outil. Le serveur connaît déjà la glose, il construit le prompt et appelle Claude une seule fois.

```
GlossCard ─▶ bouton « Fiche de révision » ─▶ <dialog> (langue, Générer, fiche, Copier, Fermer)
   ─▶ src/client/api/revision-sheets-api.ts
      ─▶ POST /api/gloses/[id]/revision-sheet { language } (route mince : méthode, READ_ONLY, origine, rate limit ip:revision-sheet)
         ─▶ revision-sheet-controller.ts (parseId, parseBody) ─▶ use case generateRevisionSheet({ id, language })
            ├─ port GloseRepository.findById ─▶ pgGloseRepository ─▶ Postgres
            └─ port RevisionSheetWriter.write(glose, language) ─▶ claudeRevisionSheetWriter ─▶ API Claude
```

Le même flux en architecture hexagonale (`documentation/architecture-cible.md`). À gauche, les adaptateurs primaires appellent le cœur ; à droite, le cœur lit la glose et fait écrire la fiche à travers ses ports. Le cœur ne connaît ni Next, ni Claude, ni `pg`, ni le prompt.

```mermaid
flowchart LR
    subgraph Gauche["Adaptateurs primaires : qui appelle le cœur"]
        direction TB
        Nav["Navigateur<br/>gloss-card.tsx → revision-sheet-dialog.tsx<br/>bouton : ui/tooltip-button.tsx<br/>→ client/api/revision-sheets-api.ts"]
        Route["pages/api/gloses/[id]/revision-sheet.ts<br/>POST · READ_ONLY · même origine<br/>rate limit ip:revision-sheet, 3 par minute"]
        Ctrl["adapters/api/revision-sheet-controller.ts<br/>parseId · parseBody (zod)<br/>+ revision-sheet-error-status.ts"]
        Nav -- "POST /api/gloses/:id/revision-sheet<br/>language : fr ou en" --> Route
        Route -- "revisionSheetContainer<br/>(composition/revision-sheet-container.ts)" --> Ctrl
    end

    Core{{"<b>Cœur</b><br/>use case generateRevisionSheet<br/>domain/revision-sheet<br/>langue et erreurs<br/><i>ports : GloseRepository,<br/>RevisionSheetWriter</i>"}}

    subgraph Droite["Adaptateurs secondaires : ce que le cœur appelle"]
        direction TB
        PgRepo["infrastructure/postgres/<br/>pg-glose-repository.ts<br/>findById"]
        Claude["infrastructure/claude/<br/>claude-revision-sheet-writer.ts<br/>prompt construit depuis la glose"]
    end

    DB[("PostgreSQL")]
    Anthropic[("API Claude<br/>claude-opus-5-5")]
    FakeClaude[("Faux serveur Claude<br/>e2e, port 4200")]

    Ctrl -- "generateRevisionSheet(id, language)" --> Core
    Core -- "port GloseRepository" --> PgRepo
    PgRepo --> DB
    Core -- "port RevisionSheetWriter" --> Claude
    Claude -- "beta.messages.create<br/>un seul appel, sans outil" --> Anthropic
    Claude -. "ANTHROPIC_BASE_URL<br/>(webServer de Playwright)" .-> FakeClaude
```

Le use case suit un ordre fixe : il vérifie la langue, puis lit la glose par son id, et seulement ensuite demande la fiche à Claude. Une langue refusée (400) ou une glose absente (404) ne dépensent donc jamais de tokens. Le prompt vit dans l'adaptateur Claude, qui reçoit la glose comme une donnée, entre balises `<glose>`.

La flèche en pointillés est le chemin des tests e2e : Playwright donne au serveur de l'application l'adresse du faux serveur Claude et une fausse clé, si bien que l'adaptateur reste le vrai, mais que l'API réelle n'est jamais appelée.

Contrairement à la boîte à question, il n'y a pas de boucle MCP : le serveur sait déjà quelle glose expliquer, donc Claude n'a pas besoin d'outil pour la chercher.

## Décisions

Prises avec l'utilisatrice le 17/12/2026 :

- **Affichage** : un dialogue modal (`<dialog>`, `showModal()`).
- **Pas de conservation** : la fiche est régénérée à chaque demande. Le rate limit borne le coût. Une table viendra plus tard si besoin.
- **Info-bulle en CSS maison**, sans dépendance, plutôt que `popover="hint"` + `interestfor` et leurs polyfills.
- **Modèle** : `claude-opus-5-5`, avec `effort: low`, comme `/api/ask`.
- **Bouton Copier** dans le dialogue, pas de téléchargement en v1.
- **E2E avec un faux serveur de l'API Claude**, désigné par `ANTHROPIC_BASE_URL` dans le `webServer` de Playwright seulement.
- **Lecture seule** : le bouton reste visible sur Fly, le clic affiche le message du 403 `read-only`, comme la boîte à question.
- **Langue au choix à chaque fois** : français ou anglais.

Proposées, à valider :

1. **Le prompt vit dans l'adaptateur Claude**, pas dans le cœur. Le port reçoit la glose (`title`, `description`, `themes`, `tags`) et la langue, et renvoie `Result<string, AssistantUnavailable>`. Le cœur ne sait pas qu'il y a un LLM. Le navigateur n'envoie que l'id et la langue.
2. **Prompt** : un prompt système stable (en anglais, avec `cache_control` comme `/api/ask`), et un message utilisateur construit à partir de la glose, sur le modèle de l'issue : « Fais-moi une fiche de révision pour expliquer <titre> rapidement en entretien de dev fullstack senior si on me pose la question ». La glose est passée comme donnée, jamais comme instruction (même règle que le prompt de `/api/ask`). Sortie en texte brut, sans Markdown, dans la langue demandée. Sections : définition en une phrase, pourquoi ça existe, comment l'expliquer en 30 secondes, un exemple, les pièges et questions de relance, les concepts voisins.
3. **Langue** : `REVISION_SHEET_LANGUAGES = ['fr', 'en']` et `parseRevisionSheetLanguage` dans le domaine (`invalid-language` 400 sinon) ; absente → `fr`. Le controller vérifie seulement la forme avec zod (`{ language?: string }`, `parseBody`).
4. **Parcours dans le dialogue** : le bouton de la carte ouvre le dialogue, qui propose la langue (deux boutons radio, français coché) et un bouton « Générer ». La fiche remplace ensuite le formulaire, avec Copier, « Régénérer » et Fermer. Une seule action par carte, et aucun appel à Claude sans un clic explicite sur « Générer ». Alternative : deux boutons « FR » et « EN » dans la carte, qui génèrent tout de suite.
5. **`GloseRepository.findById(id)`** : nouvelle méthode, `WHERE id = $1` en SQL, `null` si absente. L'ADR 002 parle de la recherche ; lire une glose par son id n'a pas de règle métier à garder dans le cœur. Alternative : `findAll()` puis `find` dans le use case, sans toucher au port.
6. **Erreurs en valeurs (ADR 003)** : `glose-not-found` 404, `invalid-language` 400, `assistant-unavailable` 502 (son `reason` reste dans les logs), `too-many-revision-sheets` 429 (code, comme `too-many-questions`), `invalid-request` 400 pour un id ou un corps mal formé. Une table `revision-sheet-error-status.ts`. La garde `READ_ONLY` répond 403 `read-only`.
7. **Garde-fous**, puisque chaque fiche coûte des tokens : `max_tokens` à 4000, comme `/api/ask` (la réflexion compte dans `max_tokens`, toujours active sur `claude-opus-5-5` : 2000 risquait de couper la fiche, qui finirait en 502), 3 fiches par minute et par IP sur le compteur `${ip}:revision-sheet`, vérification de l'origine, `READ_ONLY`. Pas de streaming en v1.
8. **Container dédié** `src/composition/revision-sheet-container.ts`, chargé seulement par la nouvelle route, pour garder le SDK Claude hors de `container.ts`. Le `GloseRepository` vient de `container.ts` (importable sans SDK).
9. **Affichage en texte brut**, jamais en HTML (`whitespace-pre-wrap`, comme la réponse de `/api/ask`).

## Modern Web Guidance

Guides consultés avec le CLI `@1.0.4` : `tooltip`, `dialog`, `copy-button`, `spinner` (recherches « button tooltip on hover and focus », « modal dialog », « copy text to clipboard », « announce loading status »).

Navigateurs du projet (Safari 16, Chrome 110) : `showModal()` et `navigator.clipboard.writeText` sont Baseline largement disponibles. Popover (Safari 17), `interestfor` et `popover="hint"` (pas Safari), les Invoker Commands (Safari 26.2), `closedby` (pas Safari) et l'ancrage CSS ne le sont pas.

- **Bouton avec texte visible** (« Fiche de révision ») et l'info-bulle « Générer une fiche de révision avec Claude » en description : `role="tooltip"` sur l'info-bulle, `aria-describedby` sur le bouton, jamais `aria-expanded`, puisque le bouton ouvre un dialogue et ne déplie pas l'info-bulle (Modern Web Guidance : tooltip). Proposition, à valider.
- **Info-bulle conforme à WCAG 1.4.13** : affichée en `:hover` et `:focus-visible`, refermable avec `Échap` sans bouger le pointeur ni le focus, survolable (pas d'espace entre le bouton et la bulle), persistante tant que le survol ou le focus dure (Modern Web Guidance : tooltip). Proposition, à valider.
- **On s'écarte de `popover="hint"` + `interestfor`** que recommande le guide, décision prise ci-dessus : ils demanderaient trois polyfills pour Safari 16 (Modern Web Guidance : tooltip, dont on s'écarte).
- **Fiche dans un `<dialog>` modal ouvert par `showModal()`**, nommé par `aria-labelledby` sur son titre `<h1>`, un bouton Fermer natif (`<form method="dialog">`), sans `role="dialog"`, `aria-modal` ni piège à focus maison ; le navigateur rend le focus au bouton de la carte. `overscroll-behavior: contain` sur `dialog:modal` et `::backdrop` en amélioration progressive (Modern Web Guidance : dialog). Proposition, à valider.
- **`autofocus` sur le bouton radio coché** à l'ouverture (Modern Web Guidance : dialog). Proposition, à valider.
- **Ouverture par `onClick` + `ref.current.showModal()`**, pas `command="show-modal"`, qui demanderait `invokers-polyfill` pour Safari 16 (Modern Web Guidance : dialog, dont on s'écarte).
- **`closedby="any"`** pour fermer en cliquant à côté, en amélioration progressive, sans le correctif JS (Safari garde `Échap` et le bouton Fermer) (Modern Web Guidance : dialog). Proposition, à valider.
- **Chargement** : le bouton « Générer » affiche « Génération… » et une zone `aria-live="polite"` dans le dialogue annonce l'état, comme `GlossQuestion`. Pas de spinner en v1 (Modern Web Guidance : spinner, non retenu). Proposition, à valider.
- **Copier** : `navigator.clipboard.writeText` sur le texte de la fiche, message « Copiée » ou « Copie impossible » dans un `role="status"` placé hors du bouton, effacé après 2 s ; bouton jamais désactivé ; une espace insécable ajoutée quand le même message se répète, pour que VoiceOver l'annonce (Modern Web Guidance : copy-button). `onClick` plutôt que `command="--copy"`, pour la même raison de support (Modern Web Guidance : copy-button, dont on s'écarte). Proposition, à valider.

La CSP (`script-src 'self'`) interdit les scripts d'un CDN : aucun polyfill n'est prévu.

## Étapes (TDD, un commit par étape)

- [x] 1. **Domaine** : `src/core/domain/revision-sheet/` : `revision-sheet-errors.ts` (`glose-not-found`, `invalid-language`, factories ; `assistant-unavailable` repris de `question-errors.ts`) et `revision-sheet-language.ts` (`REVISION_SHEET_LANGUAGES`, `parseRevisionSheetLanguage`). Tests.
- [x] 2. **Port d'écriture** : nouveau port `RevisionSheetWriter` (`write(glose, language)`) et son fake `fake-revision-sheet-writer.ts` dans `__tests__/fakes/`.
- [x] 3. **Lecture d'une glose par son id** : `findById(id)` dans le port `GloseRepository`, dans le fake `in-memory-glose-repository.ts` et dans `pg-glose-repository.ts` (`SELECT_GLOSE_BY_ID` dans `sql_queries.ts`), dans le même commit : le type-check du hook de pré-commit refuse un port que l'adaptateur Postgres n'implémente pas. Tests testcontainers (`npm run test:db`) : trouvée, absente.
- [x] 4. **Use case** `generate-revision-sheet.ts` : langue invalide → `invalid-language` ; glose introuvable → `glose-not-found` ; sinon délègue au writer. Tests avec les fakes, sans `vi.mock`. La règle ESLint « pas de `throw` » couvre déjà `src/core/usecases/gloses/`.
- [x] 5. **Adaptateur Claude** `src/infrastructure/claude/claude-revision-sheet-writer.ts` : prompt système, message construit depuis la glose et la langue, `max_tokens`, `stop_reason` ≠ `end_turn` (refus compris) → `assistant-unavailable`, exception de l'API → `assistant-unavailable`. Tests avec un faux client Anthropic, dont le contenu exact du prompt dans les deux langues. Relire la skill `claude-api` avant d'écrire l'appel. Fait : un seul `beta.messages.create` sans outil, `effort: low`, `fallbacks: 'default'` ; la glose passe entre balises `<glose>`, comme donnée. Les raisons d'échec pour les logs (`failureReasonOf`, `stopReasonOf`) sortent dans `claude-failure.ts`, partagé avec `claude-glossary-assistant.ts`.
- [x] 6. **Controller** `revision-sheet-controller.ts` + `revision-sheet-error-status.ts` : `parseId`, `parseBody`, 200 `{ revisionSheet }`, 400, 404, 502, 500. Tests avec un stub du use case.
- [x] 7. **Container** `revision-sheet-container.ts`, construit au premier appel comme `ask-container.ts`. Tests.
- [x] 8. **Route** `src/pages/api/gloses/[id]/revision-sheet.ts` : POST seulement (405), `READ_ONLY` (403), origine (403), rate limit (429 `too-many-revision-sheets`). Tests dans `__tests__/src/api/gloses/[id]/revision-sheet.test.ts`.
- [x] 9. **Client** `src/client/api/revision-sheets-api.ts` sur `httpRequest`, `{ revisionSheet, error, code? }`. Tests.
- [x] 10. **Info-bulle** : composant `src/components/ui/tooltip-button.tsx` (bouton + bulle, `aria-describedby`, `Échap`). Tests de composant : nom et description accessibles, affichage au focus clavier, `Échap`.
- [x] 11. **Dialogue** : composant `src/components/revision-sheet-dialog.tsx` (langue, Générer, chargement, fiche, Copier, Régénérer, Fermer, erreurs dont `read-only`), branché dans `GlossCard`. Tests de composant. Fait, avec deux écarts : le formulaire de langue reste en haut et la fiche s'affiche dessous (« Générer » devient « Régénérer »), plutôt que de remplacer le formulaire, pour changer de langue sans bouton de plus ; Fermer appelle `close()`, comme `person-deletion.tsx`, plutôt qu'un `<form method="dialog">`. Le focus va sur le bouton radio coché après `showModal()`, plutôt que par `autofocus`, que React n'écrit pas dans le HTML. L'info-bulle passe au-dessus du bouton, alignée à gauche : centrée en dessous, elle était coupée par le `overflow-hidden` de la carte. Vérifié dans Chromium sur `next dev`, la route simulée par `page.route`, sans appel à Claude.
- [x] 12. **E2E** : `integration-tests/support/claude-server.ts`, un faux serveur de l'API Messages sur un port local (comme `feed-server.ts`), avec une fiche fixe et un mode d'erreur ; `ANTHROPIC_BASE_URL` et une fausse clé dans le `webServer` de `playwright.config.ts` seulement ; tests du faux serveur sous `__tests__/integration-tests/`. Spec : ouvrir le dialogue au clavier, générer en anglais, la fiche s'affiche ; erreur 502, le message s'affiche ; `Échap` rend le focus au bouton de la carte. Fait : le faux serveur (port 4200) répond une fiche « Fiche de test (<langue>) : <titre> », lus dans le prompt, et refuse pour une glose dont le titre contient `[refusal]` (un refus plutôt qu'un 529, que le SDK réessaierait) ; Playwright attend son port, puisqu'il répond 404 à un `GET`. Deux générations seulement dans la spec, sous la limite de 3 par minute.
- [x] 13. **Documentation** : collection Postman (`documentation/api/`), section dans `CLAUDE.md` (comme « Question box »). Fait, à la demande de l'utilisatrice, avec une spécification OpenAPI 3.1 plutôt qu'une mise à jour de la collection Postman : `documentation/api/openapi.yaml` décrit les 7 routes de `src/pages/api/` (12 opérations), leurs corps, leurs statuts et leurs `code`. Dans `CLAUDE.md` : la section « Revision sheet », le faux serveur Claude des e2e, la référence OpenAPI dans les conventions, et `ANTHROPIC_API_KEY`, `READ_ONLY` et les tests des modules de support complétés.
- [x] 14. **Statut une seule fois dans les logs** : le message d'une `APIError` du SDK commence déjà par le statut, si bien que `failureReasonOf` loggait `401 401 invalid x-api-key`. Il donne maintenant le nom de l'erreur et son message, comme pour les autres erreurs (`AuthenticationError: 401 invalid x-api-key`), et une erreur de connexion n'affiche plus `no status`. Partagé avec `claude-glossary-assistant.ts`, donc la boîte à question en profite aussi. Tests dans `claude-failure.test.ts`. Fait avec `apiMessage` du SDK : le message d'une `APIError` contenait tout le corps JSON (`401 401 {"type":"error",…}`) ; une erreur sans corps garde son message (`InternalServerError: 500 status code (no body)`). Vérifié contre la vraie API avec une fausse clé, sans token dépensé.
- [x] 15. **`request-id` dans les logs** : `failureReasonOf` ajoute `error.requestID` d'une `APIError` (`… (request req_…)`), l'identifiant à donner au support d'Anthropic, et rien quand l'API n'en a pas renvoyé (erreur de connexion). Tests dans `claude-failure.test.ts`. Fait, erreur sans corps comprise. Vérifié contre la vraie API avec une fausse clé : `AuthenticationError: 401 invalid x-api-key (request req_…)`.
- [x] 16. **Consommation de tokens d'une fiche** : `claudeRevisionSheetWriter` logge en `console.info` l'id de la glose, la langue, le modèle qui a répondu (`message.model`, qui peut différer avec `fallbacks`) et `message.usage` : tokens en entrée, lus du cache, écrits dans le cache, en sortie. Jamais le prompt ni la fiche. Tests avec le faux client Anthropic. La boîte à question n'est pas concernée : sa boucle d'outils demanderait d'additionner l'usage de chaque tour. Fait, pour chaque réponse reçue de l'API et pas seulement pour une fiche réussie, avec son `stop_reason` : une fiche coupée par `max_tokens` est la plus chère et finit en 502. Une erreur de l'API ne logge pas de tokens. La ligne réelle sera vérifiée à l'étape 17, avec la vraie clé.
- [x] 17. **Vérifications** : `npm run type-check`, `npm run lint`, `npm run test`, `npm run test:db`, `npm run test:integration`, puis la skill `verify` avec une vraie clé : une fiche générée pour une glose, en français et en anglais, et la ligne de consommation de l'étape 16 dans les logs de `next dev`. Fait en partie : `type-check`, `lint`, `test`, `test:db` et `test:integration` passent ; `__tests__/index.test.tsx` cherchait le titre de la glose avec une regex qui trouvait aussi le titre du dialogue de la carte, corrigé. Avec la vraie clé, sur `next dev` : fiche de « Tell, Don't Ask » en français par l'API (200 en 12,4 s) et en anglais par le dialogue de la carte (Playwright), en texte brut. Ligne de l'étape 16 relevée dans les logs : `glose 1 (fr), claude-opus-5-5, end_turn : 598 tokens en entrée, 0 lus du cache, 0 écrits dans le cache, 1271 en sortie`, soit environ 0,03 $ la fiche. Le cache ne s'écrit pas : le prompt système fait environ 355 tokens (`count_tokens`), sous le minimum de 512 tokens de `claude-opus-5-5`, si bien que son `cache_control` n'a pas d'effet.

## Fichiers touchés

- Cœur : `src/core/domain/revision-sheet/`, `src/core/ports/glose-repository.ts`, `src/core/ports/revision-sheet-writer.ts`, `src/core/usecases/gloses/generate-revision-sheet.ts`
- Adaptateurs : `src/infrastructure/postgres/pg-glose-repository.ts`, `infra/database/sql_queries.ts`, `src/infrastructure/claude/claude-revision-sheet-writer.ts`, `src/adapters/api/revision-sheet-controller.ts`, `src/adapters/api/revision-sheet-error-status.ts`
- Câblage et route : `src/composition/revision-sheet-container.ts`, `src/pages/api/gloses/[id]/revision-sheet.ts`
- Navigateur : `src/client/api/revision-sheets-api.ts`, `src/components/ui/tooltip-button.tsx`, `src/components/revision-sheet-dialog.tsx`, `src/components/gloss-card.tsx`
- Tests : miroirs sous `__tests__/`, `__tests__/fakes/`, `integration-tests/`
- Config : `eslint.config.mjs`, `playwright.config.ts`
