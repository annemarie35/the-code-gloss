# Ce que l’agent peut casser

Atelier de 50 à 60 minutes pour des collègues développeurs, préparé le 23/12/2026 : les risques d’un projet mené avec Claude Code, vus à travers les incidents de code-gloss. Ton critique et provocant, mais chaque risque se termine sur une parade qui existe dans le dépôt.

Quatre familles de risques, chacune avec une histoire vraie, un exercice de 5 minutes et sa parade :

1. Vos données : un test sans mock qui supprime une personne de la base de dev
2. Votre argent : 33,5 M de jetons facturés sur la clé de l’app, une production ouverte en écriture
3. L’injection : `read_feed` qui donne le HTML d’un flux tiers à une session qui a un shell
4. La chaîne d’approvisionnement : un serveur MCP approuvé par son nom, `npx @latest`, la télémétrie de dépendances

Puis le piège commun (« No issues found » ne prouve rien), six phrases à retenir et six murs à poser lundi.

Pour présenter, garde la présentation en ligne : https://claude.ai/artifact/DTFUnZ6cDcfBRT8eY83eJW. Les réponses des exercices s’y affichent au clic, et les notes de l’orateur donnent le déroulé. `presentation.html` rassemble les diapositives pour les lire dans un navigateur, réponses affichées.

Le dossier ne se met pas à jour tout seul : si tu modifies la présentation en ligne, il faudra le recopier.

La première présentation, centrée sur la méthode de travail, est dans [`../mener-un-projet-avec-l-ia/`](../mener-un-projet-avec-l-ia/).
