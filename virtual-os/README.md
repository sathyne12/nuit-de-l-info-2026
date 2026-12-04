# PDA OS

PDA OS (Personal Digital Assistant) est un système d'exploitation virtuel en React. C'est la tablette du jeu FPS Desert Oasis, fait avec Babylon.js, dont le code se trouve dans `game/`. L'OS tourne aussi seul dans le navigateur (mode DEMO). Dans le jeu, il passe en mode GAME et échange avec lui par le `GameBridge`.

```bash
cd virtual-os
npm install
npm run dev            # OS seul : http://localhost:5173  (?mode=game pour simuler le jeu)
npm run game:dev       # jeu 3D avec la tablette
```

## Fonctionnalités

- Le bureau a un fond d'écran, des icônes qu'on sélectionne et déplace sur une grille, un menu contextuel et des widgets. Sa disposition est sauvegardée. Les raccourcis du bureau, les applications épinglées et les applications installées sont gérés séparément.
- La barre des tâches contient le bouton cœur (menu Démarrer), les applications épinglées et ouvertes, avec les fenêtres d'une même application regroupées. À droite se trouvent l'état, la cloche, l'horloge et, en mode jeu, « Ranger la tablette ».
- Le menu Démarrer est généré depuis le registre des applications, avec recherche, catégories, applications épinglées et raccourcis vers les paramètres. Les applications cachées n'y figurent pas.
- Les fenêtres se déplacent, se redimensionnent, se réduisent, s'agrandissent et passent en plein écran. Elles s'aimantent aux moitiés et aux quarts de l'écran, peuvent rester au premier plan, être modales ou sans bordure, et ont des tailles minimale et maximale. Une application peut ouvrir plusieurs instances ou une seule. Une fenêtre réduite garde son état.
- La mise en page s'adapte à la taille réelle du conteneur, du smartphone à la 4K et jusqu'aux surfaces 3D, avec une densité adaptative, des container queries et le tactile.
- Une application se déclare avec un manifeste `defineApp`. Elle est découverte automatiquement, chargée à la demande et protégée par une ErrorBoundary. Elle déclare ses permissions. Les applications web tournent dans une iframe isolée.
- Les widgets se déclarent avec `defineWidget`. On peut les ajouter, supprimer, déplacer, redimensionner et configurer.
- `notify()` envoie une notification depuis n'importe où. Les notifications ont un type et peuvent rester affichées, porter des actions ou être groupées. Elles sont gardées dans un historique avec un compteur de non lues, un mode Ne pas déranger et des sons, et sont relayées vers le HUD du jeu.
- Un bus d'événements typé et extensible relie les services.
- Le stockage passe par un pilote interchangeable, avec des documents versionnés, des migrations et un espace isolé par application et par widget.
- Le thème peut être clair, sombre ou suivre le système, avec une couleur d'accent et un fond d'écran au choix. Les animations peuvent être interrompues et respectent le réglage de mouvement réduit.
- Les applications livrées sont :
  - pour le jeu : Besoins vitaux, Checklist quotidienne, Inventaire, Données environnementales, GPS, Météo, Portefeuille, Decathlon ;
  - pour se détendre : Roulette et Pingu envahit la page ! ;
  - pour l'OS : Bienvenue, Paramètres et À propos (cachée) ;
  - pour les développeurs : Example (démo du SDK), Outils dev et un exemple d'application web, en mode DEMO seulement.
- Deux générateurs créent le squelette d'une application ou d'un widget : `npm run create:app -- <id>` et `npm run create:widget -- <id>`.

## Documentation

| Document | Sujet |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | noyau, services, rendu adaptatif, isolation, persistance |
| [docs/CREATE_APPLICATION.md](docs/CREATE_APPLICATION.md) | générateur, manifeste, permissions, applications web |
| [docs/CREATE_WIDGET.md](docs/CREATE_WIDGET.md) | générateur, manifeste, composant, configuration |
| [docs/SDK.md](docs/SDK.md) | hooks, API `OS`, composants d'interface |
| [docs/NOTIFICATIONS.md](docs/NOTIFICATIONS.md) | envoi, comportements, sons, relais HUD |
| [docs/EVENTS.md](docs/EVENTS.md) | bus d'événements, événements système, augmentation |
| [docs/GAME_BRIDGE.md](docs/GAME_BRIDGE.md) | contrat avec le jeu, états de la tablette, intégration Babylon.js |
| [docs/WALLET.md](docs/WALLET.md) | portefeuille du joueur : API des applications et messages du jeu |
| [docs/INVENTORY.md](docs/INVENTORY.md) | inventaire du joueur : catalogue d'objets, actions, effets sur les besoins vitaux, messages du jeu |
| [docs/RECOMMENDATIONS.md](docs/RECOMMENDATIONS.md) | script de recommandations : objets et équipement Decathlon proposés selon les besoins et le profil |
| [docs/THEMING.md](docs/THEMING.md) | tokens, variantes, identité, animations |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | commandes, conventions, raccourcis, tests |
| [../DEPLOIEMENT.md](../DEPLOIEMENT.md) | mise en production du jeu 3D (avec la tablette) sur Linux : image Docker, mises à jour, dépannage |

## Décisions techniques

| Décision | Raison |
| --- | --- |
| Paquet Vite séparé (`virtual-os/`) du projet Next.js parent | Le projet racine est le gabarit Babylon.js Editor. Séparer évite de mélanger deux chaînes de build. Le jeu est construit dans ce paquet (`npm run game:build`) ; un autre projet peut consommer l'OS par `npm run build:lib`. |
| Un noyau par `<VirtualOS>`, services en classes avec stores `zustand/vanilla` | Le cœur est testable sans React, pilotable de l'extérieur (`kernel` prop, `onReady`), et plusieurs OS peuvent coexister. `start()` et `stop()` sont réversibles pour StrictMode. |
| API `OS` limitée à chaque fenêtre et widget | Les permissions sont vérifiées pour chaque appelant et les abonnements sont nettoyés à la fermeture, donc une application ne peut pas laisser de listener orphelin. |
| Gestionnaire de fenêtres maison plutôt que react-rnd | Il fallait gérer snap, modales, mode compact, conversion de coordonnées pour un hôte transformé ou HtmlMesh, et animations à 60 fps sans rendu React par image (`MotionValue`). react-rnd ne couvre pas la conversion d'échelle et aurait été contourné partout. |
| Mise en page d'après le conteneur (`ResizeObserver`) et non la fenêtre du navigateur | C'est indispensable dans une texture 3D ou un overlay dont la taille ne correspond pas au viewport. |
| Pas de preflight Tailwind global, reset limité à `:where(.vos-root)` | L'OS ne doit pas modifier le style de la page du jeu. |
| Densité en px (`--os-ui-scale`) au lieu de `rem` | La taille de police racine de l'hôte n'influence pas l'OS. |
| `import.meta.glob` pour applications, widgets et sections de paramètres | Ajouter une application revient à créer un dossier, sans liste centrale à maintenir. |
| Manifestes chargés d'emblée, composants à la demande | Le menu Démarrer et le bureau connaissent toutes les applications sans charger leur code. |
| Le jeu est maître de l'état de la tablette | L'OS demande (`tablet:request`), le jeu anime et confirme. Il n'y a ainsi qu'une source de vérité. |
| Cycle de vie indépendant de la tablette | Ranger la tablette ne doit pas faire perdre la saisie en cours ni l'état des applications. |
| Arguments d'applications non validés (`AppProps<never>`) | Chaque application peut typer ses `args` ; elles restent responsables de les traiter comme optionnels. |
| Positions mémorisées remises dans le champ à l'ouverture | Une fenêtre déplacée en partie hors écran, ou mémorisée sur un autre écran, se rouvre entièrement visible. Le glisser partiellement hors champ reste permis. |
| Sons synthétisés (Web Audio) | Aucun fichier à livrer ; un champ `url` permet de les remplacer. |

## Vérifications effectuées

- `npm run typecheck` passe (TypeScript strict).
- `npm test` passe : 16 fichiers, 104 tests.
- Dans le banc de test de l'OS, à la main :
  - démarrage et fenêtre Bienvenue au premier lancement ;
  - menu Démarrer et recherche, application web (example.com) ;
  - déplacement des fenêtres et aimantation aux bords, réouverture d'une fenêtre mémorisée hors champ ;
  - menu contextuel du bureau, Paramètres (thème clair, accent et fond d'écran appliqués tout de suite) ;
  - déplacement et redimensionnement d'un widget, toujours en place après rechargement ;
  - toast avec action, centre de notifications, badge des non lues ;
  - mode GAME : tablette rangée, notification du jeu relayée au HUD et gardée dans l'historique, « Sortir » et « Ranger la tablette » ;
  - téléphone 390×844 (fenêtres plein écran, container queries) et 4K (densité 1,5) ;
  - générateurs : une application, une application web et un widget générés, compilés et affichés, puis supprimés.
- Dans le jeu : entrée dans le labyrinthe par la grotte, parcours complet à pied jusqu'à l'orbe, ouverture des 8 portes et de leurs effets, sortie, GPS sans signal sous terre puis carte de retour à la surface.

## Limitations connues

- L'isolation CSS est partielle, faute de Shadow DOM. Le reset ne touche que l'OS, mais le CSS de l'hôte peut encore l'atteindre par héritage ou par des sélecteurs très spécifiques. Le Shadow DOM compliquerait les portails, Motion et l'injection des styles Tailwind ; il faudra y revenir si des conflits apparaissent.
- `import.meta.glob` n'existe que dans Vite. Le projet Next.js doit donc consommer le build de bibliothèque (`npm run build:lib`) ou passer `apps` et `widgets` à `<VirtualOS>`.
- Les fenêtres ouvertes ne sont pas restaurées d'une session à l'autre. Seules leur position et leur taille sont mémorisées.
- Les actions des notifications disparaissent au rechargement, car on ne peut pas sauvegarder une fonction. L'historique garde 100 notifications au plus.
- Une application web qui pointe vers un site interdisant l'intégration (`X-Frame-Options`, CSP) reste vide, et aucun contournement n'est tenté. Le navigateur distant WebRTC (`web.source: "remote"`) n'est qu'un point d'extension.
- Le jeu n'utilise pas HtmlMesh, décrit dans [docs/GAME_BRIDGE.md](docs/GAME_BRIDGE.md). Le DOM de l'OS est projeté sur l'écran de la tablette 3D par une transformation CSS, puis passe en plein écran une fois la tablette ouverte.
- Le premier son de notification peut rester muet si le navigateur bloque l'audio avant toute interaction.
- Il n'y a pas de tests de bout en bout automatisés (Playwright). Les interactions à la souris ont été vérifiées à la main ; les tests unitaires couvrent le cœur et un rendu complet.
- L'accessibilité se limite à la navigation au clavier et aux rôles ARIA de base (menus, onglets, boutons, `aria-live` des toasts). Il n'y a eu ni audit complet ni test au lecteur d'écran.
- Dans le projet Next.js racine, `"virtual-os"` est exclu de son `tsconfig.json`, car son alias `@/*` pointe vers un autre `src/`.
