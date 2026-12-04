# Événements

Le bus d'événements (`EventBus<OSEventMap>`) est typé : le nom de l'événement détermine le type de la charge utile.

## Utilisation

```ts
const os = useOS();

const off = os.events.on("app:opened", ({ appId, windowId }) => {});
os.events.once("system:ready", ({ mode }) => {});
os.events.emit("custom:event", { value: 42 });
off(); // facultatif : tout est retiré à la fermeture de la fenêtre ou du widget
```

Dans un composant, `useEvent` gère l'abonnement et le désabonnement :

```ts
useEvent("tablet:state-changed", ({ state, previous }) => {
  if (state === "CLOSED") sauvegarderBrouillon();
});
```

Un handler qui lève une exception est isolé : l'erreur est journalisée et les autres handlers sont quand même appelés.

## Événements système

| Événement | Charge utile |
| --- | --- |
| `system:ready` | `{ mode }` |
| `system:viewport-changed` | `{ width, height, breakpoint }` |
| `system:settings-changed` | `{ key, value }` |
| `system:app-crashed` | `{ appId, windowId, error }` |
| `system:layout-reset` | aucune |
| `app:opened` / `app:closed` | `{ appId, windowId }` |
| `window:focused` | `{ windowId \| null }` |
| `notification:created` | `{ id, source }` |
| `tablet:state-changed` | `{ state, previous }` |
| `wallet:changed` | `{ balance, previous, transaction }` ([WALLET.md](WALLET.md)) |
| `inventory:changed` | `{ entries, change }` ([INVENTORY.md](INVENTORY.md)) |
| `inventory:used` | `{ itemId, actionId, effects, message, source }` : appliqué aux besoins vitaux |
| `game:connected` / `game:disconnected` | `{ kind }` |
| `game:<type>` | chaque événement venant du jeu est relayé avec le préfixe `game:` (ex. `game:player:updated`) |
| `custom:event` | `{ value, from? }` (exemple) |

## Déclarer ses propres événements

Une application déclare ses événements par **augmentation de module** dans un fichier `events.ts` de son dossier :

```ts
// src/applications/inventaire/events.ts
declare module "@/core/types/events" {
  interface OSEventMap {
    "inventaire:item-added": { itemId: string; quantity: number };
  }
}
export {};
```

L'événement est ensuite typé partout :

```ts
os.events.emit("inventaire:item-added", { itemId: "medkit", quantity: 1 });
useEvent("inventaire:item-added", ({ itemId }) => {});
```

Conventions : préfixer par l'id de l'application (`<app>:<action>`), décrire un fait passé (`item-added`) plutôt qu'un ordre, et garder une charge utile sérialisable.

Les événements échangés avec le jeu ont leurs propres cartes (`GameToOSEventMap`, `OSToGameEventMap`), augmentables de la même façon dans `@/core/types/bridge`. Voir [GAME_BRIDGE.md](GAME_BRIDGE.md).
