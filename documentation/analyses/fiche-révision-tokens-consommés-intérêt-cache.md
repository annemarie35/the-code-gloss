# Fiche de révision : tokens consommés et intérêt du cache

Dec 18, 2026 · @Anne-Marie

## Contexte

Une fiche de révision coûte environ 0,03 $, et le cache de prompt n’y change rien aujourd’hui : le prompt système est trop court pour être mis en cache.

Le bouton Fiche de révision d’une carte appelle `POST /api/gloses/[id]/revision-sheet`. Le serveur fait un seul appel à l’API Claude (`claude-opus-5-5`, effort `low`, `max_tokens` 4000), sans outil. Depuis l’étape 16 du plan `plans/done/021_fiche-revision.md`, chaque réponse de l’API écrit une ligne de consommation dans les logs du serveur, sans le prompt ni la fiche.

## Lire la ligne de log

La ligne mesurée le 18 décembre 2026, pour la glose 1 en français, sur `next dev` avec la vraie clé :

```
[code-gloss claude-revision-sheet-writer] glose 1 (fr), claude-opus-5-5, end_turn : 598 tokens en entrée, 0 lus du cache, 0 écrits dans le cache, 1271 en sortie
```

| Partie de la ligne   | Champ de l’API                      | Valeur mesurée  | Ce qu’il dit                                                                                                             |
| -------------------- | ----------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| glose 1 (fr)         | id de la glose, langue demandée     | 1, fr           | Quelle fiche a coûté quoi                                                                                                |
| claude-opus-5-5      | `message.model`                     | claude-opus-5-5 | Le modèle qui a vraiment répondu : avec `fallbacks`, un refus peut passer la main à un autre modèle                      |
| end\_turn            | `message.stop_reason`               | end\_turn       | Fiche finie. `max_tokens` = fiche coupée, `refusal` = refus ; les deux finissent en 502, mais leurs tokens sont facturés |
| tokens en entrée     | `usage.input_tokens`                | 598             | Prompt système + demande + glose, facturés plein tarif                                                                   |
| lus du cache         | `usage.cache_read_input_tokens`     | 0               | Tokens d’entrée servis depuis le cache, facturés 20 fois moins cher                                                      |
| écrits dans le cache | `usage.cache_creation_input_tokens` | 0               | Tokens mis en cache par cet appel, facturés un peu plus cher                                                             |
| en sortie            | `usage.output_tokens`               | 1271            | La fiche et la réflexion de Claude, toujours active sur ce modèle : on la paie même si on ne la voit pas                 |

Le serveur a répondu en 12,2 s, dont 12,0 s d’attente de Claude.

## Combien coûte une fiche

La fiche mesurée a coûté 0,028 $, dont 91 % pour la sortie. Tarif de `claude-opus-5-5` : 4 $ par million de tokens en entrée, 20 $ en sortie.

| Poste  | Tokens | Tarif ($ / million) | Coût ($) | Part  |
| ------ | ------ | ------------------- | -------- | ----- |
| Entrée | 598    | 4                   | 0,0024   | 9 %   |
| Sortie | 1271   | 20                  | 0,0254   | 91 %  |
| Total  | 1869   |                     | 0,0278   | 100 % |

Le pire cas est une fiche coupée par `max_tokens` : 4000 tokens en sortie, soit environ 0,08 $ pour un 502 et aucune fiche. Le rate limit de 3 fiches par minute et par IP borne la dépense à environ 0,25 $ par minute et par IP.

C’est donc la longueur de la fiche, réflexion comprise, qui fait le coût. Pour le réduire, les leviers sont la sortie (effort, longueur demandée dans le prompt, `max_tokens`), pas l’entrée.

## Le cache de prompt

Le cache fait payer 20 fois moins cher le début d’un prompt déjà envoyé, à condition que ce début soit identique et assez long.

- **Un préfixe** : l’API lit la requête dans l’ordre outils, puis prompt système, puis messages. Un `cache_control` marque la fin du morceau à mettre en cache. Le moindre caractère changé avant ce marqueur fait rater le cache.
- **Une durée de vie** : 5 minutes par défaut, prolongée à chaque lecture. Une heure en option, plus chère à l’écriture.
- **Un minimum** : 512 tokens pour `claude-opus-5-5`. En dessous, l’API ignore le marqueur sans erreur, et la ligne de log montre 0 écrit et 0 lu.

| Opération                      | Tarif ($ / million de tokens) | Rapport au plein tarif |
| ------------------------------ | ----------------------------- | ---------------------- |
| Entrée sans cache              | 4                             | 1                      |
| Écriture dans le cache (5 min) | 5                             | 1,25                   |
| Lecture depuis le cache        | 0,20                          | 0,05                   |

La première requête paie donc un peu plus, et chaque requête suivante dans les 5 minutes paie le préfixe 20 fois moins cher. Le cache ne touche jamais aux tokens de sortie.

## Pourquoi le cache ne sert à rien pour la fiche

Le prompt système de la fiche fait environ 355 tokens, sous le minimum de 512 : son `cache_control` n’a aucun effet. Mesure faite avec `count_tokens`, un appel gratuit : 363 tokens pour le prompt système suivi d’un message d’un caractère.

Seul le prompt système peut être mis en cache. La suite de l’entrée change à chaque fiche : la demande dépend de la langue, et le bloc `<glose>` de la glose.

Même avec un prompt système assez long, le gain resterait faible :

- **Gain par lecture** : 355 tokens payés 0,20 $ au lieu de 4 $ le million, soit 0,0013 $ économisés, environ 5 % d’une fiche.
- **Peu de lectures** : il faut deux fiches à moins de 5 minutes d’écart. Sur un glossaire personnel, c’est rare.
- **Une écriture souvent perdue** : sans lecture dans les 5 minutes, chaque fiche paie l’écriture 25 % plus cher, soit 0,0004 $ de plus, pour rien.

## Quand le cache vaut le coup, et ce qu’on décide

Le cache rapporte quand un long préfixe identique revient souvent dans les 5 minutes :

- un long document ou un gros prompt système qui précède des questions différentes ;
- une boucle d’outils, où chaque tour renvoie tout l’historique : c’est le cas de la boîte à question (`/api/ask`), dont le préfixe contient aussi la définition de l’outil `search_gloses` ;
- une conversation à plusieurs tours.

Pour vérifier qu’il marche, on regarde `cache_read_input_tokens` : s’il reste à 0 sur des requêtes rapprochées, le préfixe est trop court ou change d’une requête à l’autre.

Pour code-gloss :

- [ ] Choisir pour la fiche : retirer le `cache_control` de `claude-revision-sheet-writer.ts` (recommandé : le code ne promet plus un cache qui ne marche pas), ou le garder en le signalant inactif dans le plan
- [ ] Mesurer le préfixe de `/api/ask` (outils + prompt système) avec `count_tokens`, et vérifier dans les logs que son cache est lu d’un tour à l’autre
