# Plan — Authentifier les écritures par passkey

Suivi dans #193.

## Contexte

L'application n'a plus d'hébergement depuis le retrait de Fly.io (PR #246). Avant de la remettre en ligne, il faut savoir qu'aucune écriture n'est protégée : n'importe qui peut ajouter une glose, ajouter ou supprimer une personne, s'abonner à un flux ou le supprimer. La seule garde est `isSameOrigin`, qu'un client hors navigateur passe en envoyant `Origin` et `Host` identiques. `/api/ask` est ouvert à tous et chaque question dépense des tokens Anthropic.

## Décisions

- **Une seule personne écrit** : la propriétaire du site. Pas de rôles, pas de comptes : une session est soit celle de la propriétaire, soit absente.
- **Restent publics** : les GET (`/api/gloses`, `/api/people`, `/api/feeds`, `/api/feeds/[id]/items`, `/api/rss`) et les pages.
- **Demandent la connexion** : POST et DELETE de `/api/gloses`, `/api/people`, `/api/feeds`, et POST `/api/ask`.
- **Connexion par passkey (WebAuthn)** : rien à retenir ni à voler côté serveur (seule la clé publique est stockée), résiste au phishing (la passkey est liée au domaine), sans service tiers.
- **Bibliothèque** : `@simplewebauthn/server` et `@simplewebauthn/browser`, la référence en TypeScript. Écrire soi-même la vérification WebAuthn (CBOR, attestation, signature) serait la source d'erreurs la plus probable.
- **Session** : un cookie chiffré et signé (`iron-session`), `HttpOnly`, `Secure`, `SameSite=Strict`, durée 7 jours, sans table en base. Le secret `SESSION_SECRET` (32 caractères au moins) est un secret de l'hébergeur, jamais commité. Le défi WebAuthn de la cérémonie en cours vit dans le même cookie, 5 minutes, effacé dès qu'il est vérifié.
- **CSRF** : `SameSite=Strict` plus le contrôle d'origine existant, gardé sur toutes les écritures.
- **Côté serveur seulement** : masquer les formulaires quand on n'est pas connectée est du confort. La seule protection est la vérification dans chaque route.

### Premier enregistrement : la question du bootstrap

Une passkey s'enregistre depuis le navigateur. Sans précaution, la première personne qui appelle la route d'enregistrement après la mise en ligne devient propriétaire.

- L'enregistrement demande un **jeton d'installation** `PASSKEY_SETUP_TOKEN` (secret de l'hébergeur, aléatoire, 32 octets au moins), comparé en temps constant.
- Une fois connectée, la propriétaire peut ajouter d'autres passkeys sans jeton (téléphone, ordinateur, clé de sécurité). Enregistrer au moins deux passkeys évite de perdre l'accès.
- Après la première passkey, retirer `PASSKEY_SETUP_TOKEN` des secrets de l'hébergeur : l'enregistrement sans session devient alors impossible.
- **Perte de toutes les passkeys** : supprimer les lignes de `passkey_credentials` (avec `psql` sur la base de production), poser un nouveau `PASSKEY_SETUP_TOKEN`, réenregistrer.

## Contraintes trouvées dans le code et la plateforme

- **Le domaine est lié à la passkey** (RP ID) : le domaine de production, `localhost` en local. Changer de domaine oblige à réenregistrer les passkeys : choisir le domaine définitif avant le premier enregistrement. Le RP ID et l'origine attendue viennent de l'environnement (`WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGIN`), jamais de l'en-tête `Host` de la requête.
- **Les sessions sont sans état** : on ne peut pas en révoquer une seule. Pour toutes les couper, changer `SESSION_SECRET`. Suffisant pour une seule utilisatrice.
- **Le compteur de signature** des passkeys synchronisées (iCloud, Google) reste souvent à 0 : le stocker et le vérifier quand il augmente, sans refuser un 0.
- **Une seule instance** (rate limiter en mémoire) : les routes d'authentification ont leur propre compteur, sur le modèle de `${ip}:ask`.
- **Architecture** : nouvelle tranche `auth` en hexagonal, sur le modèle des flux. `throw` interdit dans `src/core/domain/auth` et `src/core/usecases/auth` (règle ESLint à étendre, avec un cas dans `__tests__/eslint.config.test.ts`). Une table `auth-error-status.ts`.
- **Le serveur MCP local** (stdio) appelle les use cases directement : il n'est pas concerné. Le MCP distant a son propre plan OAuth ([mcp-server-remote](mcp-server-remote.md)).
- **Versions** : vérifier les versions et l'API actuelles de `@simplewebauthn/*` et `iron-session` à l'installation, et leur compatibilité avec Next 16 (Pages Router).

## Avant de commencer

- [ ] **Choisir l'hébergeur et le domaine de production** : ils fixent le RP ID, l'origine attendue et l'endroit des secrets (étapes 10 et 12). L'hébergeur doit garder une seule instance tant que le rate limiter compte en mémoire, et poser un en-tête d'adresse client de confiance pour `CLIENT_IP_HEADER` (voir « Production settings » dans `CLAUDE.md`).

Ce plan a été écrit avant la règle « Modern Web Guidance » de `CLAUDE.md` : la lecture des guides se fait donc avant l'étape 1, pas seulement avant le code du navigateur, puisqu'elle peut remettre en cause une décision.

- [ ] **Lire les guides passkeys** de Modern Web Guidance (plan : [modern-web-guidance](done/modern-web-guidance.md)) : `passkeys`, `passkey-registration`, `passkey-authentication`, `passkey-management`, `passkey-reauthentication`, plus une recherche par besoin de l'étape 9 (page de connexion, formulaires masqués hors session)
    - marquer dans ce plan chaque point qui en vient avec `(Modern Web Guidance : <id du guide>)`, et nommer le guide dont un point s'écarte ; un point marqué ne s'applique qu'une fois accepté
    - à confronter en particulier : le choix de `@simplewebauthn/browser` face aux API natives qu'un guide proposerait, et ce qu'elles demandent au-delà de Safari 16 et Chrome 110 ; la connexion par remplissage automatique (`mediation: 'conditional'`) ; la gestion des passkeys enregistrées, que ce plan ne prévoit pas
    - les règles du projet passent avant : `CLAUDE.md`, `ARCHITECTURE.md`, la CSP de `next.config.ts`, les navigateurs pris en charge

## Étapes (TDD : test rouge → code → vert)

- [x] 0. **Garde provisoire** : `READ_ONLY=true` (à l'origine dans la configuration de production seulement) fait répondre 403 `{ code: 'read-only' }` aux POST et DELETE de `gloses`, `people`, `feeds` et au POST de `ask`, avant tout autre traitement (`src/infrastructure/http/read-only.ts`). Les GET restent ouverts, le local et les e2e écrivent comme avant.
    - Vérifié avec `next dev` et `READ_ONLY=true` : les six écritures répondent 403, aucune ligne écrite en base, les GET répondent 200.
    - Posé dans le `[env]` de `fly.toml`, parti avec Fly (PR #246). Depuis, le site est en lecture seule par défaut : seul `READ_ONLY=false` ouvre les écritures, en local et dans les tests. Le futur hébergeur n'a rien à poser tant que ce plan n'est pas fini.
    - À retirer de la configuration de production (avec `read-only.ts` et ses appels) une fois `requireOwner` en place (étape 7) et la première passkey enregistrée (étape 12).
- [ ] 1. **Table** `passkey_credentials` dans `migrations.sql`, rejouable : `id` (identifiant de la credential, texte base64url, unique), `public_key` (bytea), `counter` (bigint), `transports` (text[]), `created_at`.
    - Test (`npm run test:db`) : migrations jouées deux fois.
- [ ] 2. **Domaine** `src/core/domain/auth/` : les erreurs en valeurs (`unauthenticated`, `invalid-setup-token`, `registration-failed`, `authentication-failed`, `unknown-credential`) et leurs fabriques.
- [ ] 3. **Ports** : `PasskeyCredentialRepository` (lister, trouver par id, ajouter, mettre à jour le compteur) et `PasskeyVerifier` (générer les options et vérifier les réponses, ce que fait SimpleWebAuthn).
- [ ] 4. **Use cases** `src/core/usecases/auth/`, avec des fakes dans `__tests__/fakes/` :
    - `startRegistration` : sans session, exige le jeton d'installation ; avec session, l'accepte sans jeton ;
    - `finishRegistration` : vérifie la réponse contre le défi, enregistre la credential ;
    - `startAuthentication` : options avec les credentials connues ;
    - `finishAuthentication` : vérifie la signature, met à jour le compteur, renvoie la session de la propriétaire.
- [ ] 5. **Adaptateurs pilotés** :
    - `pg-passkey-credential-repository.ts` (testcontainers) ;
    - `simplewebauthn-passkey-verifier.ts`, RP ID et origine injectés ;
    - la session `iron-session`, derrière une petite fonction `readSession(req)` / `saveSession(res, …)`.
- [ ] 6. **Contrôleur** `auth-controller.ts` et `auth-error-status.ts` (`unauthenticated` 401, `invalid-setup-token` 403, échecs de vérification 400).
- [ ] 7. **Garde** `requireOwner(req)` dans `src/infrastructure/http/` : lit la session, renvoie un `Result`. Appelée en tête des POST et DELETE de `gloses`, `people`, `feeds`, et de `ask`, après le contrôle d'origine. Réponse 401 `{ error, code: 'unauthenticated' }`.
    - Tests des routes : sans session 401, avec session le comportement actuel ; les GET restent ouverts.
- [ ] 8. **Container et routes** : `src/pages/api/auth/register/options.ts`, `register/verify.ts`, `login/options.ts`, `login/verify.ts`, `logout.ts`, `session.ts` (GET : connectée ou non). Contrôle d'origine sur les POST, rate limit `${ip}:auth`.
- [ ] 9. **Client et pages** :
    - `src/client/api/auth-api.ts` sur `httpRequest`, avec `@simplewebauthn/browser` ;
    - une page `/login` (se connecter, et enregistrer une passkey avec le jeton d'installation) ;
    - un bouton de déconnexion, et les formulaires d'écriture et la question box masqués hors session.
- [ ] 10. **Secrets et documentation** :
    - `.envrc.sample` : `SESSION_SECRET`, `PASSKEY_SETUP_TOKEN`, `WEBAUTHN_RP_ID=localhost`, `WEBAUTHN_ORIGIN=http://localhost:3000` ;
    - l'hébergeur : `SESSION_SECRET` et `PASSKEY_SETUP_TOKEN` en secrets, `WEBAUTHN_RP_ID` et `WEBAUTHN_ORIGIN` en variables ordinaires (ce ne sont pas des secrets) ;
    - `CLAUDE.md` et le README.
- [ ] 11. **Test e2e** : un authentificateur virtuel de Chromium (CDP `WebAuthn.addVirtualAuthenticator`) enregistre une passkey, se connecte, ajoute une glose, se déconnecte, et l'ajout est alors refusé.
- [ ] 12. **Déploiement et vérifications en ligne**, sur l'hébergeur choisi :
    - enregistrer deux passkeys, puis retirer `PASSKEY_SETUP_TOKEN` ;
    - sans session, chaque écriture et `/api/ask` répondent 401, avec un `Origin` forgé compris ;
    - l'enregistrement sans session ni jeton répond 403 ;
    - le cookie de session a bien `HttpOnly`, `Secure`, `SameSite=Strict`.

## Ordre conseillé

1 → 8 côté serveur, puis 9 → 11. L'étape 7 ferme le trou de production : si on veut le fermer plus tôt, elle peut s'appuyer sur une garde provisoire qui refuse toutes les écritures (aucune session possible avant l'étape 8), déployée seule.
