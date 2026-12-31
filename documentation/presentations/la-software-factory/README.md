# La software factory de code-gloss

Présentation d’environ 25 minutes pour des collègues développeurs, préparée le 30/12/2026 : ce qu’on a construit avec la feature software factory (PR #247, [plan](../../../plans/done/028_software-factory.md)) et ce que la revue de sécurité de la PR #250 a corrigé.

Les cinq étapes du plan, dans l’ordre où elles ont été construites, chacune avec ce qu’elle bloque et ce qu’on a appris :

1. Contrôles : quatre jobs de CI obligatoires, un seuil de couverture, les actions épinglées par SHA, le hook de pre-commit aligné sur la CI
2. Merge : le ruleset de `main`, un réglage qui n’est dans aucun commit, décrit dans [`configuration-github.md`](../../configuration-github.md)
3. Entrée : les formulaires d’issue et leur definition of ready, le ménage dans les skills venus de CineMatch
4. Production : `@claude` écrit le plan, puis le code une fois le label `plan-validé` posé, et les règles deny qui visaient `~/.claude/src/`
5. Boucle de retour : le mutation testing, le tri Dependabot et la revue de la semaine, et deux fuites de confiance corrigées

Puis cinq leçons, les trous connus et une question pour la discussion.

Pour présenter, garde la présentation en ligne : https://claude.ai/artifact/Q9Q9TJbL3xTmpc4jUYUD6D. Les notes de l’orateur y donnent le déroulé. `presentation.html` rassemble les diapositives pour les lire dans un navigateur.

Le dossier ne se met pas à jour tout seul : si tu modifies la présentation en ligne, il faudra le recopier.

Les présentations précédentes : la méthode de travail dans [`../mener-un-projet-avec-l-ia/`](../mener-un-projet-avec-l-ia/), les risques dans [`../ce-que-l-agent-peut-casser/`](../ce-que-l-agent-peut-casser/).
