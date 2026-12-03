# Plan — Poser une question aux gloses depuis la page d'accueil

> Issue [#160](https://github.com/annemarie35/the-code-gloss/issues/160) · branche `feat/ask-gloses`

## Contexte

Une boîte de dialogue sur la page des gloses (`src/pages/index.tsx`), juste sous le menu. Un visiteur pose une question, par exemple « What do my gloses say about refactoring legacy code? Quote the ones you use. », et la réponse s'affiche juste en dessous.

La réponse vient de Claude, qui consulte les gloses par l'outil `search_gloses` du serveur MCP existant (`src/adapters/mcp/create-mcp-server.ts`).

**Version simple.** Les gloses ne sont pas encore migrées vers l'architecture cible. On ne touche donc ni à `src/pages/api/gloses.ts`, ni à `src/actions/`, ni à `GlossTermsForm`. On réutilise ce qui existe déjà en architecture cible : le use case `searchGloses`, le port `GloseRepository`, `pgGloseRepository` et le serveur MCP.

Hors périmètre de cette version : le streaming de la réponse, l'historique de conversation, et un rendu Markdown riche.

## Choix d'architecture

```
index.tsx ─▶ GlossQuestion (composant) ─▶ src/client/api/ask-api.ts (http-client, Result)
   ─▶ POST /api/ask (route Next mince : méthode, origine, rate limit)
      ─▶ ask-controller.ts ─▶ use case askGloses(question) ─▶ port GlossaryAssistant
         ─▶ adaptateur claudeGlossaryAssistant
               ├─ Claude API (@anthropic-ai/sdk, tool runner)
               └─ client MCP en mémoire ─▶ createMcpServer(deps) ─▶ search_gloses ─▶ searchGloses ─▶ Postgres
```

Le même flux, rangé par couche de l'architecture cible (`documentation/architecture-cible.md`). Les flèches pleines sont des appels, les pointillées vont d'une implémentation au port qu'elle implémente : le cœur ne connaît ni Claude ni MCP.

```mermaid
flowchart TB
    subgraph Client["Navigateur"]
        direction LR
        Page["pages/index.tsx"] --> Comp["components/gloss-question.tsx"] --> AskApi["client/api/ask-api.ts"]
    end

    subgraph Next["Framework : route Next"]
        Route["pages/api/ask.ts<br/>POST · même origine · rate limit ip:ask"]
    end

    subgraph Compo["Composition"]
        Container["composition/ask-container.ts<br/>createAskDeps · askContainer"]
    end

    subgraph Adapters["Adaptateurs"]
        direction LR
        Ctrl["adapters/api/ask-controller.ts<br/>+ question-error-status.ts"]
        McpServer["adapters/mcp/create-mcp-server.ts<br/>outil search_gloses"]
    end

    subgraph Core["Cœur (aucun import de next, pg, SDK)"]
        direction LR
        AskUC["usecases/gloses/ask-gloses.ts"]
        Port["ports/glossary-assistant.ts"]
        SearchUC["use case searchGloses"]
        RepoPort["ports/glose-repository.ts"]
        Errors["domain/question<br/>question-errors.ts · question.ts"]
        AskUC --> Port
        AskUC --> Errors
        SearchUC --> RepoPort
    end

    subgraph Infra["Infrastructure"]
        direction LR
        Claude["infrastructure/claude/<br/>claude-glossary-assistant.ts"]
        McpClient["Client MCP<br/>InMemoryTransport"]
        PgRepo["infrastructure/postgres/<br/>pg-glose-repository.ts"]
    end

    Anthropic[("API Claude<br/>claude-opus-5-5")]
    DB[("PostgreSQL")]

    AskApi -- "POST /api/ask" --> Route
    Route --> Container
    Container -. "câble" .-> Ctrl
    Ctrl --> AskUC
    Claude -. "implémente" .-> Port
    Claude -- "tool runner" --> Anthropic
    Claude -- "callTool" --> McpClient
    McpClient -- "en mémoire" --> McpServer
    McpServer --> SearchUC
    PgRepo -. "implémente" .-> RepoPort
    PgRepo --> DB
```

- **Un vrai appel MCP, mais dans le même processus.** Le serveur MCP actuel tourne en stdio, pour Claude Code. L'adaptateur relie un `Client` MCP (`@modelcontextprotocol/client`) à `createMcpServer` par `InMemoryTransport.createLinkedPair()`, comme les tests du serveur MCP. Il liste les outils, puis passe `search_gloses` à Claude, avec une fonction `run` qui appelle `client.callTool`. Il n'y a ni processus ni port en plus, et l'outil reste celui de Claude Code.
    - **Alternative écartée pour la v1** : le connecteur MCP de l'API Claude (`mcp_servers`). Il demande un serveur MCP joignable en HTTP par Anthropic, donc public, alors que le serveur actuel est en stdio et en lecture seule sur la base perso.
    - **Alternative plus simple** : appeler directement le use case `searchGloses` comme outil Claude, sans MCP. Ce serait moins de code, mais cela ne répond plus à l'issue (« via le MCP »).
- **Le container des routes ne charge pas le SDK MCP** : c'est la règle du point 7 de `plans/archives/improve-gloses-mcp.md`. Le câblage se fait dans une fonction séparée, `createAskDeps()` dans `src/composition/`, importée seulement par la route `/api/ask`.
- **`@modelcontextprotocol/client` passe des `devDependencies` aux `dependencies`**, puisqu'il sert en production.
- **Gestion des erreurs selon l'ADR 003** : le use case et le port renvoient un `Result`. Les erreurs attendues sont `invalid-question` (vide ou trop longue, 400) et `assistant-unavailable` (erreur ou refus de l'API Claude, 502). L'API répond `{ error, code }`. La garde de route répond 405 ou 403 sans `code`. Le 429 a le code `too-many-questions`, parce qu'un visiteur peut l'atteindre en usage normal et que la page doit pouvoir l'expliquer. Une exception devient un 500 générique, journalisé.

## Appel Claude

- **SDK** : `@anthropic-ai/sdk`, avec le tool runner `client.beta.messages.toolRunner(...)` et un `BetaRunnableTool` construit à partir de la définition que renvoie `listTools` du MCP (nom, description, `inputSchema`), sans rien recopier. `betaTool()` n'est pas utilisé : il attend un schéma connu à la compilation pour en déduire les types. Seul `search_gloses` est exposé : `read_feed` donnerait des pages web externes, non fiables, à un modèle qui répond à des visiteurs anonymes.
- **Modèle** : `claude-opus-5-5`, avec `output_config.effort` à `low`, puisque c'est une question-réponse simple. À mesurer avant de changer de modèle ou d'effort.
- **Refus** : on ajoute le paramètre `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`). Avec lui, un refus de sécurité est relancé côté serveur sur un autre modèle. Si `stop_reason` vaut encore `refusal` à la fin, l'adaptateur renvoie `err(assistant-unavailable)`.
- **Prompt système** stable, en anglais :
    - répondre seulement à partir des gloses trouvées ;
    - citer les gloses utilisées par leur titre, entre guillemets ;
    - dire « je n'ai pas de glose là-dessus » plutôt qu'inventer ;
    - répondre dans la langue de la question.
- **Garde-fous de coût**, puisque la page est publique et qu'un visiteur dépense le crédit API :
    - une question de 500 caractères au plus, vérifiée par le use case ;
    - `max_tokens` à 4 000, la réflexion du modèle comptant dans cette limite ;
    - 5 appels d'outil au plus (`max_iterations` du tool runner) ;
    - un rate limit dédié sur `/api/ask`, plus serré que la lecture des gloses, par exemple 5 questions par minute et par IP ;
    - la vérification d'origine sur le `POST`.
- **Cache de prompt** : `cache_control` sur le prompt système et les outils, qui ne changent pas. Le préfixe est peut-être trop court pour être mis en cache (le minimum dépend du modèle). On le vérifie avec `usage.cache_read_input_tokens`, et on n'insiste pas s'il reste à 0.
- **Clé API** : `ANTHROPIC_API_KEY`, côté serveur uniquement, à ajouter dans `.envrc.sample` sans valeur. Elle n'est jamais envoyée au navigateur.
- **Sécurité de l'affichage** : la réponse s'affiche en texte brut (`whitespace-pre-wrap`), jamais en HTML. Les gloses sont des données, pas des instructions, et le prompt système le dit.

## Étapes (TDD : test rouge → code → vert)

- [x] 1. **Dépendances et configuration**
    - `npm install @anthropic-ai/sdk`, et `@modelcontextprotocol/client` passe dans `dependencies`.
    - `ANTHROPIC_API_KEY=` dans `.envrc.sample`.
- [x] 2. **Domaine : erreurs et port**
    - `src/core/domain/question/question-errors.ts` : `QuestionInvalid` (`invalid-question`) et `AssistantUnavailable` (`assistant-unavailable`, avec une `reason` qui reste côté serveur), et leurs fabriques.
    - `src/core/ports/glossary-assistant.ts` : `answer(question: string): Promise<Result<string, AssistantUnavailable>>`.
    - Tests : un test de contrat avec `expectTypeOf`, comme pour `feed-subscription-repository.test.ts`.
- [x] 3. **Use case `askGloses`** (`src/core/usecases/gloses/ask-gloses.ts`)
    - Il enlève les espaces autour de la question.
    - Une question vide ou de plus de 500 caractères donne `err(invalid-question)`.
    - Sinon, il délègue au port.
    - Tests avec un faux assistant : vide, trop longue, réponse transmise, erreur de l'assistant transmise.
    - Étendre la règle ESLint `no-restricted-syntax` qui interdit `throw` (ADR 003, `eslint.config.mjs`) à `src/core/domain/question/**` et `src/core/usecases/gloses/ask-gloses.ts`, avec un cas dans `__tests__/eslint.config.test.ts`.
- [x] 4. **Adaptateur `claudeGlossaryAssistant`** (`src/infrastructure/claude/claude-glossary-assistant.ts`)
    - Il reçoit un client Anthropic et un `Client` MCP déjà connecté, pour pouvoir les remplacer dans les tests.
    - `listTools` → `BetaRunnableTool` pour `search_gloses` → tool runner.
    - Il renvoie le texte final, ou `err(assistant-unavailable)` si l'API échoue (erreurs typées du SDK), si `stop_reason` vaut `refusal`, ou s'il n'y a pas de texte.
    - Tests :
        - un faux client Anthropic, et un vrai client MCP relié en mémoire à `createMcpServer` avec un faux `searchGloses` ;
        - l'outil appelé avec la `query` choisie par le modèle ;
        - le résultat de l'outil renvoyé au modèle ;
        - les refus et les erreurs d'API.
- [x] 5. **Composition** : `createAskDeps()` dans `src/composition/ask-container.ts`
    - Elle construit le serveur MCP sur `createMcpDeps()` (déjà câblé sur `pgGloseRepository(query)`), le client MCP en mémoire, le client Anthropic et le use case.
    - Le client MCP est connecté une seule fois et gardé en mémoire. Une connexion qui échoue est oubliée, pour que la question suivante réessaie.
    - Test : importer `container.ts` ne charge toujours pas le SDK MCP.
- [x] 6. **Controller et route**
    - `src/adapters/api/ask-controller.ts` : il lit `question` dans le corps.
        - Un corps invalide donne 400 `invalid-request`.
        - Une erreur métier donne son statut par une table `questionErrorStatus` (`src/adapters/api/question-error-status.ts`), avec `satisfies Record<kind, number>`.
        - Une exception passe par `orInternalError`.
    - `src/pages/api/ask.ts` : route mince. `POST` seulement (sinon 405), même origine (sinon 403), rate limit dédié (sinon 429). Le compteur a sa propre clé, `${ip}:ask`, pour ne pas partager celui des autres routes (issue #159). La route passe par `askContainer`, qui ne se connecte au MCP qu'à la première question : une connexion ratée devient un 500 journalisé dans le controller.
    - Tests : les tests du controller, et ceux de la route dans `__tests__/src/api/ask.test.ts`.
    - Suite possible, hors de ce plan : `orInternalError` et la lecture du corps JSON sont recopiés de `feeds-controller.ts`. Les partager dans `src/adapters/api/` quand un troisième controller en aura besoin.
    - Suite possible : une fois construite, la connexion MCP de la page n'est jamais reconstruite. Si le transport en mémoire se ferme (rechargement à chaud en dev), chaque question répond `assistant-unavailable` jusqu'au redémarrage du serveur.
- [x] 7. **Client HTTP** : `src/client/api/ask-api.ts`
    - `askGloses(question)` passe par `httpRequest` (`src/client/api/http-client.ts`).
    - Il renvoie `{ answer }` ou `{ error, code? }`.
    - Tests : succès, erreur avec un `code`, erreur sans `code`, réseau coupé.
- [x] 8. Un 429 n'a pas de code, donc la page affichera le texte générique quand un visiteur pose trop de questions. Je préfères un message clair, comme « Trop de questions, réessaie dans une minute », il faudra ajouter un code (too-many-questions) à la réponse 429 de la route.
- [x] 9. **Composant `GlossQuestion`** (`src/components/gloss-question.tsx`)
    - Un champ texte (`textbox` « Your question »), un bouton « Ask », et l'état « Thinking… » pendant l'appel, avec le bouton désactivé.
    - La réponse s'affiche en dessous, en texte brut. Une erreur affiche le message de l'API quand il a un `code`, et un texte générique sinon : c'est le client (étape 7) qui fait ce tri. Le champ est limité à 500 caractères, comme l'API.
    - Il est placé dans `src/pages/index.tsx`, premier enfant de `PageLayout`, donc juste sous le menu (`Header`) et avant `GlossTermsForm`.
    - Tests : saisie et envoi, chargement, réponse, erreur, bouton désactivé si la question est vide.
- [ ] 10. **Vérifications**
    - `npm run test`, `npm run type-check`, `npm run lint`, `npm run test:db`.
    - De bout en bout avec `/verify` : la base démarrée, `npm run dev`, la question d'exemple posée dans la page, et une réponse qui cite des gloses existantes. Vérifier aussi le 429 au-delà de la limite, et le 403 pour une autre origine.
    - Noter le coût d'une question (`usage`) et le résultat du cache.
- [x] 11. **Documentation** : une entrée dans `documentation/journal.md`, la nouvelle route dans `CLAUDE.md`, et `ANTHROPIC_API_KEY` dans la mise en place.

## Décisions

- **Tout visiteur peut poser une question**, sans authentification. L'application ne tourne qu'en local pour l'instant, donc les garde-fous de coût (longueur, `max_tokens`, appels d'outil, rate limit) suffisent. À revoir avant tout déploiement public.
- **Les citations restent dans le texte de la réponse** pour cette version. Une liste structurée de gloses citées, affichée en cartes sous la réponse, viendra plus tard si le besoin se confirme.
