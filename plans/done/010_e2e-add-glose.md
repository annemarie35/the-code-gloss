# Plan — Test end to end : ajouter une glose

## Contexte

L'ajout d'une glose passe maintenant par l'architecture hexagonale ([plan](done/add-glose-refactoring.md), PR #184). Ses tests couvrent chaque couche séparément, avec des fakes et des stubs, et `pgGloseRepository` contre un vrai PostgreSQL. Aucun test ne fait le chemin complet :

1. le navigateur ;
2. le formulaire `GlossTermsForm` et son action ;
3. le client `src/client/api/gloses-api.ts` ;
4. la route `POST /api/gloses`, avec son contrôle d'origine et sa limite de débit ;
5. le contrôleur, le use case et l'entité ;
6. PostgreSQL.

Ce plan ajoute ce test. Il suit les décisions de [e2e-feeds.md](e2e-feeds.md) (serveur `next start` sur le port 3100, base `code_gloss_e2e`, Chromium seul) et partage son infrastructure.

## Ce que le test couvre

Un parcours utilisateur sur la page d'accueil, base vide :

1. Remplir le formulaire avec un titre entouré d'espaces, une description, des tags et le thème `CRAFT`, puis cliquer sur « Ajouter » : le message « Nouveau terme <titre> ajouté avec succès » s'affiche, avec le titre sans ses espaces.
2. Recharger la page : la carte de la glose apparaît (titre en `h2`, description, thème). Elle vient de la base.
3. Filtrer par thème : la glose reste visible avec `CRAFT`, et disparaît avec un autre thème seul.
4. Un titre de 101 caractères : le formulaire affiche « Le titre ne doit pas dépasser 100 caractères ». Après rechargement, aucune nouvelle carte.
5. Un titre de 100 emojis : il est accepté et relu à l'identique. Seul ce test vérifie que l'entité compte les caractères comme la colonne `varchar(100)` de PostgreSQL.

Un cas d'API, court, par le `request` de Playwright : un `POST /api/gloses` avec une autre `Origin` reçoit une 403, et rien n'est enregistré.

## Contraintes trouvées dans le code

- **Infrastructure commune avec les flux** : la même config Playwright, le même serveur sur le port 3100 et la même base `code_gloss_e2e` servent aux deux plans. Ce plan n'a besoin ni du faux serveur de flux ni de la garde anti-SSRF de `e2e-feeds.md`.
- **La liste des gloses appelle le port 3000 en dur** : `getAllGlosesTerms` (`src/actions/gloses-actions.ts`) appelle `http://localhost:3000/api/gloses`. Sur le serveur de test (port 3100), la CSP `connect-src 'self'` de `next.config.ts` bloque cet appel : la liste afficherait « Une erreur est survenue. » Sans la CSP, ce serait pire, la page lirait la base de dev. L'ajout, lui, passe déjà par une URL relative. **Levé** sur `feat/fly-deploy` : `getAllGlosesTerms` et les actions des personnes appellent maintenant `/api/...` en relatif.
- **Limite de débit du `POST`** : 10 ajouts par minute et par IP (`${ip}:glose-write`), compteur en mémoire dans le processus `next start`. Tous les tests viennent de la même IP : la suite complète doit rester sous 10 `POST` comptés par minute. La 403 de l'autre origine part avant le comptage. Le compteur repart à zéro à chaque lancement, puisque Playwright démarre un nouveau serveur.
- **La liste n'est pas rechargée après un ajout** : il faut recharger la page pour voir la nouvelle carte (étape 2 du parcours).
- **Le bouton « Ajouter » reste désactivé** tant qu'un champ est vide ou qu'aucun thème n'est choisi : les tests du composant le couvrent déjà. Le test e2e ne cherche pas à envoyer un champ vide par l'interface.
- **Base vide** : sans glose, la page n'affiche ni carte ni message. Le test vérifie donc l'absence de `h2` plutôt qu'un texte.

## Décisions

- **Serveur, base, navigateur, sélecteurs** : ceux de `e2e-feeds.md`. Sélecteurs par rôle, comme dans le skill `/verify` : `textbox` title, description et tags, `combobox` theme, bouton « Ajouter », boutons de thème avec `aria-pressed`.
- **Nettoyage** : un `beforeEach` vide `gloses` de `code_gloss_e2e` avec `pg` (`TRUNCATE gloses RESTART IDENTITY`). Comme pour les flux, le code de nettoyage vérifie le nom de la base et refuse de tourner sur une autre.
- **`test.describe.configure({ mode: 'serial' })`** : la base et le compteur de débit sont partagés.
- **La 429 n'est pas testée en e2e** : il faudrait 10 ajouts, et ils consommeraient le budget des autres tests. Les tests de la route la couvrent.
- **Hors périmètre** :
    - la lecture des gloses au-delà de ce que le parcours affiche ;
    - la boîte à questions (`/api/ask` demande une clé API) ;
    - la page des personnes ;
    - la CI (étape 7 de `e2e-feeds.md`, à décider une fois pour les deux plans).

### Décisions à valider

1. **URL de `getAllGlosesTerms`**. Option A (recommandée) : la passer en relatif (`/api/gloses`), avec la mise à jour de `__tests__/src/actions/gloses-actions.test.ts`. C'est une ligne, et la page d'accueil marche alors sur n'importe quel port. Ce n'est pas une migration de la lecture, qui reste dans `src/actions/`. Option B : ne pas toucher au code, et vérifier l'ajout dans la base avec `pg` au lieu de la carte affichée. Le test ne couvre alors plus ce que l'utilisateur voit.
2. **Ordre des deux plans e2e**. Ce plan n'a besoin ni du faux serveur de flux ni de la garde anti-SSRF : il peut poser l'infrastructure commune en premier, et `e2e-feeds.md` la réutiliserait. Recommandation : commencer par celui-ci, plus simple.

## Étapes

- [x] 1. **Décider** l'URL de `getAllGlosesTerms` (A ou B) et l'ordre des deux plans. Option A, appliquée sur `feat/fly-deploy` ; `e2e-feeds.md` a posé l'infrastructure en premier.
- [x] 2. **Infrastructure commune**, si `e2e-feeds.md` ne l'a pas encore posée (fait par `e2e-feeds.md`) :
    - supprimer `example.spec.ts` et `demo-todo-app.spec.ts` ;
    - `playwright.config.ts` : `baseURL: 'http://localhost:3100'`, le seul projet `chromium`, le reporter `list` ;
    - `integration-tests/support/prepare-database.ts` crée `code_gloss_e2e` si besoin et applique `migrations.sql` (testé en le lançant deux fois de suite) ;
    - un `webServer` : `prepare-database` puis `next build && next start -p 3100`, avec `env: { POSTGRESQL_DATABASE: 'code_gloss_e2e' }`, `reuseExistingServer: false` et un `timeout` d'environ 180 s.
- [x] 3. **Nettoyage de la base** (fait par `e2e-feeds.md` : `clearGloses` dans `prepare-database.ts`, qui se connecte toujours à `code_gloss_e2e` au lieu de refuser une autre base) : `integration-tests/support/database.ts` exporte une fonction qui vide une table de `code_gloss_e2e`, et qui refuse toute autre base. `e2e-feeds.md` s'en servira pour `feed_subscriptions`.
- [x] 4. **URL de `getAllGlosesTerms`, si option A** (fait sur `feat/fly-deploy`) : test d'abord, qui attend `/api/gloses` et le voit échouer, puis le changement d'URL.
- [x] 5. **Le test** `integration-tests/add-glose.spec.ts` (le parcours d'ajout, le rechargement et le filtre étaient déjà dans `read-gloses.spec.ts` ; ce spec ajoute les quatre autres cas) :
    - `beforeEach` qui vide `gloses` ;
    - le parcours principal : ajout, message, rechargement, carte, filtre par thème ;
    - le titre trop long, puis le titre en emojis ;
    - le `POST` d'une autre origine, par `request.post('/api/gloses', { headers: { Origin: 'http://evil.example' }, data })`, puis aucune carte après rechargement.
    - Vérifier que chaque cas échoue pour la bonne raison avant de le croire. Par exemple, passer la limite du titre à 99 dans l'entité et voir le cas des 100 emojis casser, ou retirer le `trim` et voir le message de succès casser.
    - Fait : sans le `trim` du domaine, le message et la carte gardent les espaces (comparés par `textContent`, car `toHaveText` normalise les espaces) ; une limite à 99 refuse les 100 emojis ; une limite à 101 laisse passer le titre de 101 caractères ; compter `text.length` refuse les emojis ; sans le contrôle d'origine, la route répond 201.
- [x] 6. **Script et documentation** (fait par `e2e-feeds.md`) : si `e2e-feeds.md` ne l'a pas encore fait, documenter `npm run test:integration` dans le README et `CLAUDE.md`, avec ses prérequis (conteneur Postgres démarré, direnv). Le test tourne à côté du serveur de dev, sur sa propre base.

## Risques

- **Budget du rate limit** : chaque nouveau cas qui envoie un `POST` valide ou invalide en consomme un. Au-delà de 10 dans la même minute, les derniers tests reçoivent des 429. Il faudrait alors un compteur réglable par variable d'environnement, ce qui ouvre une porte de sortie dans le code de production.
- **Base de dev** : `code_gloss_e2e` est dans le même conteneur que la base de dev. Le nettoyage vérifie le nom de la base, comme pour les flux.
- **Durée** : le `next build` du `webServer` est partagé avec les tests des flux, donc il ne coûte qu'une fois par lancement.
