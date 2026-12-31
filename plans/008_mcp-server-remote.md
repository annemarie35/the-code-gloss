# Plan — Accès à distance au serveur MCP

## Contexte

Suite du [plan du serveur MCP local](done/mcp-server-local.md), dont c'était la phase 2. La v1 tourne en local, en stdio et en lecture seule. Cette étape rend le serveur joignable à distance en Streamable HTTP, sur le même cœur (`createMcpServer`).

Ce plan attend que la v1 serve au quotidien.

## Étapes (TDD : test rouge → code → vert)food

- [ ] 1. **Route Streamable HTTP** `src/pages/api/mcp.ts`, construite sur le même `createMcpServer`, sans état (`sessionIdGenerator: undefined`).
- [ ] 2. **Authentification OAuth** : métadonnées de ressource protégée et validation du jeton sur chaque requête. Sans jeton valide, réponse 401 avec `WWW-Authenticate`.
- [ ] 3. **Rate limiting** : il dépend des points 2 (compteurs séparés) et 16 (`X-Forwarded-For`) de [feed-subscriptions-correctifs](feed-subscriptions-correctifs.md).
- [ ] 4. **Outils d'écriture** (ajouter une glose, s'abonner à un flux) : seulement après le retour d'une limite de débit sur les écritures, aujourd'hui retirée sur toutes les routes.

## Ordre conseillé

1 → 2 → 3 : la route n'est pas exposée sans authentification ni limite de débit. Le point 4 vient ensuite.
