# Plan — Premier vrai test end to end : la page des flux

## Contexte

Les tests Playwright actuels (`integration-tests/example.spec.ts`, `demo-todo-app.spec.ts`) sont les exemples générés à l'installation : ils testent playwright.dev et une démo, jamais code-gloss. `playwright.config.ts` n'a ni `baseURL` ni `webServer`, et lance trois navigateurs.

Objectif : un premier test qui passe par toute la pile réelle de la page `/feeds` :

1. le navigateur ;
2. la page React ;
3. les routes `/api/feeds` et `/api/feeds/[id]/items` ;
4. les use cases ;
5. PostgreSQL ;
6. le lecteur RSS HTTP, jusqu'à un flux servi en HTTP.

Il sert aussi de modèle pour les tests e2e suivants. Son infrastructure (config Playwright, base `code_gloss_e2e`, `webServer` sur le port 3100) est partagée avec [e2e-add-glose.md](e2e-add-glose.md) : le premier des deux plans réalisé la pose, l'autre la réutilise.

## Ce que le test couvre

Un parcours utilisateur complet, sur une base vide :

1. La page vide affiche « Ajoutez une URL de flux RSS pour afficher les articles. »
2. Saisir l'URL d'un flux et cliquer sur « Ajouter » : l'abonnement apparaît (puce avec l'URL), puis les articles du flux s'affichent (titre du flux, titre et description de chaque article, lien « Lire → »).
3. Recharger la page : l'abonnement et les articles sont toujours là (ils viennent de la base, plus du `localStorage`).
4. Ajouter la même URL : le message « Flux déjà ajouté : … » s'affiche, sans doublon.
5. Supprimer l'abonnement (bouton « Supprimer <url> ») : la puce et les articles disparaissent, et ils ne reviennent pas après un rechargement.

Un deuxième cas, court : un flux inaccessible affiche « Flux injoignable : <url> » (le message de la page pour le code `unavailable`).

## Contraintes trouvées dans le code

- **Pas de second `next dev`** : Next 16 a un verrou qui empêche deux `next dev` sur le même projet (`node_modules/next/dist/docs/01-app/02-guides/upgrading/version-16.md`, « Concurrent dev and build »). Le test ne peut donc pas lancer son propre serveur de dev pendant que tu développes. `next build` sort en revanche dans un autre dossier que `next dev` et peut tourner en même temps.
- **Ne jamais réutiliser le serveur de dev** : avec `reuseExistingServer` sur le port 3000, le test ajouterait et supprimerait des abonnements dans la base de dev.
- **La page des flux n'impose pas de port** : `src/client/api/feeds-api.ts` appelle `/api/feeds` en relatif, et le contrôle d'origine compare `Origin` et `Host`. Un serveur sur un autre port fonctionne. La lecture des gloses (`getAllGlosesTerms`) et les actions des personnes, elles, codent `http://localhost:3000` en dur, et la CSP `connect-src 'self'` bloque cet appel depuis un autre port. Hors périmètre ici, mais un obstacle pour les tests e2e de ces pages (voir [e2e-add-glose.md](e2e-add-glose.md)). L'ajout d'une glose passe déjà par une URL relative.
- **Ordre de démarrage de Playwright** : les `webServer` démarrent **avant** `globalSetup` (`createGlobalSetupTasks` dans `node_modules/playwright/lib/runner/index.js`). Une base Testcontainers créée dans `globalSetup` ne peut donc pas être passée au serveur Next.
- **La garde anti-SSRF refuse un flux local** : `httpFeedReader` refuse `localhost` et les adresses privées. Un faux flux servi par le test sur `127.0.0.1` sera refusé. Le navigateur ne voit pas cette requête (elle part du serveur), donc `page.route` ne peut pas la simuler.
- **Rate limit** : `GET /api/feeds` et `/items` sont limités à 30 requêtes par minute et par IP. Un test qui recharge souvent la page peut l'atteindre : à surveiller si les tests se multiplient.

## Décisions

- **Serveur** : `next build` puis `next start -p 3100`, lancé par le `webServer` de Playwright. Il tourne à côté de ton serveur de dev sans le toucher et teste le build réel. `reuseExistingServer: false`.
- **Base** : une base dédiée `code_gloss_e2e` dans le conteneur Postgres existant (`npm run start:database`). Un script `integration-tests/support/prepare-database.ts`, lancé dans la commande du `webServer` avant `next start`, la crée si besoin puis applique `migrations.sql`. Le serveur reçoit `POSTGRESQL_DATABASE=code_gloss_e2e` sur la seule commande `next start` : `prepare-database` doit garder la base habituelle, puisque `code_gloss_e2e` n'existe pas encore au premier lancement. Chaque test vide `feed_subscriptions` dans un `beforeEach`, avec `pg`.
- **Faux flux** : un deuxième `webServer`, un petit serveur `node:http` (`integration-tests/support/feed-server.ts`) sur le port 4100, qui sert des fichiers RSS de `integration-tests/fixtures/`. Les données sont donc stables et ne dépendent pas d'internet.
- **Garde anti-SSRF** : option A retenue (voir plus bas).
- **Un seul navigateur** : Chromium pour l'instant. Firefox et WebKit triplent le temps pour une page sans code propre à un navigateur.
- **Sélecteurs** : par rôle et par texte (`getByRole('button', { name: 'Ajouter' })`, `getByRole('button', { name: 'Supprimer …' })`, `getByRole('textbox')`), comme le reste du projet. Pas de `data-testid` à ajouter.
- **Exemples générés** : `example.spec.ts` et `demo-todo-app.spec.ts` sont supprimés. Ils testent des sites tiers et ralentissent `test:integration`.
- **Hors périmètre** :
    - la page des personnes ;
    - la page des gloses, qui a son propre plan ([e2e-add-glose.md](e2e-add-glose.md)) ;
    - la CI (étape 9 : écartée pour cette issue, suivie dans #187) ;
    - le rate limit ;
    - l'accessibilité et les captures visuelles.

### Décision : laisser le serveur lire le faux flux local

- **Option A (retenue)** : une variable `FEED_READER_ALLOWED_ADDRESSES` (liste d'IP exactes, par exemple `127.0.0.1`), lue dans `src/composition/container.ts`. Elle élargit `isAllowedAddress` (déjà injectable dans `httpFeedReader`) : `ip => isPublicAddress(ip) || allowed.includes(ip)`. Le test couvre ainsi toute la chaîne, garde comprise pour les autres adresses.
    - Coût : une porte de sortie de la garde anti-SSRF dans le code de production. Les variables d'environnement sont de confiance, mais la variable ne doit jamais être posée dans `.envrc`.
    - À faire en plus : un test qui vérifie que, sans la variable, `127.0.0.1` reste refusé, et la documentation de la variable dans le README.
- **Option B** : un vrai flux public (par exemple `https://martinfowler.com/feed.atom`). Aucun changement de code, mais le test dépend d'internet et du contenu du site : il devient instable et ne peut pas vérifier de titre précis.
- **Option C** : simuler `/api/feeds/*/items` dans le navigateur avec `page.route`. Aucun changement de code, mais la lecture du flux côté serveur n'est plus couverte : ce n'est plus vraiment un test de bout en bout pour les articles.

## Étapes

- [x] 1. **Décider de l'option pour la garde anti-SSRF** (A, B ou C), et de la CI (étape 9) : option A, et pas de CI dans cette issue.
- [x] 2. **Nettoyer Playwright** :
    - supprimer `example.spec.ts` et `demo-todo-app.spec.ts` ;
    - dans `playwright.config.ts`, mettre `baseURL: 'http://localhost:3100'`, ne garder que le projet `chromium`, et utiliser le reporter `list` en local et `html` à la demande.
- [x] 3. **Base e2e** : `integration-tests/support/prepare-database.ts` crée `code_gloss_e2e` si elle n'existe pas et applique `infra/database/scripts/migrations.sql`. Il lit les autres `POSTGRESQL_*` de l'environnement (direnv).
    - Test : le lancer deux fois de suite, sans erreur.
- [x] 4. **Faux serveur de flux** :
    - `integration-tests/support/feed-server.ts` (`node:http`, port 4100) sert `integration-tests/fixtures/craft-feed.xml` (un RSS 2.0 avec deux articles aux titres connus) et renvoie 500 sur `/broken.xml` ;
    - `Content-Type: application/rss+xml` : le lecteur refuse un type qui ne contient ni `xml`, ni `rss`, ni `atom`.
- [x] 5. **Garde anti-SSRF, selon la décision**. Pour l'option A :
    - test d'abord, dans `__tests__/src/composition/container.test.ts` ou dans un test du lecteur : sans la variable, `127.0.0.1` est refusé ; avec, seul `127.0.0.1` est accepté, et pas `10.0.0.1` ;
    - puis la lecture de la variable dans `container.ts` ;
    - puis la ligne dans le README.
- [x] 6. **`webServer`** dans `playwright.config.ts`, deux entrées :
    - le faux serveur de flux ;
    - `prepare-database` puis `next build && next start -p 3100`, avec `env: { POSTGRESQL_DATABASE: 'code_gloss_e2e', FEED_READER_ALLOWED_ADDRESSES: '127.0.0.1' }`, `reuseExistingServer: false`, et un `timeout` qui couvre le build (environ 180 s).
- [x] 7. **Le test** `integration-tests/feeds.spec.ts` :
    - un `beforeEach` qui vide `feed_subscriptions` de `code_gloss_e2e` avec `pg` (`clearFeedSubscriptions`, qui se connecte toujours à `code_gloss_e2e`, quelle que soit la base de la connexion reçue) ;
    - `test.describe.configure({ mode: 'serial' })`, puisque la base est partagée ;
    - le parcours principal (ajout, articles, rechargement, doublon, suppression), puis le flux inaccessible.
    - Vérifier qu'il échoue pour la bonne raison avant de le croire : par exemple, retirer l'appel à `loadFeed` après l'ajout, puis voir le test casser sur les articles.
- [x] 8. **Script et documentation** :
    - `test:integration` lance `playwright test` ;
    - pas d’alias `test:e2e` : un seul nom évite deux scripts qui font la même chose ;
    - documenter dans le README et `CLAUDE.md` les prérequis (conteneur Postgres démarré, direnv) et le fait que le test tourne à côté du serveur de dev, sur sa propre base.
- [ ] 9. **CI** (écartée de cette issue, suivie dans #187) : un job dans `validate-pull-requests.yml` avec un service `postgres`, `npx playwright install --with-deps chromium`, puis `npm run test:integration`. Il faudrait alors y passer aussi `npm run test:db`, qui ne tourne pas en CI aujourd'hui.

## Risques

- **Durée** : `next build` ajoute environ une minute à chaque lancement. Acceptable pour un test e2e. On pourra sauter le build quand il est à jour si ça gêne. Mesuré : un lancement complet, build compris, prend moins de 10 secondes en local.
- **Base de dev** : `code_gloss_e2e` est dans le même conteneur que la base de dev. Le `beforeEach` ne doit vider que `code_gloss_e2e` : `clearFeedSubscriptions` se connecte toujours à `code_gloss_e2e`, quelle que soit la base de la connexion reçue.
- **Ports** : 3100 et 4100 doivent être libres. Playwright échoue clairement si ce n'est pas le cas.
