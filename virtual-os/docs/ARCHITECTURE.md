# Architecture

PDA OS (Personal Digital Assistant) est un système d'exploitation simulé, écrit en React, destiné à être affiché comme une tablette dans un jeu Babylon.js. Il fonctionne aussi seul dans un navigateur (mode DEMO).

## Vue d'ensemble

```
<VirtualOS mode bridge>            ← point d'entrée, mesure son conteneur
 └─ Kernel                         ← une instance par <VirtualOS>, aucune dépendance React
     ├─ EventBus                   ← bus d'événements typé
     ├─ StorageService             ← cache mémoire + pilote (localStorage / mémoire), documents versionnés
     ├─ SettingsService            ← paramètres système
     ├─ Registry (apps, widgets)   ← manifestes normalisés
     ├─ PermissionService          ← permissions par application / widget
     ├─ DisplayService             ← viewport, breakpoint, état de la tablette
     ├─ WindowManager              ← fenêtres (indépendant des applications)
     ├─ AppService                 ← relie le registre et le WindowManager
     ├─ DesktopService             ← raccourcis, épingles, positions, widgets
     ├─ NotificationService        ← toasts, historique, son, relais HUD
     ├─ WalletService              ← portefeuille du joueur (solde, historique, messages du jeu)
     ├─ InventoryService           ← inventaire du joueur (objets, actions, messages du jeu)
     ├─ shell store                ← état d'interface (menu Démarrer, centre de notifications…)
     └─ GameBridge                 ← MockGameBridge (démo) ou GameBridgeAdapter (jeu)
 └─ Shell (React)
     ├─ Desktop (icônes, widgets, menu contextuel)
     ├─ WindowLayer → Window → AppHost (OS limité à l'app, ErrorBoundary, Suspense)
     ├─ Taskbar, StartMenu, SystemTray, NotificationCenter, Toasts
     └─ BootScreen, WidgetLibrary, dialogues
```

Les services sont des classes TypeScript qui exposent des stores `zustand/vanilla`. Les composants React s'y abonnent avec `useStore` et `useShallow`. Le cœur (`src/core`) n'importe jamais de composants d'interface : ce sens de dépendance est vérifié par `src/test/architecture.test.ts`.

## Arborescence

| Dossier | Contenu |
| --- | --- |
| `src/core/` | Noyau : types, services, gestionnaire de fenêtres, registre, stockage, événements, bridge. Pas de JSX sauf types. |
| `src/sdk/` | API publique : `createOSApi`, hooks (`useOS`, `useWindow`…), contexts, réexports d'UI. **Seul point d'entrée autorisé pour les applications et widgets.** |
| `src/desktop/` | Bureau, barre des tâches, menu Démarrer, notifications, bibliothèque de widgets, écran de démarrage. |
| `src/components/` | Composants partagés : UI de base, fenêtres, menus, dialogues, presets d'animation. |
| `src/layouts/` | `Shell`, contexte du shell (conversion de coordonnées, mouvement réduit), raccourcis clavier. |
| `src/applications/<id>/` | Une application par dossier (`manifest.ts` + code). Découverte automatique. |
| `src/widgets/<id>/` | Un widget par dossier. Découverte automatique. |
| `src/integrations/demo/` | `MockGameBridge`, banc de test (`DemoHarness`), préréglages de résolution. |
| `src/integrations/game/` | `GameBridgeAdapter` : la façade qu'utilisera le jeu. |
| `src/themes/` | Tokens CSS, fonds d'écran, couleurs d'accentuation, reset isolé. |
| `src/config/` | Valeurs par défaut, identité, raccourcis, dimensions de mise en page, sons. |
| `scripts/` | Générateurs `create:app` et `create:widget`. |

## Cycle de vie

1. `<VirtualOS>` crée un `Kernel` (ou utilise celui passé en prop) et appelle `kernel.start()`.
2. `start()` hydrate le stockage (asynchrone), charge paramètres, disposition du bureau et historique des notifications, puis branche les abonnements (bridge, fermeture de fenêtres, registre).
3. `stop()` défait tous les abonnements. `start()` et `stop()` sont réversibles, ce qui rend le noyau compatible avec le double montage de `React.StrictMode`.
4. L'écran de démarrage reste affiché au moins 650 ms pour éviter un flash.

**L'état de la tablette ne pilote pas le cycle de vie.** Quand le jeu range la tablette (`CLOSED`), l'OS reste monté : fenêtres, saisies et minuteries continuent. Seuls changent le rendu (masqué par l'hôte) et le routage des notifications vers le HUD.

## Rendu adaptatif

L'OS ne lit jamais `window.innerWidth`. Un `ResizeObserver` mesure le conteneur, puis `computeLayout()` en déduit :

| Breakpoint | Condition | Effets |
| --- | --- | --- |
| `compact` | largeur < 640 ou hauteur < 460 | fenêtres affichées plein écran, barre des tâches plus haute, cibles tactiles agrandies |
| `medium` | largeur < 1100 | |
| `expanded` | largeur < 2400 | |
| `large` | au-delà | |

La densité (`--os-ui-scale`) passe à 1,25 quand le petit côté atteint 1 400 px et à 1,5 à partir de 2 000 px. Elle met à l'échelle espacements, textes et rayons en pixels, indépendamment de la taille de police de l'hôte.

Le contenu des fenêtres utilise les **container queries** (`@container`) : une application s'adapte à la taille de sa fenêtre, pas à celle de l'écran.

Les coordonnées de pointeur passent par `toLocal(clientX, clientY)`, qui tient compte de la position et de l'échelle CSS du conteneur. Le glisser-déposer reste correct si l'hôte applique un `transform: scale()` ou affiche l'OS sur une texture (HtmlMesh).

## Isolation CSS

- Aucun preflight Tailwind global : seul un reset limité à `:where(.vos-root)` est appliqué (`@layer base`). Le CSS de la page hôte n'est donc pas modifié.
- Tous les tokens sont des variables `--os-*` définies sur `.vos-root`.
- Le thème, le breakpoint et l'état de la tablette sont exposés en attributs `data-*` sur la racine.
- Le CSS de l'hôte peut encore atteindre l'OS par héritage ou par des sélecteurs très spécifiques. Le Shadow DOM n'est pas utilisé (voir les limitations dans le README).

## Gestionnaire de fenêtres

Le `WindowManager` manipule des fenêtres identifiées par un `ownerId` libre. Il ne connaît pas les applications. Il gère :

- ouverture en cascade, centrée ou à une position donnée ; géométrie mémorisée par clé ;
- focus et ordre z, couche « toujours au premier plan », chaînes modales (une modale redirige le focus et se ferme avec sa parente) ;
- minimiser, maximiser, restaurer, plein écran, snap (moitiés et quarts) avec détection de zone au glisser ;
- tailles min/max, maintien dans la zone de travail (la barre de titre reste toujours atteignable) ;
- rendu compact : sur petit écran, l'affichage est maximisé **sans** modifier les dimensions enregistrées.

Le glisser et le redimensionnement utilisent des `MotionValue` : pas de rendu React à chaque image. La géométrie finale est écrite dans le store au relâchement.

Pendant un glisser, l'attribut `data-interacting` désactive les événements pointeur des iframes, pour qu'une application web ne « capture » pas le pointeur.

## Registre et chargement des applications

`import.meta.glob("./*/manifest.ts", { eager: true })` charge tous les manifestes au démarrage. Ils sont légers : les composants sont en général chargés à la demande via `loader: () => import("./App")`, avec `React.lazy` et un cache par définition. Voir [CREATE_APPLICATION.md](CREATE_APPLICATION.md).

## Persistance

| Clé (préfixe `vos-<mode>:`) | Contenu |
| --- | --- |
| `system:settings` | paramètres système (document versionné) |
| `system:desktop` | raccourcis, épingles, positions d'icônes, widgets |
| `system:windows` | dernière géométrie par application |
| `system:notifications` | historique (sans les callbacks d'actions) |
| `app:<appId>:<clé>` | données d'une application |
| `app:widget:<instanceId>:<clé>` | données d'une instance de widget |

Les écritures sont regroupées (debounce) puis envoyées au pilote. Les modes DEMO et GAME utilisent des espaces séparés.
