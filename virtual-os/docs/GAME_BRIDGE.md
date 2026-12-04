# GameBridge

L'OS ne connaît pas Babylon.js. Il communique avec son hôte uniquement à travers l'interface `GameBridge` (`src/core/types/bridge.ts`) :

```ts
interface GameBridge {
  readonly kind: string;
  readonly connected: boolean;
  connect(): Promise<void>;
  disconnect(): void;
  send(type, payload): void;             // OS → jeu
  on(type, handler): Unsubscribe;        // jeu → OS
  onAny(handler): Unsubscribe;
  getPlayer(): Promise<PlayerSnapshot | null>;
  getTabletState(): TabletState;
}
```

Deux implémentations, toutes deux basées sur `BaseGameBridge` :

| Implémentation | Usage |
| --- | --- |
| `MockGameBridge` | mode DEMO : simule le jeu (`simulate()`, transitions automatiques de la tablette, journal des messages envoyés) |
| `GameBridgeAdapter` | intégration réelle : expose une façade `host` destinée au code du jeu |

Changer d'implémentation ne modifie aucune application.

## Messages

**Jeu → OS** (`GameToOSEventMap`) :

| Type | Charge utile |
| --- | --- |
| `tablet:state` | `{ state }` : le jeu informe l'OS de l'état de la tablette |
| `notification` | `{ title, message?, type?, duration?, persistent? }` |
| `player:updated` | `PlayerSnapshot` `{ id, name, data }` |
| `world:changed` | `{ key, value }` |
| `device:message` | `{ deviceId, channel, data }` |
| `custom` | `{ name, data }` |
| `wallet:credit` / `wallet:debit` | `{ amount, reason?, requestId? }` : voir [WALLET.md](WALLET.md) |
| `wallet:set` | `{ balance, reason?, requestId? }` |
| `wallet:sync` | `{}` : redemande le solde |
| `inventory:add` / `inventory:remove` | `{ itemId, quantity?, reason?, requestId? }` : voir [INVENTORY.md](INVENTORY.md) |
| `inventory:set` | `{ itemId, quantity, reason?, requestId? }` |
| `inventory:use` | `{ itemId, actionId?, requestId? }` : utilise un objet (boire, dormir…) |
| `inventory:define` | `{ item, requestId? }` : déclare un objet absent du catalogue |
| `inventory:sync` | `{}` : redemande le contenu du sac |

**OS → jeu** (`OSToGameEventMap`) :

| Type | Charge utile |
| --- | --- |
| `tablet:request` | `{ state }` : l'OS demande un changement d'état (ex. bouton « Ranger la tablette ») |
| `notification:hud` | `{ id, title, message, type }` : notification à afficher dans le HUD |
| `app:opened` / `app:closed` | `{ appId, windowId }` |
| `device:command` | `{ deviceId, command, args? }` |
| `custom` | `{ name, data }` |
| `wallet:changed` | `{ balance, transaction \| null }` : à la connexion et après chaque opération |
| `wallet:result` | `{ requestId \| null, ok, balance, error?, message? }` : réponse à une demande du jeu |
| `inventory:changed` | `{ items, change \| null }` : à la connexion et après chaque changement |
| `inventory:used` | `{ itemId, actionId, effects, message, source }` : un objet a été utilisé |
| `inventory:result` | `{ requestId \| null, ok, itemId, quantity, error?, message? }` : réponse à une demande du jeu |

Pour ajouter des messages, augmenter les interfaces :

```ts
declare module "@/core/types/bridge" {
  interface GameToOSEventMap { "mission:updated": { id: string; progress: number } }
}
export {};
```

## États de la tablette

```
CLOSED ──► OPENING ──► TABLET_3D ◄──► FULLSCREEN ──► CLOSING ──► CLOSED
```

- **Le jeu est maître de l'état** : il anime la tablette puis l'annonce avec `tablet:state`. L'OS ne fait que demander (`tablet:request`).
- L'OS est considéré visible en `TABLET_3D` et `FULLSCREEN`. Hors de ces états, les notifications sont relayées vers le HUD.
- **Le cycle de vie des applications ne dépend pas de l'état** : en `CLOSED`, l'OS reste monté, et fenêtres comme données sont conservées. L'hôte doit masquer l'OS (par exemple `visibility: hidden`) plutôt que le démonter.
- L'état est exposé en `data-tablet-state` sur la racine, pour adapter le style si besoin.

## Intégration côté jeu (à venir)

```tsx
import { createRoot } from "react-dom/client";
import { VirtualOS, GameBridgeAdapter } from "virtual-os";
import "virtual-os/style.css";

const bridge = new GameBridgeAdapter({ initialTabletState: "CLOSED" });
bridge.host.setPlayerProvider(() => ({ id: player.id, name: player.name, data: { hp: player.hp } }));

// L'OS demande un état : le jeu anime la tablette puis confirme.
bridge.host.on("tablet:request", ({ state }) => tablet.animateTo(state));
tablet.onStateChanged((state) => bridge.host.setTabletState(state));

// HUD quand la tablette est rangée
bridge.host.on("notification:hud", (n) => hud.toast(n.title, n.message));

// Événements du jeu
bridge.host.emit("notification", { title: "Objectif atteint", type: "success" });
bridge.host.emit("player:updated", snapshot);

createRoot(container).render(<VirtualOS mode="game" bridge={bridge} />);
```

### Affichage dans la scène 3D

Pistes pour l'intégration Babylon.js (non implémentées) :

- **HtmlMesh** (`@babylonjs/addons`) : le conteneur DOM est projeté sur un plan de la scène. L'OS mesure son conteneur avec `ResizeObserver` et convertit les coordonnées pointeur selon l'échelle réelle (`getBoundingClientRect`). Donner au conteneur la résolution native de l'écran de la tablette (ex. 1280×800).
- **Overlay plein écran** pour l'état `FULLSCREEN` : le même conteneur est placé au-dessus du canvas. Le changement de taille est géré par l'OS (breakpoints, densité).
- Garder **un seul** `<VirtualOS>` monté et changer seulement son conteneur ou son style entre `TABLET_3D` et `FULLSCREEN`, pour ne pas perdre l'état des applications.
- Libérer le pointeur (`document.exitPointerLock()`) quand la tablette s'ouvre, et le reprendre à `CLOSED`.

### Bibliothèque

`npm run build:lib` produit `dist/virtual-os.js` et `dist/virtual-os.css`, avec React en dépendance externe. Le projet Next.js du jeu peut les consommer sans Vite. Le build de bibliothèque est nécessaire car la découverte des applications repose sur `import.meta.glob`, propre à Vite.

## Mode DEMO

Le banc de test (`src/integrations/demo/DemoHarness.tsx`) fournit :

- choix du mode : DEMO (`MockGameBridge`) ou GAME simulé (`GameBridgeAdapter` piloté par un faux jeu) ;
- préréglages de résolution (téléphone → 4K, tablette 3D), rotation, mise à l'échelle ;
- boutons d'état de la tablette et vue « jeu » simulée quand elle est rangée ;
- HUD simulé pour les messages `notification:hud`.

L'application **Outils dev** (mode DEMO uniquement) envoie des événements de jeu, des notifications de test, inspecte le bus, les fenêtres et le stockage.

Paramètres d'URL : `?mode=game`, `?res=<préréglage>`, `?storage=memory` (rien n'est conservé).
