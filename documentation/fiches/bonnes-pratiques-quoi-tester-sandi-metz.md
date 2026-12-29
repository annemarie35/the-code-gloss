# Fiche — Bonnes pratiques de test : quoi tester, d'après Sandi Metz

Recommandations tirées des règles de test de Sandi Metz (talk et livre _Practical Object-Oriented Design in Ruby_), résumées dans le gist « Rules for good testing ». La note de lecture détaillée est dans le second brain : [Sandi Metz advice for writing tests](../second-brain/30-sources/sandi-metz-rules-for-testing.md).

Cette fiche complète [Défendre les tests isolés](bonnes-pratiques-tests-isoles.md). La série OCTO explique pourquoi écrire des tests isolés ; Sandi Metz dit quoi y tester.

## En une phrase

Tester l'interface, pas l'implémentation : on vérifie ce qu'un objet renvoie et ses effets publics, pour que son intérieur puisse changer sans casser les tests.

## La grille : deux sortes de messages, trois directions

Un objet ne communique que par messages :

- une **query** renvoie une valeur et ne change rien ;
- une **command** ne renvoie rien d'utile et change un état.

| Message                         | Query                                  | Command                                         |
| ------------------------------- | -------------------------------------- | ----------------------------------------------- |
| **Entrant** (reçu par l'objet)  | vérifier **ce qu'elle renvoie**        | vérifier ses **effets de bord publics directs** |
| **Envoyé à soi-même** (privé)   | ne pas tester                          | ne pas tester                                   |
| **Sortant** (envoyé à un autre) | ne pas tester : **stubber** la réponse | vérifier qu'il est envoyé : **mocker**          |

« Command messages should be mocked, while query messages should be stubbed. »

## Recommandations

### 1. Tester les messages entrants par leur résultat

- **Pourquoi** : c'est la seule partie de l'objet qui engage ses appelants. Un test qui la vérifie survit à toutes les réécritures internes.
- **Comment** : pour une query entrante, vérifier la valeur renvoyée. Pour une command entrante, vérifier l'effet de bord public et direct (l'état observable qui a changé), pas la façon dont il a été produit.

### 2. Ne pas tester les méthodes privées

- **Pourquoi** : elles relèvent de l'implémentation. Les tester fige l'intérieur de l'objet et casse les tests au premier refactoring, alors que les tests des messages entrants les couvrent déjà.
- **Comment** : si une méthode privée semble mériter son propre test, c'est souvent qu'elle porte une responsabilité à extraire dans un objet dont elle deviendra un message entrant.

### 3. Stubber les queries sortantes, sans vérifier l'appel

- **Pourquoi** : une query sortante n'a aucun effet de bord public. Elle se teste déjà comme query entrante chez l'objet qui la reçoit. Vérifier l'appel rend le test fragile : un cache placé devant l'API suffit à le casser alors que le comportement est le même.
- **Comment** : stubber une valeur propre au scénario, puis vérifier la valeur que l'objet testé renvoie. Si un mauvais argument est passé à la query, le stub ne renvoie pas la bonne valeur et le test échoue sur le résultat.

### 4. Vérifier que les commands sortantes sont envoyées

- **Pourquoi** : l'effet d'une command sortante se produit chez un autre objet ; l'objet testé n'est responsable que de l'envoyer, avec les bons arguments.
- **Comment** : utiliser un mock et vérifier l'envoi du message, sans tester l'effet chez le destinataire (c'est le rôle de ses propres tests).

### 5. Supprimer les messages que personne n'utilise

- **Pourquoi** : un message entrant sans appelant est du code mort, que son test maintient artificiellement en vie.
- **Comment** : supprimer le code, et son test avec.

### 6. Vérifier les rôles avec des contract tests

- **Pourquoi** : quand plusieurs objets jouent le même rôle (une interface), ou quand on dépend d'une API tierce, rien ne garantit qu'ils fournissent tous l'API attendue. Une montée de version peut casser un contrat, même si semver promet qu'une rupture n'arrive qu'en version majeure.
- **Comment** : écrire une suite de tests du rôle et l'exécuter contre chaque objet qui le joue (en Ruby, un module de test partagé).

## Point de débat

Les commentaires du gist discutent la règle « ne pas tester les queries sortantes » : un mauvais argument envoyé à une API externe pourrait laisser les tests au vert. La réponse donnée est celle de la recommandation 3 : un stub propre au scénario fait échouer le test sur la valeur renvoyée. Le fil se termine sans être tranché.

## Anti-patterns à repérer

| Anti-pattern                                                                  | Ce qu'il cache                                           |
| ----------------------------------------------------------------------------- | -------------------------------------------------------- |
| Test qui vérifie l'appel d'une query (`toHaveBeenCalledWith` sur une lecture) | couplage à l'implémentation, cassé par un cache          |
| Test d'une méthode privée                                                     | une responsabilité à extraire, ou un test redondant      |
| Test qui vérifie l'effet d'une command chez un autre objet                    | le test teste deux objets à la fois                      |
| Interface testée seulement par ses types                                      | un contrat vérifié sur la forme, pas sur le comportement |

## Checklist pour relire un test

- [ ] Le test passe-t-il uniquement par l'interface publique ?
- [ ] Les queries entrantes sont-elles vérifiées par leur valeur renvoyée ?
- [ ] Les commands entrantes sont-elles vérifiées par leur effet public ?
- [ ] Les queries sortantes sont-elles stubbées, sans vérification d'appel ?
- [ ] Seules les commands sortantes sont-elles mockées ?
- [ ] Chaque rôle joué par plusieurs implémentations a-t-il une suite de contrat ?

## Dans code-gloss

- **Les fakes en mémoire au lieu des mocks.** Les tests des use cases des feeds (`__tests__/src/core/usecases/feeds/`) passent par `inMemoryFeedSubscriptionRepository` plutôt que par des mocks. La lecture (`findByUrl`) est servie par le fake, comme un stub ; la command (`save`) est vérifiée par l'état du fake (`feedSubscriptionRepository.subscriptions`), pas par une vérification d'appel. C'est une variante de la règle 4 : on observe que la command a été reçue sans coupler le test à la forme de l'appel.
- **Le contract test de `FeedSubscriptionRepository` reste à écrire.** Le test du port ne vérifiait que les types (`expectTypeOf`), ce que `tsc` fait déjà : il a été supprimé (issue #171). Une suite de comportements partagée (save puis findByUrl, doublon, delete), exécutée contre le fake en mémoire et contre l'adapter Postgres, garantirait que le fake se comporte comme le vrai.
- **La grille dans du code fonctionnel.** Le code TypeScript du projet a plus de fonctions que d'objets ; la grille s'applique aux ports : un port en lecture est une query, un port qui écrit est une command.

## Pour aller plus loin

- Sandi Metz, _Practical Object-Oriented Design in Ruby_ (2012), chapitre sur les tests
- [Défendre les tests isolés](bonnes-pratiques-tests-isoles.md), la fiche tirée de la série OCTO
