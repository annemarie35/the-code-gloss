# JOURNAL

## To see next

- [ ] Choose between French and english
- [x] Add tailwind properly to project and some ~~fancy~~ glossy [css](https://nextjs.org/docs/app/getting-started/css-and-styling)
- [ ] [Lazy loading](https://nextjs.org/docs/pages/building-your-application/optimizing/lazy-loading)
- [ ] Should I use Memo ?
- [x] Finish installation of https://typescript-eslint.io/getting-started
- [x] Run type checking (add husky before ?)
- [ ] Add [renovate](https://github.com/renovatebot/renovate/blob/main/docs/usage/getting-started/installing-onboarding.md)
- [ ] Migrate to new eslint config https://eslint.org/docs/latest/use/configure/migration-guide#ignoring-files
- [ ] Add GitHub action for deployment
- [ ] Add Zod validation, well, first use cases that needs Zod^^
- [ ] Add seeds to feed database
- [x] Test with test container
- [ ] Data Fetching from db (to be removed -> api call plus maybe a backend cause we don't want secrets in client side)
- [ ] Add test to form after reading some documentation on how to do it the better way
- [ ] Fix type-checking in husky (path problem)
- [ ] Delete branch after merge
- [ ] Continue hhtp client improvements https://blog.logrocket.com/modern-api-data-fetching-methods-react/
- [ ] Use a node server as appi ?

## TODO NEXT

- https://stackoverflow.com/questions/47015693/how-to-fix-throw-[globals.css](../src/styles/globals.css)of-exception-caught-locally
- clean/reset mocks in tests with before each
- do not import types from db ?

## 30/12/2026

- Page Food (issue #265, PR #268 en revue, [plan](../plans/done/035_page-food.md)) : des liens vers des articles, vidéos, podcasts et autres médias, avec auteur, tags, thèmes et une miniature facultative. On les ajoute, les modifie dans un dialogue et les supprime, et on filtre par type de média et par thème
    - La miniature est copiée par le serveur, jamais chargée depuis l'autre site : `guardedDownload` sort du lecteur de flux, qui s'en sert lui aussi, et passe chaque adresse et chaque redirection par la garde SSRF, avec 5 s et 1 Mio au plus
    - Seuls PNG, JPEG, WebP et GIF sont gardés, reconnus par leurs premiers octets et non par le `Content-Type` du site distant : un SVG peut porter du script. L'image vit en BYTEA et part avec `nosniff` et `default-src 'none'`
    - Chaque écriture est une seule requête avec des CTE : `PgPoolQuery` n'ouvre pas de transaction, et le lien et sa miniature changent ensemble
    - `useUserInvalid` : un champ ne passe en erreur qu'une fois modifié puis quitté, ou après un envoi raté. Écart avec Modern Web Guidance : le style suit `aria-invalid` plutôt que `:user-invalid`, absent de Safari 16.0 à 16.4
    - :clown_face: Avec le lien Food, la barre passait sur deux lignes, même à sa largeur maximale (1164 px demandés pour 1160) : liens resserrés sur ordinateur, menu replié jusqu'à 1220 px
    - :clown_face: Le titre du formulaire et le champ Titre portaient le même id : le champ perdait son nom accessible
    - :clown_face: Le serveur de dev refusait toute écriture : `.envrc` posait `READ_ONLY=false` sans `export`, et `next dev` ne la voyait pas
    - `/security-review` : aucune vulnérabilité. `/code-review` : la case « Retirer la miniature » se décochait après un refus du serveur, et un second envoi gardait la miniature en annonçant un succès. Corrigé
- Nuage des tags et des thèmes (issue #258, PR #260, [plan](../plans/done/033_nuage-tags.md)) : une page `/tags` où chaque tag et chaque thème grossit avec son usage, sur les gloses, les personnes et les citations, avec un filtre « Tags & Themes », « Tags » ou « Thèmes »
    - Tags comptés une fois par élément et fusionnés quand seule la casse diffère : `Open source` et `Open Source` ne font qu'un
- Barre de navigation (issue #230, PR #261, [plan](../plans/done/034_navbar-page-courante.md)) : une barre collante remplace l'en-tête, avec des liens plus grands et la page courante marquée par `aria-current="page"` et une pastille bordée, qui ne repose pas sur la couleur seule. Plus rien ne défile de côté, d'un téléphone de 320 px à un grand écran. Les remarques de la revue sont dans l'issue #262
- Les listes se ressemblent : même bloc gris et titre avec le nombre d'éléments sur chaque page (PR #257), message quand une liste est vide ou quand le filtre cache tout (PR #254), liens du menu nommés d'après leur page, « Gloses » et « People » (PR #256)
- Logo et favicon (PR #253, [plan](../plans/done/030_logo-favicon.md)) : la fée à côté du nom du site, décorative, et les favicons ICO, SVG et Apple liés depuis `_document.tsx`. La CSP ne change pas
- Tags and themes des citations (PR #252, [plan](../plans/done/029_quote-tags-themes.md)) : les thèmes sortent du modèle des gloses vers `src/core/domain/theme/`, partagés par les gloses et les citations, et la page des citations se filtre par thème
- Seeds : citations de Knuth, Perlis et Naur (PR #251), le théorème de Rice, Charles H. Moore et C. A. R. Hoare (PR #259), et la glose _Event-driven architecture (EDA)_ (PR #272 en revue)
- Nouvelles issues : page Ressources (#263), citations et personnes dans le flux RSS (#264), thèmes des personnes (#266), lien vers la documentation de l'API (#267), pagination des routes GET (#269), champ de recherche (#270), description des gloses portée à 800 caractères (#271). La validation zod est ajoutée à #263, #264 et #265

## 29/12/2026

- Usine logicielle (PR #247, plan `plans/028_software-factory.md`) : la CI bloque une pull request sur le lint, le format, le build, les tests unitaires, les tests de base de données et les tests end to end. Le ruleset de `main` demande ces quatre jobs et une approbation ; les réglages faits à la main sont décrits dans `documentation/configuration-github.md`
    - `@claude` sur GitHub écrit d'abord le plan dans `plans/`, et le code seulement sur une pull request étiquetée `plan-validé` par une personne qui a les droits d'écriture
    - Actions épinglées par SHA, permissions réduites, couverture qui échoue sous le niveau actuel, tests de mutation chaque semaine, tri des PR de Dependabot et revue de la semaine par Claude
    - Formulaires d'issue avec une definition of ready : fonctionnalité, bug, tâche technique
- Revue de sécurité des workflows (PR #250)
    - :clown_face: Les règles de la phase de plan, écrites dans `~/.claude/settings.json`, s'ancraient dans `~/.claude/src/` au lieu du dépôt : le plan pouvait modifier `src/`, et seule l'étape de garde le voyait après coup. Elles sont maintenant des chemins absolus
    - Les alertes de code scanning ne sont plus copiées dans une issue publique, et seul le marqueur de tri posté par `github-actions[bot]` compte

## 23/12/2026

- Retrait du déploiement sur Fly.io ([plan d'origine](../plans/done/011_deploiement-fly.md)) : `fly.toml`, `Dockerfile.app`, `migrate.ts` (la `release_command`) et `output: 'standalone'` sont supprimés, et la section Deployment quitte le README
    - Restent, valables pour tout hébergeur : `DATABASE_URL`, `CLIENT_IP_HEADER`, `READ_ONLY` et le compteur en mémoire du rate limiter, décrits dans la section « Production settings » de `CLAUDE.md`
    - Les cas de schéma de `migrate.test.ts` passent dans `migrations.test.ts`, qui applique `migrations.sql` directement avec `pg`
    - `.dockerignore` reste : `docker compose` s'en sert pour construire la base locale
- Site en lecture seule par défaut (PR #246) : sans `fly.toml`, plus rien ne posait `READ_ONLY=true`, et un nouveau déploiement aurait accepté toutes les écritures. Seul `READ_ONLY=false` les ouvre maintenant : une valeur absente ou mal tapée laisse le site fermé
    - `.envrc.sample`, `vitest.config.mts` et le `webServer` de Playwright posent `READ_ONLY=false`. Sans lui, 36 tests de routes tombaient en 403
    - Le plan des passkeys ne dépend plus de Fly : choisir l'hébergeur et le domaine vient en premier, puisqu'ils fixent le RP ID
- Citations (issue #233, PR #241, [plan](../plans/done/026_citations.md)) : une page `/quotes` liste, ajoute et supprime des citations avec leur auteur, leur source et leur année
    - :clown_face: En e2e complet, les specs lancées en dernier recevaient des 429 : toutes lisaient depuis 127.0.0.1 sur le même compteur de 60 GET par minute. Chaque test a maintenant sa propre adresse client (`x-e2e-client-ip`), que seul le `webServer` lit
    - `getByRole('alert')` trouvait aussi l'annonceur de route de Next : le sélecteur est limité au formulaire
- Seeds des citations (PR #242) : 11 citations, dont celles des notes TIL, et la skill `/add-quote`. Le texte passe à 2000 caractères pour garder le passage de Dewey ; la citation de Gibson garde « attribution incertaine »
- Fiches people (PR #243, [plan](../plans/done/027_fiches-people-ressources.md)) : 113 personnes dans les seeds, dont toutes celles de `ressources.md` sauf six, gardées de côté faute d'un second fait sûr (Boucard, Strømme, Barlindhaug, Johannessen, Fitz, Gaillot)
- Tests e2e de l'ajout d'une glose (PR #244, [plan](../plans/done/010_e2e-add-glose.md)) : titre débarrassé de ses espaces, limite de 100 caractères comptée comme PostgreSQL (100 emojis acceptés), `POST` d'une autre origine refusé
    - :clown_face: Le cas des espaces passait sans le `trim` du domaine : `toHaveText` et `getByText` normalisent les espaces. Il compare maintenant le `textContent`
- Correctifs restants de la page Flux RSS regroupés dans l'issue #245, dont le lien `localhost:3000` du flux RSS servi en production
- Atelier « Ce que l'agent peut casser » ([présentation](presentations/ce-que-l-agent-peut-casser/README.md)) : 50 à 60 minutes pour des collègues développeurs sur les risques d'un projet mené avec Claude Code, après la présentation sur la méthode de travail ([présentation](presentations/mener-un-projet-avec-l-ia/README.md))
    - Quatre familles de risques, chacune avec un incident du journal, un exercice de 5 minutes et sa parade : les données (le test sans mock du 07/12), l'argent (les 33,5 M de jetons du 21/12, la production ouverte en écriture), l'injection (`read_feed` et le HTML des flux tiers), la chaîne d'approvisionnement (le serveur MCP approuvé par son nom, `npx @latest`, la télémétrie)
    - Fil commun : un « No issues found » ne vaut que pour ce qui a été lu. Fin sur six murs à poser, chacun tiré du dépôt
    - Les trois exemples de code des exercices sont inventés, et marqués comme tels sur les diapositives

## 18/12/2026

- Frise chronologique des gloses (issue #224, PR #231, [plan](../plans/done/022_frise-chronologique.md)) : une page `/frise` range les gloses par année d'introduction, sur une bande horizontale où chaque année prend la même largeur. On voit le vide entre 1936 et 1968, et l'élan des années 2000
    - Piste D choisie parmi des maquettes. Lecture seule : la page réutilise `GET /api/gloses`, sans route ni port nouveaux
    - `toTimeline` et `layoutTimeline`, fonctions pures du domaine : chaque étiquette va sur la première ligne libre à partir de son année, sa largeur estimée d'après son titre
    - Liste ordonnée pour le lecteur d'écran, dans l'ordre des années, quelle que soit la ligne où l'étiquette est dessinée. Les gloses sans année vont dans une section « Date inconnue », jamais à la date d'ajout dans l'app
    - Filtre par thème dès la v1 : `toggleTheme` est maintenant partagé entre l'accueil et la frise. Lien « Timeline » dans la navbar ; la page courante dans la navbar attend l'issue #230
    - :clown_face: macOS masque la barre de défilement tant qu'on ne défile pas, et le plan comptait sur elle à la place du fondu. Barre toujours visible avec `::-webkit-scrollbar`, `scrollbar-color` gardé pour Firefox seulement : avec lui, Chrome ignore `::-webkit-scrollbar` et garde la barre flottante
    - Corrections après `/code-review` : traits sous les étiquettes, majuscules comptées plus larges, nom de la région d'après les années des gloses, arrêt au Tab seulement quand la frise déborde (`ResizeObserver`)
    - Le vide au-dessus des premières décennies recule sans disparaître : 40 px par an et des lignes plus basses, soit 10 lignes au lieu de 12 et une bande 25 % moins haute
- Fiche de révision : trois améliorations des logs des appels à Claude
    - Le statut n'apparaît plus deux fois (`401 401 {"type":"error",…}` devient `AuthenticationError: 401 invalid x-api-key`), et le `request-id` à donner au support d'Anthropic est ajouté
    - Chaque fiche logge ses tokens : environ 598 en entrée et 1 271 en sortie, soit 0,03 $ la fiche, 91 % pour la sortie ([analyse](analyses/fiche-révision-tokens-consommés-intérêt-cache.md))
    - :clown_face: Le `cache_control` du prompt système n'a aucun effet : environ 355 tokens, sous le minimum de 512 de `claude-opus-5-5`
    - :clown_face: La mise à jour du SDK Anthropic (1.16 → 1.22) ajoute déjà `(request_id: …)` au message d'une erreur sans corps : il apparaissait deux fois, corrigé
- Ajout de gloses (PR #228) : anti-corruption layer, broken windows, coding dojo, POLA, Gherkin, loi de Brooks, ubiquitous language, EventStorming, continuous delivery et deployment, SRE, manifeste du software craftsmanship, property-based testing, manifeste Agile, test de Turing, machine de Turing, LSP. Deux thèmes de plus : `AI` et `COMPUTER_SCIENCE`. Les sources sont dans `ressources.md`

## 17/12/2026

- La carte d'une glose sort de la grille (PR #222) : `GlossCard`, puis ses pastilles de tag et de thèmes. Le titre de la grille affiche le nombre de gloses, filtre compris
- Fiche de révision d'entretien (issue #223, PR #225, [plan](../plans/done/021_fiche-revision.md)) : un bouton de la carte ouvre un dialogue où Claude écrit une fiche sur le concept de la glose, en français ou en anglais
    - Plus simple que la boîte à question : pas de MCP ni d'outil, le serveur lit la glose par son id et appelle Claude une seule fois. Le navigateur n'envoie que la langue
    - Le prompt vit dans l'adaptateur Claude, la glose y entre entre balises `<glose>`, comme donnée. Le cœur ne sait pas qu'il y a un LLM
    - Le use case vérifie la langue et lit la glose avant d'appeler Claude : un 400 ou un 404 ne dépense aucun token
    - Garde-fous : `max_tokens` 4000 (la réflexion compte dedans, 2000 risquait de couper la fiche), 3 fiches par minute et par IP, origine, `READ_ONLY`. Rien n'est stocké
    - Info-bulle en CSS maison plutôt que `popover="hint"` et `interestfor`, qui demanderaient trois polyfills pour Safari 16
    - E2E contre un faux serveur de l'API Claude (port 4200), désigné par `ANTHROPIC_BASE_URL` dans le `webServer` de Playwright seulement : l'adaptateur reste le vrai, l'API réelle n'est jamais appelée
    - L'API est maintenant décrite en OpenAPI 3.1 (`documentation/api/openapi.yaml`), à la place de la collection Postman

## 14/12/2026

- Ajout de gloses sur les styles de TDD, ATDD, BDD et TCR (PR #221), avec leurs sources

## 11/12/2026

- Ajout de gloses sur le couplage et la structure du code, et sur l'injection de dépendances (article de Fowler)
- Année d'introduction d'un concept sur les gloses (issue #218, PR #219, [plan](../plans/done/020_glose-introduction-year.md))
    - Colonne `introduction_year` facultative : beaucoup de concepts n'ont pas d'année sûre. Le domaine refuse une année future, la base seulement une année ≤ 0, `now()` n'ayant pas sa place dans un `CHECK`
    - Règle des seeds : une année seulement quand le concept a été introduit, nommé ou énoncé cette année-là, pas « popularisé » ni une décennie. 25 gloses sur 56 en ont une
    - Les gloses déjà en base reçoivent leur année par un script de rattrapage à part, rejouable : `migrations.sql` garde le schéma seul
    - La carte affiche « Introduit en » dans un `<dl>` avec `<time dateTime="1974">`, le formulaire prend un champ facultatif en `inputmode="numeric"` plutôt que `type="number"`
    - Reste à faire : le déploiement sur Fly et le rattrapage de sa base

## 10/12/2026

- Relecture de la PR #216 : si la suppression levait une exception, la modale restait bloquée, sans « Annuler » ni Échap, et la page derrière restait inerte jusqu'au rechargement. Le cas n'arrive qu'avec un bug, puisque le client renvoie ses erreurs en valeurs, mais le piège était total. La modale affiche maintenant une erreur et laisse le visiteur réessayer ou annuler

## 09/12/2026

- Essai de [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) (issue #210, PR #212, [plan](../plans/done/018_modern-web-guidance.md)) : une skill qui fait chercher à l'agent un guide avant tout travail côté navigateur
    - Le code du CLI lu avant de le lancer : il n'envoie pas le code du projet, mais envoie par défaut à Google les recherches, les guides lus, le système et l'agent. Télémétrie refusée par un `.mwgrc` commité, et `--telemetry=false` sur chaque commande
    - Quatre essais de #207 sur des branches jetables, un sans la guidance, trois avec, comparés sur les mêmes critères avec une même sonde Playwright
    - :clown_face: Au deuxième essai, avec la consigne complète, l'agent n'a jamais appelé la skill : le résultat rejoignait celui de l'essai sans guidance. La consigne pèse plus que la skill installée
    - Au troisième, la skill citée dans la consigne ramène au `<dialog>` modal : Échap, piège et retour du focus fournis par le navigateur, et le seul essai qui place le focus après une suppression. En échange, plus de code, plus de temps, et une modale qui se fermait sur un échec
    - Décision : gardée, consultée au début de chaque issue avant d'écrire son plan (`CLAUDE.md`). Les points venus d'un guide sont marqués dans le plan et ne s'appliquent qu'une fois acceptés
    - CLI épinglé en `1.0.4` : autoriser `@latest` lancerait toute nouvelle version sans relecture
    - Navigateurs pris en charge écrits dans `CLAUDE.md` : Safari 16 et Chrome 110 au moins, car les guides utilisent sans repli tout ce qui est « Baseline Widely available »
    - Suites : la CSP (#213), les formulaires (#214), et les guides passkeys à lire avant l'authentification
- Confirmation avant de supprimer une personne (issue #207, PR #216, [plan](../plans/done/019_confirmation-suppression-personne.md)) : un double-clic sur « Supprimer » pouvait supprimer deux personnes, la carte suivante prenant la place de la première sous la souris
    - Premier plan écrit avec Modern Web Guidance, chaque conseil des guides accepté ou écarté un par un : `command` et `closedby` écartés pour Safari 16, et `form method="dialog"` parce que la modale ne doit pas se fermer avant la réponse
    - `<dialog>` modal ouvert au centre, loin du bouton de la carte, focus sur « Annuler ». « Supprimer définitivement » ignore un clic de double-clic, et `aria-disabled` garde le focus pendant l'envoi
    - Un refus garde la modale ouverte et affiche l'erreur en `role="alert"` ; une réussite donne le focus au titre « People »
    - jsdom n'a pas `showModal()` : `setup-tests.ts` le simule, et Playwright vérifie Échap, l'inertie de la page et le retour du focus
    - :clown_face: Le fond `backdrop:bg-black/50` restait transparent dans Safari 16.2 à 17.3 et Chrome 111 à 121 : Tailwind passe par une variable de `:root`, que ces versions ne transmettent pas à `::backdrop`. Remplacé par une couleur écrite en dur
    - :clown_face: Dans WebKit, comme dans Safari, un bouton cliqué ne prend pas le focus : après « Annuler », le focus revient au `body`. Comportement de la plateforme, laissé tel quel
    - Vérifié au clavier seul, avec axe, dans Chromium, WebKit et un vrai Safari 16
    - Reste : annuler une suppression après coup, et la même confirmation pour les gloses et les flux si le besoin existe

## 08/12/2026

- Corrections de l'ajout d'une personne avant la fusion de la PR #208
    - :clown_face: Prénom, nom et tags restaient remplis après un ajout : un second clic ajoutait la même personne
    - :clown_face: `URL.canParse` n'existe ni dans Safari 16 ni dans Chrome avant 120 : la page entière aurait planté dès qu'une personne avait un lien
    - Un lien `javascript:` enregistré avant la validation devenait encore un lien de la page : seules les adresses web en deviennent un
    - `https:ada.example.com` passait, car `new URL` en lit le protocole
    - L'année de naissance était bornée par l'année UTC : le 1er janvier, à l'est de Greenwich, on ne pouvait pas saisir l'année de sa propre date
- James O. Coplien ajouté aux seeds

## 07/12/2026

- Collection Postman des routes de l'API ([fichier](api/code-gloss.postman_collection.json)) : les écritures y envoient l'en-tête `Origin` attendu, et chaque requête décrit ses statuts, ses codes d'erreur et ses limites
- Lecture des gloses en architecture hexagonale (issue #194, branche `refactor/get-gloses-hexagonal`, [plan](../plans/done/013_get-gloses-refactoring.md)) : `GET /api/gloses`, `GET /api/rss`, l'accueil et la page `/rss`. Il ne reste que les personnes dans le flux en couches
    - Les tests Playwright d'abord, sur l'ancien code : six parcours de lecture, qui n'ont pas changé d'une ligne pendant le refactoring. Avant de leur faire confiance, sept pannes volontaires, chacune attrapée par le bon test
    - Use case `listGloses`, actions `list` et `rss` du controller, presenter du flux RSS. Le flux servi est identique à l'octet près à celui d'avant
    - Une seule lecture de la table, triée par id, pour le site et le MCP : l'ancienne n'avait pas d'`ORDER BY`
    - `filterByThemes` entre dans le domaine : une exception de moins à la règle de dépendance du cœur
    - `GET /api/gloses` renvoie `createdAt`, comme le `POST`, au lieu de `created_at` : la route, le client et les pages ont basculé dans le même commit
    - :clown_face: Une glose dont les tags sont `NULL` faisait planter l'accueil : les lignes étaient castées, pas converties. Et une date absente convertie en `''` l'aurait fait planter à son tour, car `formatDate('')` lève une `RangeError` : les pages n'affichent pas de date dans ce cas
    - :clown_face: Premier lancement des tests Playwright : le titre de la page est aussi un `h2`, compté comme une carte
    - Reste : le `<link>` du flux RSS pointe vers `localhost:3000` même en production, et un `]]>` dans une glose casse le XML
- Lecture des personnes en architecture hexagonale (issue #201, branche `refactor/get-people-hexagonal`, [plan](../plans/done/015_get-people-refactoring.md)) : `GET /api/people` et la page `/people`. Il ne reste que l'ajout et la suppression d'une personne dans le flux en couches
    - Même méthode que pour les gloses : sept tests Playwright sur l'ancien code, vérifiés avec dix pannes volontaires, puis inchangés pendant tout le refactoring. Seul l'ordre attendu a changé ensuite, avec le tri par date. Ils couvrent aussi l'ajout et la suppression, qui dépendent de la forme de la liste
    - L'entité `Person` porte une vraie date (`createdAt: Date | null`) et aucun nom de colonne SQL, ce qui reste à faire pour les gloses (#198)
    - `GET /api/people` renvoie des champs en camelCase : la route et la page ont basculé dans le même commit
    - Une erreur de lecture affiche son vrai message, et disparaît quand la liste se recharge bien
    - :clown_face: Sans `ORDER BY`, Postgres renvoyait une personne modifiée en fin de liste : les 340 personnes de la base de dev n'étaient pas dans l'ordre. Les dernières créées sont maintenant en premier
    - Reste : `POST` et `DELETE` n'ont pas de limite de débit, et la page retire la carte même quand la suppression échoue
- Suppression d'une personne en architecture hexagonale (issue #205, branche `refactor/delete-person-hexagonal`, [plan](../plans/done/016_delete-person-refactoring.md)) : `DELETE /api/people` et le bouton « Supprimer ». Il ne reste que l'ajout d'une personne dans le flux en couches (#203)
    - `?id=12abc` supprimait la personne 12, car `parseInt` ignore ce qui suit les chiffres. `parseId`, écrit avec zod et partagé avec les flux, le refuse : première brique de #204
    - `GET /api/feeds/99999999999/items` répondait 500, l'id étant trop grand pour Postgres : 400 maintenant
    - Une suppression refusée garde la carte et affiche l'erreur sous le bouton. Au-dessus de centaines de cartes, le message serait hors de l'écran
    - La page retient les id supprimés : une lecture en retard ne peut plus remettre une personne à l'écran
    - 30 suppressions par minute et par IP, sur leur propre compteur
    - :clown_face: Un test de la route, lancé avant le changement de code mais déjà privé de son mock, a supprimé une personne de la base de dev. Ligne restaurée depuis les seeds, et `npm run test` pointe maintenant vers une adresse où rien n'écoute : un mock oublié fait échouer le test
- Ajout d'une personne en architecture hexagonale (issue #203, branche `refactor/add-person-hexagonal`, [plan](../plans/done/017_add-person-refactoring.md)) : c'était la dernière action du flux en couches, qui a disparu avec `src/actions/`, `src/lib/http.ts`, `infra/repositories/` et `pino`
    - Avant de commencer, les réponses du `POST` mesurées sur la base e2e : `null` et `{}` créaient une personne vide, un lien `javascript:` était accepté, et un corps valide en `application/json` répondait 500
    - Zod vérifie la forme (`parse-body.ts`, deuxième brique de #204), `createPerson` les règles métier. Un test enregistre dans un vrai Postgres la plus longue personne acceptée : le domaine et les colonnes ne peuvent pas diverger sans le dire
    - Le formulaire affiche la vraie raison d'un refus, et garde toute la saisie
    - :clown_face: Après un refus, la biographie et le pseudo s'effaçaient, pas le prénom : React 19 remet à zéro les champs non contrôlés d'un formulaire à la fin de son action. L'action renvoie maintenant les champs refusés, qui redeviennent les valeurs par défaut
    - Le cœur n'a plus aucune exception à la règle de dépendance, et ESLint plus de liste d'imports tolérés
    - Reste : lire le corps des autres routes avec zod (#204), et demander confirmation avant de supprimer (#207)

## 04/12/2026

- Premiers vrais tests de bout en bout, sur la page des flux (PR #188, [plan](../plans/done/005_e2e-feeds.md)) : s'abonner, recharger, ajouter deux fois le même flux, se désabonner, et un flux injoignable
    - Les exemples générés par Playwright testaient playwright.dev et une app de démo, jamais code-gloss : supprimés
    - L'app testée est un build de production sur le port 3100, avec sa propre base `code_gloss_e2e` : les données de dev ne sont jamais touchées
    - Un serveur local sert des flux RSS fixes, pour ne pas dépendre d'internet. La garde SSRF refuse `127.0.0.1` : `FEED_READER_ALLOWED_ADDRESSES` ouvre des adresses exactes, pour ces tests seulement
    - :clown_face: Cette variable était lue aussi par le serveur MCP : exportée dans un shell, elle laissait `read_feed` atteindre n'importe quel port de la machine. Seules les routes des flux la lisent maintenant
    - :clown_face: Sur une machine neuve, le script se connectait à `code_gloss_e2e` pour la créer
    - Les specs tournent une par une : elles partagent une base, et chacune la vide avant ses tests
    - Reste : le job de CI (#187), et les tests de bout en bout de l'ajout d'une glose ([plan](../plans/done/010_e2e-add-glose.md))
- L'app est en ligne sur Fly.io (PR #190, [plan](../plans/done/011_deploiement-fly.md)) : https://the-code-gloss.fly.dev
    - Une machine de 256 Mo à Francfort, arrêtée quand personne ne s'en sert (environ 4 s de démarrage à froid), et une base Fly Managed Postgres dans la même région
    - `Dockerfile.app` pour l'app, puisque le `Dockerfile` à la racine construit le Postgres local. L'image ne contient que le build `standalone` de Next et le script de migration
    - Les migrations passent par `migrate.ts`, lancé avec `node` seul avant chaque déploiement : l'image n'a pas `psql`. Un échec arrête le déploiement
    - La limite de débit ne lit plus `X-Forwarded-For`, que le client choisit : il suffisait d'en changer à chaque requête pour y échapper, `/api/ask` compris. Vérifié en ligne avec 70 requêtes aux en-têtes forgés : la limite tient
    - :clown_face: Aucune glose ni personne ne s'affichait en ligne : les pages appelaient `http://localhost:3000/api` en dur, bloqué par la CSP. Corrigé avec des URL relatives
    - Reste : le déploiement continu (#191)
- Écritures fermées en production (PR #192) : n'importe qui pouvait ajouter ou supprimer des données et dépenser des tokens par `/api/ask`, car un client hors navigateur passe le contrôle d'origine
    - `READ_ONLY=true`, dans `fly.toml` seulement, fait répondre 403 `read-only` aux écritures et à `/api/ask`. Les lectures restent ouvertes, et le local écrit comme avant
    - C'est une garde provisoire : la suite est une connexion par passkey, réservée à la propriétaire du site (#193, [plan](../plans/012_authentification-passkey.md))

## 03/12/2026

- Règle de dépendance du cœur (PR #183) : ESLint refuse que `src/core` importe une couche extérieure, un framework ou un SDK
    - Suite d'une code review : un `import()` dont la source est un template literal ou une variable n'était pas vérifié, et un chemin relatif qui commence par `./` passait à travers la regex
    - Les conventions d'architecture passent de `CLAUDE.md` à `ARCHITECTURE.md`
- Ajout d'une glose en architecture hexagonale (issue #173, branche `refactor/add-glose-hexagonal`, [plan](../plans/done/009_add-glose-refactoring.md)) : quatrième morceau en [architecture cible](architecture-cible.md)
    - Entité `createGlose` (`domain/glose/NewGlose.ts`), erreur `invalid-glose`, `save` sur le port `GloseRepository`, use case `addGlose`, controller, client `gloses-api.ts`, action du formulaire à côté du composant
    - Ce qui change pour l'utilisateur : un champ vide ou trop long (100, 500, 200, les tailles des colonnes) donne une 400 avec un message affiché par le formulaire, au lieu d'une 500 ou d'une ligne vide
    - Les longueurs sont comptées comme PostgreSQL, en caractères : un emoji compte une fois
    - Limite de débit sur le `POST`, 10 par minute sur un compteur à part (`${ip}:glose-write`), avec le code `too-many-gloses` : une réponse partielle à #168
    - `orInternalError` sort des controllers dans son propre fichier, au lieu d'une troisième copie
    - `AddGlose`, `insertGlose`, `addGlossTerm` et `areValidThemes` sont supprimés. La lecture des gloses reste dans le flux en couches
    - Ajouter `save` au port casse le type-check du fake et de l'adaptateur Postgres tant qu'ils ne l'implémentent pas, et le pre-commit lance `tsc` : les trois changent dans le même commit, l'adaptateur avant le use case
    - :clown_face: `themes: [undefined]` était accepté : `find` renvoie `undefined` aussi quand l'élément trouvé est `undefined`. `findIndex` ne confond pas les deux
    - :clown_face: Un caractère NUL passait la validation et faisait échouer l'`INSERT` : PostgreSQL ne sait pas le stocker
    - :clown_face: En phase rouge, un `mockReturnValueOnce(false)` sur `rateLimit` faisait échouer le test du `GET` : l'ancienne route n'appelait pas `rateLimit` sur le `POST`, la valeur restait en attente pour le test suivant
    - Mermaid ne dessine un hexagone que pour un nœud, pas pour un groupe : dans le schéma du plan, le cœur est un seul nœud qui liste ses fichiers
    - Reste : `documentation/architecture.md` montre encore l'ancien flux (et `feeds-actions.ts`, `get-feeds.ts`, supprimés avec la migration des flux)

## 02/12/2026

- Boîte de question sur la page des gloses (issue #160, PR #163, [plan](../plans/done/007_question-gloses.md)) : un visiteur pose une question, Claude répond à partir des gloses seulement, en citant celles qu'il utilise
    - Troisième morceau en [architecture cible](architecture-cible.md) : erreurs `invalid-question` et `assistant-unavailable`, port `GlossaryAssistant`, use case `askGloses`, adaptateur `claudeGlossaryAssistant`, controller, route `POST /api/ask`, client `ask-api.ts`, composant `GlossQuestion`
    - Un vrai appel MCP, mais dans le même processus : le serveur MCP de Claude Code est relié à un client par `InMemoryTransport`, donc la page et Claude Code partagent le même `search_gloses`. Le connecteur MCP de l'API Claude aurait demandé un serveur public en HTTP
    - Seul `search_gloses` est donné à Claude : `read_feed` lui ferait lire des pages web non fiables pour des visiteurs anonymes
    - Garde-fous de coût, puisque chaque question dépense des tokens : 500 caractères, `max_tokens` à 4 000, 5 tours d'outil, 5 questions par minute et par IP sur un compteur à part (`${ip}:ask`, pour ne pas toucher au compteur partagé de l'issue #159)
    - Le 429 a un code, `too-many-questions` : un visiteur peut l'atteindre en usage normal, la page doit pouvoir l'expliquer. Les autres gardes de route restent sans code
    - La règle ESLint qui interdit `throw` (ADR 003) couvre aussi le code de la question
    - Tests de l'adaptateur avec un vrai client Anthropic dont le `fetch` rejoue un script : c'est la vraie boucle du tool runner qui tourne, contre un vrai serveur MCP en mémoire
    - :clown_face: `betaTool()` attend un schéma connu à la compilation pour typer l'outil, alors que celui de `search_gloses` arrive du MCP à l'exécution : l'outil est construit directement en `BetaRunnableTool`
    - :clown_face: La vérification de bout en bout a trouvé un 500 au chargement de `/api/ask` : le serveur de dev tournait depuis avant l'installation du SDK, et ne trouvait pas `@opentelemetry/api`. Node chargeait le SDK sans problème. Reste à refaire avec la clé API et un serveur redémarré
- Scout rule pendant la PR
    - `npm run lint` ignore le rapport de couverture généré (`coverage/`)
    - Les controllers se nomment dans leurs logs (`[code-gloss feeds-controller]`, `[code-gloss ask-controller]`)
    - Les tests n'écrivent plus d'erreurs dans la sortie : pino est remplacé par un faux logger, et les tests vérifient que l'erreur est journalisée au lieu de l'afficher
    - :clown_face: Une première recherche de `ERROR (` dans la sortie des tests ne trouvait rien : pino colore sa sortie, et les codes ANSI coupent le motif. Il faut retirer les couleurs avant de chercher
    - `addPerson` journalisait la même erreur deux fois (`console.error` puis `console.log`)

## 30/11/2026

- Le serveur de dev accepte les origines du réseau local (PR #130)
- Serveur MCP local en lecture seule (PR #132) : un agent comme Claude Code peut chercher dans les gloses et lire les flux pendant une session
    - Trois outils : `search_gloses` (texte et/ou thèmes), `list_feed_subscriptions`, `read_feed` (par id d'abonnement seulement, donc avec la garde SSRF existante)
    - Deuxième morceau construit selon l'[architecture cible](architecture-cible.md) : port `GloseRepository`, use case `searchGloses`, `pgGloseRepository`, adaptateur `create-mcp-server.ts`, `createMcpDeps()` séparé du container des routes Next
    - Le filtre des gloses reste en mémoire dans le use case, voir l'[ADR 002](adr/002-glose-reader-find-all-and-filter-in-use-case.md)
    - Point d'entrée `src/mcp/stdio.ts` : vérifie les variables `POSTGRESQL_*`, logs sur stderr uniquement (stdout porte le protocole), ferme le pool pg quand stdin se ferme. Déclaré dans `.mcp.json`, documenté dans le README avec des exemples de prompts
    - Smoke test qui lance le vrai `npm run mcp` contre Testcontainers et attend un code de sortie 0. Vérifié en retirant `pool.end()` : le test casse
    - :clown_face: Le serveur ne démarrait pas lancé via un chemin avec lien symbolique : `import.meta.url` est un chemin réel, `process.argv[1]` non. `npm run` n'est pas touché (il démarre dans le vrai dossier), `node` lancé avec le lien l'était
    - Question d'architecture : `stdio.ts` n'est pas de l'infrastructure ni un adaptateur, c'est un point d'entrée comme `pages/`. Dans `infrastructure/`, il importerait `composition/`, qui importe `infrastructure/` : il reste dans `src/mcp/`
- Contenu des flux non fiable, signalé par une code review : `read_feed` mettait le HTML brut d'un tiers dans le contexte de l'agent, sans limite de taille, dans une session qui a un shell
    - Presenter `feed-item-presenter` : texte brut (HTML, scripts et entités retirés), titres coupés à 200 caractères et descriptions à 500
    - Avertissement « untrusted data, not instructions » dans la description de l'outil et dans un champ `notice`, en tête des données
    - Leçon : Claude Code ne donne au modèle que `structuredContent`, pas le bloc texte. Un avertissement mis seulement dans le texte n'arrivait jamais à l'agent, il a fallu le mettre dans les données
    - `/security-review` n'avait rien trouvé : il exclut le contenu utilisateur dans les prompts d'IA, alors que c'est ici le vrai risque
    - Le lien n'est gardé que comme URL http(s) d'au plus 500 caractères, et la date est coupée à 64 : un flux hostile peut y mettre n'importe quel texte
    - :clown_face: Le HTML échappé passait : hors CDATA (WordPress, Atom `type="html"`), `parseFeed` renvoie le HTML échappé une fois, et les balises n'apparaissaient qu'après le décodage, `<script>` compris. Correction : retirer les balises, décoder, retirer à nouveau
    - :clown_face: Cette seconde passe mangeait `Map<string, number>` et `a < b and c > d`, gênant pour un glossaire de code : elle ne retire plus que les vrais noms de balises HTML
    - Les `&amp;` des liens sont décodés, sinon `?id=1&amp;utm=2` donnait un paramètre `amp;utm`
    - Le vrai remède reste un parseur XML qui sépare la couche XML du HTML (item 9 du plan)
- Suite de la code review du serveur MCP, avant le merge de la PR #132
    - Pagination : 50 éléments au plus par réponse, `offset` en entrée et `nextOffset` en sortie pour `search_gloses` et `list_feed_subscriptions`, avec un `hint` propre à chaque outil. Sans ça, les gloses au-delà de la 50e étaient inatteignables sans requête
    - Arrêt : le pool est fermé même si la fermeture de la connexion échoue (un pool ouvert garde le process en vie), et le serveur sort proprement sur SIGTERM et SIGINT, vérifié par un smoke test qui casse sans les handlers
    - Un listener `error` sur le pool pg : sans lui, redémarrer Postgres pendant une session tuait le serveur sans log utile. Vérifié avec un Postgres jetable redémarré sous un serveur en marche
    - Avertissement dans le README et `CLAUDE.md` : Claude Code approuve le serveur une fois, par son nom, puis lance le script `mcp` de la branche courante avec les identifiants direnv. Relire une PR externe avant de lancer `claude` dessus
    - Reste : la CI ne lance pas `npm run test:db`, donc les smoke tests ne tournent qu'à la main
- Ajout de skills TDD (`/tdd-wealcome` et ses patterns), écrits pour un autre projet (NestJS, Prisma, chemins `test/`) : à adapter à code-gloss
- Documentation de l'architecture du serveur MCP (PR #135) : [architecture-mcp.md](architecture-mcp.md), avec trois schémas Mermaid (vue d'ensemble, lecture d'un flux, cycle de vie du process)
    - Deux code reviews de la doc elle-même : légende du schéma contredite par ses propres flèches, tableau des tests qui ne citait que ceux de la PR #132 (la garde anti-SSRF de `read_feed` semblait non testée), promesses trop fortes (« lecture seule » alors que `read_feed` contacte des sites tiers)
    - :clown_face: La liste des fichiers à relire avant de lancer `claude` sur une branche externe oubliait `tsconfig.json` (les `paths` de l'alias `@/*`), un `.npmrc` et `.claude/settings.json`. Leçon : aucune liste n'est complète, la seule option sûre est de relire sans lancer `claude` depuis le dépôt
    - Mermaid ne style les flèches que par leur numéro d'ordre (`linkStyle 10,12,15,16,17`) : ajouter une flèche décale les couleurs
- Seeds des flux : les 8 abonnements de la base de dev dans `seeds.json` et `gloses_seeds.sql`, avec `ON CONFLICT (url) DO NOTHING` pour qu'un seed relancé ne casse pas sur la contrainte d'unicité. Vérifié sur une base jetable, chaque seed lancé deux fois
- Plan du premier vrai test e2e, sur la page des flux (PR #136), sans code encore
    - Next 16 refuse un second `next dev` sur le même projet : le test tournera sur `next build` puis `next start`, sur le port 3100, avec sa propre base `code_gloss_e2e`
    - Playwright démarre les `webServer` avant `globalSetup` : une base Testcontainers ne peut pas être transmise au serveur Next
    - Décision à prendre : la garde anti-SSRF refuse un faux flux servi en local, et `page.route` ne voit pas une requête partie du serveur
- Jardinage de la documentation : section knex retirée de `CLAUDE.md` (knex n'est pas installé), `create:database` remplacé par `database:migrations`, chemin de `migrations.sql` corrigé dans l'ADR 001, test `create-glose.test.ts` renommé `add-glose.test.ts`, points 2 et 13 du [plan](plan.md) cochés
    - :clown_face: Un `git switch` interrompu par le sandbox (écriture de `.git/config` refusée) a mis les fichiers de `main` sans déplacer `HEAD` : `git status` montrait l'inverse de tous les commits de la branche. Rien n'était perdu, il ne manquait que `git symbolic-ref HEAD`

## 26/11/2026

- Après-midi : thèmes et seeds (PR #128, #129, #131)
    - Nouveaux thèmes `TEST`, `WEB`, `ARCHITECTURE` et `SOFTWARE_ENGINEERING`, imposés par la base, et l'API refuse les thèmes inconnus
    - `SOFTWARE_ENGINEERING` stocké sans espace (identifiant plus solide), affiché « SOFTWARE ENGINEERING »
    - 46 gloses dans les seeds (pratiques, tests, architecture, lois), titres en anglais, faits relus, sources ajoutées dans les [ressources](ressources.md)
- Plans du serveur MCP ([plan](../plans/done/003_mcp-server-local.md) et [améliorations](../plans/done/004_improve-gloses-mcp.md)), et choix du SDK MCP v2

- Pourquoi la review de la GitHub Action ne dit jamais rien alors que `/code-review` en local trouve de vrais bugs ? Note [code-review-local-vs-github-action](second-brain/20-notes/code-review-local-vs-github-action.md) dans le second brain (PR #124)
    - Pas le même outil (plugin `code-review` contre commande intégrée), pas le même modèle (Sonnet contre Opus), et l'Action n'avait presque rien lu sur la PR #120 : 19 s, 5 tours, 0,11 $ pour ~1 500 lignes
    - Sources ajoutées : The Tech Away #17, Matt Pocock sur le goulot des PR, Greptile sur les modèles qui relisent mal leur propre code
- Fin de la garde d'origine partagée (PR #122) : `isSameOrigin` passe **avant** le rate limit sur people et feeds. Une requête d'une autre origine consommait le quota de l'IP avant d'être refusée, donc un site tiers pouvait épuiser la limite d'un visiteur (état intermédiaire : les limites d'écriture ont été retirées ensuite dans la PR #125, voir plus bas)
    - :clown_face: Le diff de feeds supprimait au passage le test de non-régression SSRF (`?url=http://169.254.169.254/...`). Remis en place
- Suites de la revue locale de la PR #122 (PR #125), un commit par point
    - Test de refus d'origine pour gloses : le seul test vérifiait l'appel à `isSameOrigin`, pas le 403. Vérifié en retirant la garde : le test casse
    - En-tête `Allow` sur le 405 de people, import d'`origin-check` sans `.ts` partout, gloses répond directement sans `let` inutiles
    - `setHeader` fourni par `createMockApiResponse` au lieu d'être ajouté à la main dans chaque test
    - **Choix assumé** : plus de limite de débit sur les écritures (POST, DELETE) de gloses, people et feeds. Seule la garde d'origine reste, et elle ne protège que du CSRF depuis un navigateur : un script qui envoie `Origin` et `Host` identiques n'est plus limité. Seuls les GET restent limités
    - Reportés dans le [plan des correctifs feeds](../plans/002_feed-subscriptions-correctifs.md) : `getIp` fait confiance à `X-Forwarded-For` (point 16), `JSON.parse(req.body)` sans garde donne 500 au lieu de 400 (point 17)
- Nouvelle review Claude dans la GitHub Action (PR #126)
    - Même sur Opus, l'Action a répondu « No issues found » sur la PR #125 (9 tours, 0,86 $), alors que la revue locale signalait les écritures sans limite
    - Le plugin `code-review` écarte ce dont il n'est pas sûr, les problèmes antérieurs à la PR et ce qui semble voulu. Remplacé par un prompt propre au repo : suivre le flux entre les couches, signaler les régressions de sécurité même voulues, gravité sur chaque remarque, toujours une synthèse de ce qui a été lu
    - Leçon : un « No issues found » ne prouve rien tant qu'on ne sait pas ce que l'agent a lu

## 25/11/2026

- Mutation testing : PR #117 mergée (mutants survivants tués dans le client HTTP, les routes API, les pages et les composants)
- Correction des vulnérabilités des dépendances Node, PR Dependabot #118 (22 mises à jour) encore ouverte
- Les seeds insèrent aussi les personnes depuis `seeds.json` (PR #119)
- Abonnements aux flux RSS stockés en base au lieu du `localStorage` (PR #120), premier morceau construit selon l'[architecture cible](architecture-cible.md) : entités → ports → use cases → adapters → `container.ts` → route fine
    - `CLAUDE.md` pointe maintenant le code neuf vers l'architecture cible
    - Correctifs après la revue locale : 409 au lieu de 500 quand deux abonnements au même flux arrivent en même temps (code pg `23505`), URLs normalisées avant stockage, flux supprimé qui ne réapparaît plus quand son chargement finit en retard, appel de l'API en URL relative, tests de contrat des ports
    - **SSRF corrigée** : le serveur ne va plus chercher n'importe quelle URL passée en `?url=`. Lecteur HTTP qui refuse les IP privées et de lien local (y compris après résolution DNS et redirections), timeout de 5 s, corps plafonné à 2 Mo, et articles servis seulement pour les flux enregistrés (`/api/feeds/[id]/items`)
    - Diagrammes d'architecture et suivi dans le [plan des correctifs feeds](../plans/002_feed-subscriptions-correctifs.md)
- Review de la GitHub Action passée sur Opus avec tout l'historique git (`fetch-depth: 0`) (PR #121), après le faux négatif de Sonnet sur la PR #120
- Désactivation de la génération des règles d'agent par Next.js (PR #123)
- Début de la garde d'origine partagée (`src/infrastructure/http/origin-check.ts`) pour gloses et people, et gloses refuse les méthodes non gérées (PR #122)

## 24/11/2026

- Ajout d'un [second brain](second-brain/README.md) pour organiser ma veille technique (PR #105)
    - Markdown pur avec liens `[[wiki]]`, ouvrable comme vault Obsidian
    - Workflow : capture (`00-inbox/`) → fiche de lecture (`30-sources/`) → note atomique (`20-notes/`) → action (`50-radar/`, spike, ADR)
    - Areas (`40-areas/`) comme pages d'index : sécurité, frontend, testing, architecture, IA, leadership
    - Règle d'or : pas de fiche sans « application concrète », sinon ça finit en pile de favoris
    - Deux skills Claude Code pour automatiser : `/veille <url>` crée la fiche source et la relie aux areas, `/weekly` prépare la note hebdo et trie l'inbox
    - `/second-brain` retiré du `.gitignore` pour versionner les notes
- Nouvelle note [claude-code-pr-review-agent](second-brain/20-notes/claude-code-pr-review-agent.md) : comment brancher un agent Claude Code qui fait la code review des PR (GitHub Action `anthropics/claude-code-action`, `/install-github-app`, ou `/code-review` en local)
    - À tester sur ce repo, en ajoutant au prompt les règles de couches du `CLAUDE.md`
- Ajout des workflows GitHub Claude Code Review et Claude PR Assistant (PR #108)
- Les seeds insèrent enfin les thèmes et la date de création des gloses, en SQL comme en TypeScript (PR #109)
    - Nouveau thème `DESIGN`, test unitaire des seeds lancé par `npm run test`, remplacement du matcher déprécié `toBeCalledWith`
    - Templates du second brain exclus de Prettier (il cassait le placeholder `{{date}}`)
- Déplacement de la doc et du second brain dans le dossier `documentation/` (PR #110)
- Ajout de l'[architecture cible](architecture-cible.md) et d'une colonne d'avancement dans le [plan](plan.md) (PR #111)
- Ménage : suppression d'un paquet inutilisé, `@types/pg` passé en `devDependencies`, retrait des `'use server'` inutiles (sans effet avec le Pages Router), rapports barad-dur ignorés
- Affichage des thèmes des gloses dans les cartes de la grille (PR #113)
    - Extraction d'un composant `ThemePill` réutilisé par le filtre et les cartes, restreint aux valeurs de `Theme`
    - Les thèmes des gloses sont typés `Theme[]` au lieu de `string[]`
- Scripts `format:check` et `format:fix`, `node_modules` imbriqués ignorés par Prettier (PR #114)
- Mise en place du test de mutation avec [Stryker](https://stryker-mutator.io/) et le runner Vitest : `npm run test:mutation` (PR #115)
    - `.claude` et `.agents` exclus de la copie du sandbox Stryker
    - Premier passage : score global de 62,56 % (493 mutants tués, 193 survivants, 102 sans couverture). Les failles sont suivies dans un nouveau chantier du [plan](plan.md#chantier--failles-révélées-par-le-test-de-mutation)
- Chasse aux mutants survivants (PR #116 et branche `test/mutation-http-and-api`)
    - `ThemePill` : la classe de l'état sélectionné n'était pas vérifiée ; `?.` inutile retiré dans `filterByThemes`
    - `httpClient` : 35,7 % → 71,4 % en couvrant les réponses non `ok`, le JSON invalide et les erreurs réseau. Le reste porte sur la config de pino
    - Routes API : `feeds.ts` 100 %, `gloses.ts` 97,9 %, `people.ts` 98,6 %. Les tests vérifient maintenant le corps des réponses, plus seulement le code HTTP (helper `createMockApiResponse`)
    - Pages et composants : `feeds.tsx` 8,6 % → 90,5 %, `index.tsx` 34,8 % → 91,3 %, `about.tsx` 100 %, `gloss-grid.tsx` 97,6 %, `gloss-terms-form.tsx` 95,8 %
    - :clown_face: Stryker a révélé un test faux : le test « erreur de chargement » de l'index faisait le rendu avant de mocker `fetch` et vérifiait en fait le message de chargement
    - Leçon : une partie des survivants sont des mutants équivalents (catch vidé qui donne le même 403, dépendances de `useEffect`, `trim()` sur un `input type="url"`). Viser 100 % n'a pas de sens

## 23/11/2026

- Correction du bug n°1 (critique) du [plan de modifications](plan.md) : les thèmes des gloses sont enfin persistés (PR #103)
    - Le formulaire envoyait `glose-theme` mais l'action ne le transmettait pas et l'`INSERT` n'écrivait pas la colonne `themes` : le filtre par thème ne marchait que sur les données de seed
    - L'action récupère maintenant les thèmes avec `formData.getAll('glose-theme')`, le repository les passe à la requête (`themes ?? []`) et `INSERT_GLOSE` écrit la colonne `themes`
    - Tests ajoutés/mis à jour sur l'action, le service, les requêtes SQL, les seeds et les repositories
- Ajout de la doc d'architecture et du plan de modifications (PR #104)
    - [architecture.md](architecture.md) : diagramme Mermaid des couches Pages → Actions → API routes → Services → Repositories
    - [plan.md](plan.md) : les 15 modifications issues de l'[audit](audit-claude.md), classées de critique à faible (SSRF sur `/api/feeds`, validation des entrées des routes API, URLs `localhost` en dur, identifiants de base versionnés, CSP, rate limiter…)
    - Ajout dans `CLAUDE.md` du bloc généré par `next dev` qui rappelle aux agents que Next.js 16 a des breaking changes
- Formatage du README et de l'audit avec Prettier

## 22/09/2026

- Ajout du skill [security-audit](https://github.com/cloudflare/security-audit-skill) de Cloudflare via `npx skills add https://github.com/cloudflare/security-audit-skill --skill security-audit`
    - Installé dans `.agents/skills/security-audit/`, symlinké pour Claude Code
    - Ce skill transforme l'agent en auditeur de sécurité automatisé en 6 phases : reconnaissance, hunting ciblé, validation des findings, output structuré, vérification indépendante et rapport final
    - Produit un `findings.json` (findings confirmés / à valider / rejetés) et un `REPORT.md`
    - Bénéfice concret pour ce projet : détecter des vulnérabilités dans les API routes (injection SQL, CSRF bypass, validation manquante), les actions server-side, et la configuration CSP/headers dans `next.config.ts`
    - Usage : "security audit this codebase" ou "find security vulnerabilities in ./src"

## 24/06/2026

- Ajout de la possibilité de supprimer une personne depuis sa carte dans `PeopleGrid`
    - Nouveau bouton "Supprimer" affiché via une prop `onDelete?: (id: number) => void`
    - Stack complète implémentée : SQL → repository → usecase → API route (DELETE) → action → `PeopleList` → `PeopleGrid` → page `people.tsx`
    - La personne est retirée du state local après suppression sans recharger la liste
- Refactoring : renommage de `card-grid.tsx` en `gloss-grid.tsx`
    - Composant `CardGrid` → `GlossGrid`, types et variables internes mis à jour
    - Import mis à jour dans `gloss-terms-list.tsx`
- Ajout de reviewdog dans les GitHub Actions pour annoter les PRs avec les erreurs ESLint directement sur les lignes du diff
- Mise à jour du `.gitignore` pour ignorer `infra/database/scripts/backups/gloses.csv`

## 16/06/2026

- affiche la liste des personnesfor p
- installation de la librairie https://lacrafterie.tech/barad-dur/. Barad-Dur est un outil CLI écrit en Rust qui analyse la santé de vos dépôts Git en profondeur. Il ne se contente pas de mesurer la qualité du code : il évalue aussi la dynamique d'équipe, la dette temporelle, et la robustesse organisationnelle.

## 13/05/2026

- `psql $POSTGRESQL_DATABASE_URL -f infra/database/scripts/add_themes_to_gloses.sql`

## 06/05/2026

- Ajout de vice dans les github actions
- Pr dependabot mergée -> mise à jour du code

### Résumé de la correction :

- \_app.tsx → remplacé par le vrai wrapper Next.js (App({ Component, pageProps })). C'est là que
  vit l'import de globals.css (qui s'applique à toutes les pages).
- index.tsx → créé avec le contenu de la page d'accueil (formulaire + liste).
- **tests**/index.test.tsx → import mis à jour vers index au lieu de \_app.

Sans index.tsx, Next.js ne savait pas quelle page servir sur /, ce qui provoquait l'erreur de
navigation hard vers la même URL.

### Tous les tests passent — 18 fichiers, 44 tests. Voici un résumé des corrections :

1. import_json_file.test.ts : vi.mock('fs') et vi.mock('path') sans factory ne créent pas de vrais vi.fn() dans Vitest 4. Ajout de factories
   explicites avec les méthodes nécessaires (existsSync, readFileSync, resolve). Les mocks sont également déplacés au niveau module (hors du
   describe).
2. gloses-actions.test.ts et gloss-terms-form.test.tsx : headers: new Headers() dans expect.objectContaining ne correspondait pas aux headers
   réels (qui contiennent Accept: application/json). Suppression de cette propriété de l'assertion.
3. get-gloses.test.ts et create-glose.test.ts : vi.mock('pg', ...) était appelé à l'intérieur d'un bloc it(). Vitest 4 exige que les mocks
   soient au niveau module pour être correctement hissés. De plus, le constructeur MockPool utilisait une arrow function incompatible avec new —
   remplacé par une fonction classique.

## 21/01/2025

- fix test on faking timer

## 03/01/2025

- working on testing actions create et getall gloses for success and failing cases
- https://stackoverflow.com/questions/77734117/cache-response-data-in-nextjs-api-route

## 02/01/2025

- some refactoring on api call and managing errors
- test failure api call in index page

## 31/12/2024

- Fix mocking fetch and add test help for mocking rejected api calls

## 30/12/2024

- Add and fix tests (improve mocking)
- Extract fetch call to an http client instead of callint from actions
- Testing api call in forms is a nightmare...
- Discovered a bug with knex, once a I made an insert, select \* returns the answer from the insert 🤡
- Mock action
    - The problem with that was that I couldn't unmock for testing mocked api call

## 27/12/2024

- Always fun with react testing library, got this error https://github.com/testing-library/dom-testing-library/issues/716
    - the form is [standard html form](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/form)
    - it was fixed by adding `aria-labelledby` to label
- :recycle: Move folders to src and rearrange files structure
- :lipstick: Add some text on about page, so I start to create some reusable ui components
- :monocle_face: Since I move app and layout pages, the build is broken `You are attempting to export "metadata" from a component marked with "use client", which is disallowed.` -> https://github.com/vercel/next.js/discussions/51002
- then another error on build `webpack config.resolve.alias was incorrectly overridden. https://nextjs.org/docs/messages/invalid-resolve-alias`
    - go further with:
        - https://nextjs.org/docs/app/building-your-application/rendering/composition-patterns
        - https://nextjs.org/docs/app/building-your-application/optimizing/metadata#static-metadata
- `Unexpected end of JSON input` https://github.com/webpack/webpack/issues/18963 -> upgraded to node v23.3.0
- new error with import of `./src/styles/globals.css`
  Global CSS cannot be imported from files other than your Custom <App>.
- playing with api and use state action
    - https://www.youtube.com/watch?v=GgyP0_b-WPY
    - fetch
    - https://dev.to/rashidshamloo/api-data-fetching-in-react-nextjs-289d
    - need to be cleaned ^^
    -

## 26/12/2024

- enabled dependabot for project https://github.com/annemarie35/the-code-gloss/settings/security_analysis
- I've been reading, cleaning notes, try for organise my toughts and how to progress with this app.
    - Adding an api call after submitting the form ? Well, finish the form before
    - Start a small Hapi server + a postgresql for training ? Add docker ? I have already done that in some past work experience and not sure if it worth it for the moment
    - Working on architecture ? Like in this tutorial https://medium.com/@martin_42533/building-a-clean-next-js-app-with-hexagonal-architecture-and-redux-7c898ac26e66 (well, I don't think I need Redux for the moment)
- Add a postgres database to project to store data
- Add Knex to make db queries
- :clown_face: Always a pleasure to have import errors like this https://github.com/oven-sh/bun/issues/7886, can't build with knex module
    - adding as suggested https://github.com/vercel/next.js/discussions/26420 this below in next.config.ts did not work so i add to install all required modules for knex...
    ```js
    const nextConfig: NextConfig = {
      experimental: {
          externalDir: true
      }
    }
    ```
- Fetch data from db on home page

## 24/12/2024

Add some style to the pages, improve the nav venue and make tailwind work on all pages.
Still something not working with tailwind on production [https://the-code-gloss.osc-fr1.scalingo.io](https://the-code-gloss.osc-fr1.scalingo.io)

Now that I have some components and the beginning of the form, let's go back to tools. Just finished the config for **prettier** and add **husky** to pre-commit.
I keep using next lint instead of **eslint** for the moment, see that [discussion about the difference between next lint and eslint](https://github.com/vercel/next.js/discussions/36440) for config if I decide to change that.

Wondering what is that .mjs extension

> The .mjs extension makes the file use the ES modules (ESM) format. Node interprets .js files in the CommonJS (CJS) format by default, but if you have "type": "module" in your package.json, you can also use eslint.config.js.
> [source](https://typescript-eslint.io/getting-started/)

## 23/12/2024

Some error `Error: Invalid Chai property: toHaveAttribute ` with testing library, Custom jest matchers and vitest, types were not recognized... 😭 The jest setup files inferno !
Fixed with this [solution](https://stackoverflow.com/questions/77611978/invalid-chai-property-in-vitest) but, have a failed to import problem with vite () that was caused by the fact that when I installed `└──> npm install --save-dev testing-library/jest-dom ───┘` there was no package version number but the link to the github repository, maybe there was a problem with installed version in node_modules. Whatever happened, it works now.

I check then that css was working fine with tailwind, so i just add a background and some style on h1 to do so

Then I add the form, don't want to use react-form-hook or another library for the moment. Saw somebody on linkedin writing that using the `useActionState` hook can be a simple way to do it. So it is ok for me to start somewhere, I will use it and test it.

> The useActionState hook allows you to update component state based on the result of a form action. Essentially, it provides a way to manage state that is tied to form submissions, giving you greater control and flexibility over how your forms behave.
> [source](https://medium.com/zestgeek/understanding-the-useactionstate-hook-in-react-real-life-examples-f1d2350d4932)
>
> Talking about tests baby, reading [Kent C. Dodds](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library) may help.

## 18/12/2024

- I was trying to add a router and use finally the nextjs router with adding pages in `src/pages` and `next/link`. First add the `react-router-dom` library that was redirected to `react-router` and it seems that Yagni for the moment
- Switching from VueJs/Vitest to react testing library is a little bit painful
    - would like to test unitary my component and just check that page contains the component but i didn't found how to do it, so i have used [data-test-id](https://testing-library.com/docs/queries/bytestid/) but not sure is it a good practice
    - i had to refresh my memory with the right usage of `react-testing-library` some returns boolean, other data and maybe i should add some `async/await` sometimes. [See](https://timdeschryver.dev/blog/making-sure-youre-using-the-correct-query#byrole-provides-a-solution-to)
- Add a simple layout for the pages, with a header, navbar and footer
    - Typescript
    - ...to continue
- Attend a very nice [workshop](https://www.next-level.run/webinar-web-perf-bundle-optimisation) focused on three essential tools for optimizing your JavaScript code, efficiently managing your bundles and improving the performance of your React applications with Chrome's profiler, stats.json and Bundle Analyzer and React Profiling. See [https://www.fasterize.com/fr/blog/vitesse-chargement-chiffres-cles-web-performance/](https://www.fasterize.com/fr/blog/vitesse-chargement-chiffres-cles-web-performance/)

# Done

- [x] Where do I store data ? First a file read/write with fs and then add a database with knex as a query builder or another (should ask the React community) https://github.com/vercel/next.js/tree/canary/examples/with-knex
