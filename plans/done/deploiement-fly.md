# Plan — Déploiement sur Fly.io

## Contexte

code-gloss ne tourne qu'en local : Postgres dans Docker (bitnami), `next dev`, variables chargées par direnv. Ce plan le met en ligne sur Fly.io, avec une base Fly Managed Postgres.

## Décisions

- **Base** : Fly Managed Postgres (MPG), attachée à l'app par `fly mpg attach`, qui pose le secret `DATABASE_URL`.
- **Région** : `fra` (Francfort) pour l'app et la base. MPG n'existe pas à Paris (`cdg`). Les régions MPG les plus proches sont `fra`, `ams` et `lhr`.
- **Offre MPG** : Developer.
- **Machines** : une seule machine, arrêtée quand personne ne s'en sert (`auto_stop_machines = "stop"`, `auto_start_machines = true`, `min_machines_running = 0`). Le premier visiteur attend un démarrage à froid de quelques secondes. Avec une seule machine, le rate limiter en mémoire garde un seul jeu de compteurs.
- **Rate limit** : le point 16 de [feed-subscriptions-correctifs](../feed-subscriptions-correctifs.md) est corrigé **avant** le premier déploiement. Sans cela, `/api/ask` est contournable et chaque question dépense des tokens.

### Offre MPG retenue

- **Developer (retenue)** : 4 $ par mois, gratuite avec le crédit mensuel du plan Free (un cluster par organisation). 256 Mo, 5 Go maximum, pas de PgBouncer. Elle se met en pause après 15 minutes sans client, comme l'app : le premier visiteur attend aussi son réveil.
- **Basic** : 38 $ par mois, 1 Go de mémoire, PgBouncer, pas de pause.

## Contraintes trouvées dans le code

- **Fly Launch a déjà posé des fichiers** (PR #189) : `fly.toml` (app `the-code-gloss`, région `iad`, port interne 8080, machine de 256 Mo, `[build]` vide), `dbsetup.js` (lance `next build --experimental-build-mode generate` au démarrage, puis la commande passée en argument) et `.dockerignore` (copie du `.gitignore`, `.envrc` et `.claude/` compris). Le Dockerfile de l'app n'a pas été commité.
- **Le `Dockerfile` à la racine est celui de Postgres** (ADR 001, utilisé par `docker-compose.yml`). Avec `[build]` vide, `fly deploy` construirait cette image Postgres. L'image de l'app a besoin de son propre fichier, déclaré dans `fly.toml` (`[build] dockerfile`).
- **`dbsetup.js` construit l'app au démarrage de chaque machine** : un `next build` dans 256 Mo risque de manquer de mémoire, et chaque démarrage à froid le paie. Le build se fait dans l'image, les migrations dans la `release_command` : `dbsetup.js` n'a plus de rôle.
- **La connexion lit cinq variables** (`infra/database/connectionPool.ts` : `POSTGRESQL_HOST`, `PORT`, `DATABASE`, `USERNAME`, `PASSWORD`), alors que Fly donne une seule URL, `DATABASE_URL`. La doc MPG ne dit pas si SSL est exigé : à vérifier sur le cluster créé.
- **Les migrations passent par `docker exec postgresql psql`** (`npm run database:migrations`). L'image de l'app n'a ni `psql` ni le conteneur. Il faut un script Node qui applique `migrations.sql` (déjà rejouable), lancé par la `release_command` de Fly : elle tourne dans une machine temporaire avec la nouvelle image et les secrets, et un échec arrête le déploiement.
- **`getIp` prend le premier `X-Forwarded-For`** (`src/lib/rate-limiter.ts`), que le client choisit. Derrière Fly, le proxy pose `Fly-Client-IP`. La doc ne dit pas explicitement que le client ne peut pas le forger : à vérifier une fois déployé (étape 10).
- **Node 24** (`.nvmrc`) retire les types TypeScript nativement : un script `.ts` sans alias `@/` peut tourner dans l'image sans `tsx`, qui est une dépendance de dev.

## Étapes (TDD : test rouge → code → vert)

- [x] 1. **Décider de l'offre MPG** (Developer ou Basic).
- [x] 2. **Adresse du client derrière un proxy** (point 16 de feed-subscriptions-correctifs) :
    - une variable `CLIENT_IP_HEADER` (`fly-client-ip` sur Fly) : `getIp` lit ce header seulement si elle est posée, sinon `req.socket.remoteAddress` ;
    - `X-Forwarded-For` n'est plus lu ;
    - tests : sans la variable, un `X-Forwarded-For` ou un `Fly-Client-IP` forgé est ignoré ; avec, l'adresse vient du header choisi ; deux valeurs forgées depuis la même socket partagent le même compteur.
- [x] 3. **Connexion par URL** : `connectionPool.ts` utilise `DATABASE_URL` si elle est posée, sinon les `POSTGRESQL_*`. SSL selon ce que l'étape 8 trouve.
    - Tests : la configuration du pool dans les deux cas.
    - Fait avec `poolConfig(env)`. Le SSL vient de l'URL elle-même (`sslmode`, lu par `pg`), sans code en plus : à l'étape 8, vérifier que l'URL posée par `fly mpg attach` le précise si la base l'exige.
    - `src/mcp/stdio.ts` exige toujours les `POSTGRESQL_*` : le serveur MCP stdio reste local, il n'est pas déployé.
- [x] 4. **Script de migration** `infra/database/scripts/migrate.ts` : applique `migrations.sql` avec `pg`, sur `DATABASE_URL` ou les `POSTGRESQL_*`, sort en erreur si la migration échoue.
    - Test (`npm run test:db`) : le lancer deux fois de suite sur une base testcontainers, sans erreur.
    - Fait. Il réutilise `pgConnectionPool` (import relatif en `.ts`, sans alias `@/`) et tourne avec `node` seul, sans `tsx` : le test le lance ainsi, et vérifie aussi qu'une base injoignable le fait sortir en erreur.
- [x] 5. **Build standalone** : `output: 'standalone'` dans `next.config.ts`, en gardant la CSP et HSTS. Vérifier que `npm run start` et les e2e marchent toujours (sinon, adapter `start` à `node .next/standalone/server.js`).
    - Fait. `node .next/standalone/server.js` sert les pages, les API, `.next/static` (une fois copié) et garde la CSP et HSTS. Le dossier embarque `pg` et les SDK Anthropic et MCP.
    - `next start` marche encore, avec un avertissement (« does not work with output: standalone ») : `npm run start` et les e2e restent tels quels.
    - Le build copie le `.env` local dans `.next/standalone` : l'image ne doit jamais copier un `.next` construit en local, seulement celui de son étape de build (`.env` est déjà dans `.dockerignore`).
- [x] 6. **Image de l'app** `Dockerfile.app` (multi-étapes, `node:24-slim`) :
    - étape de build : `npm ci`, `next build` ;
    - étape finale : `.next/standalone`, `.next/static`, `public`, `migrations.sql` et `migrate.ts`, utilisateur non root, `HOSTNAME=0.0.0.0`, `PORT=3000` ;
    - `.dockerignore` : y ajouter `.env.sample` et les dossiers de tests et de rapports qui n'entrent pas dans l'image (`.envrc`, `.claude/` et `/private-doc` y sont déjà) ;
    - vérification locale : `docker build -f Dockerfile.app .` puis l'image lancée contre la base de dev.
    - Fait. `node:24.21.0-slim` (la version de `.nvmrc`), utilisateur `node`, `CMD ["node", "server.js"]`. Le projet n'a pas de dossier `public`. L'image finale copie aussi `infra/database/connectionPool.ts`, importé par `migrate.ts`.
    - Vérifié avec Docker contre la base de dev (réseau `code-gloss_default`, `DATABASE_URL` seule) : `node infra/database/scripts/migrate.ts` applique les migrations, et `server.js` sert les pages, les API, les fichiers statiques, la CSP et HSTS. Aucun `.env*` ni `.envrc` dans l'image.
    - `.dockerignore` complété : `.env*` (au lieu de `.env` et `.env.local` seuls), `.git/`, les tests, les configs d'outils, la documentation, les plans, les Dockerfiles et `fly.toml`. Le contexte de build tombe à environ 1 Mo.
    - Image de 442 Mo : à réduire plus tard si le déploiement est lent (`sharp` et `@img` viennent de Next).
- [x] 7. **`fly.toml`**, à partir du fichier de Fly Launch :
    - `primary_region = "fra"` (au lieu de `iad`), `[build] dockerfile = "Dockerfile.app"` ;
    - supprimer `dbsetup.js` ;
    - `[deploy] release_command = "node infra/database/scripts/migrate.ts"` ;
    - `[http_service]` : `internal_port = 3000` (au lieu de 8080), le reste déjà en place (`force_https`, arrêt et démarrage automatiques, `min_machines_running = 0`) ;
    - mémoire : garder 256 Mo si l'app tient dedans une fois le build sorti de la machine, sinon 512 Mo ;
    - une `[[http_service.checks]]` sur `/` ;
    - `[env]` : `NODE_ENV`, `CLIENT_IP_HEADER = "fly-client-ip"`. Jamais `FEED_READER_ALLOWED_ADDRESSES`.
    - Fait. `NODE_ENV`, `HOSTNAME` et `PORT` viennent déjà de l'image : `[env]` ne pose que `CLIENT_IP_HEADER`. La vérification de santé vise `/`, une page statique : elle ne touche ni la base ni le compteur du rate limiter.
    - Mémoire gardée à 256 Mo : à surveiller au premier déploiement (`fly logs`, redémarrages pour manque de mémoire), sinon passer à 512 Mo.
    - Non validé par `fly config validate` (flyctl absent de l'environnement de l'agent) : à lancer avant l'étape 9.
- [x] 8. **Infrastructure Fly** (commandes lancées par toi, elles créent des ressources facturées) :
    - l'app `the-code-gloss` existe déjà (Fly Launch) : vérifier avec `fly status` qu'aucune machine ni base n'a été créée en `iad` ;
    - `fly mpg create --region fra --plan <offre>`, puis `fly mpg attach <cluster> -a <app>` ;
    - `fly secrets set ANTHROPIC_API_KEY=…` ;
    - vérifier le format de `DATABASE_URL` et l'exigence SSL, pour l'étape 3.
- [x] 9. **Premier déploiement** : `fly deploy --ha=false` (une seule machine, en `fra`), après suppression des deux machines `iad` créées par Fly Launch, la `release_command` crée les tables, puis les seeds si on veut des gloses dès le départ.
- [ ] 10. **Vérifications en ligne** :
    - les pages, l'ajout d'une glose, les flux, la question box ;
    - les headers CSP et HSTS ;
    - un `Fly-Client-IP` et un `X-Forwarded-For` forgés n'échappent pas à la limite de `/api/ask` (6 questions de suite → 429) ;
    - un flux vers une adresse privée est refusé.
    - Fait le 2026-12-04 sur https://the-code-gloss.fly.dev : toutes les pages et les GET d'API répondent 200 (démarrage à froid d'environ 4 s), la CSP et HSTS sont là, HTTP redirige vers HTTPS (301), `/api/ask` répond 400 à une question vide.
    - Rate limit : 70 GET `/api/gloses` avec un `Fly-Client-IP` et un `X-Forwarded-For` forgés différents à chaque requête, premier 429 à la 57ᵉ (les 3 appels précédents partageaient le compteur). Le proxy Fly remplace donc `Fly-Client-IP` : le forger ne donne pas de nouveau compteur.
    - Trouvé en ligne : la page d'accueil et celle des personnes appelaient `http://localhost:3000/api/...` en dur (`src/actions/gloses-actions.ts`, `people-actions.ts`), bloqué par la CSP `connect-src 'self'` : aucune glose ni personne ne s'affichait. Corrigé avec des URL relatives (`/api/gloses`, `/api/people`), comme la page des flux.
    - Reste à vérifier à la main, car ils écrivent en base de production ou dépensent des tokens : l'ajout d'une glose, un flux vers une adresse privée refusé, une vraie question à `/api/ask`.
- [x] 11. **Documentation** : une section « Deployment » dans `CLAUDE.md` et le README (commandes Fly, secrets, migrations, `CLIENT_IP_HEADER`).
- [x] 12. **Déploiement continu** (plus tard, ligne « Add GitHub action for deployment » du journal) : une action `fly deploy` sur `main`, avec un jeton `FLY_API_TOKEN` limité à l'app.
    - Sorti de ce plan, suivi dans #191.

## Ordre conseillé

1 → 2 → 3 → 4 → 5 → 6 → 7 dans le code, puis 8 → 3 (SSL) → 9 → 10 → 11. L'étape 12 vient après.
