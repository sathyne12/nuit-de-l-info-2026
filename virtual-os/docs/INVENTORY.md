# Inventaire (objets du joueur)

L'OS gère **un seul inventaire**, celui du joueur. Les applications (Inventaire, Decathlon…) et le jeu Babylon.js lisent et modifient le même sac.

- **Catalogue :** chaque objet a une définition (nom, description, icône, catégorie, actions) dans `src/config/items.ts`. Le jeu peut déclarer d'autres objets à la volée (`inventory:define`).
- **Quantités :** des entiers. Un objet dont la quantité tombe à 0 disparaît du sac. `maxStack` limite le nombre d'exemplaires (99 par défaut, 1 pour une tente ou un réchaud).
- **Actions :** un objet peut s'utiliser (boire, manger, dormir…). Une action peut consommer l'objet, en exiger d'autres (`requires`, non consommés) ou en consommer d'autres (`uses`).
- **Effets :** chaque action fait varier des besoins vitaux (`food`, `hydration`, `fatigue`, `temperature`, `concentration`, `mental`, `hygiene`, `oxygen`), en points sur 100.
- **Sauvegarde :** immédiate, sous la clé `system:inventory`.
- **Sac de départ :** `INVENTORY_INITIAL` dans `src/config/items.ts` (3 bouteilles d'eau, 2 barres énergétiques, 2 lingettes, 1 trousse de secours).

Le service est `InventoryService` (`src/core/inventory/`), accessible par `kernel.inventory`.

## Ajouter un objet

Ajouter une entrée à `ITEM_CATALOG` :

```ts
{
  id: "gourde-filtrante",
  name: "Gourde filtrante LifeStraw GO",
  description: "Gourde de 0,65 L avec filtre intégré.",
  icon: "Droplets",            // nom d'icône lucide, voir ITEM_ICONS (src/components/ui/ItemIcon.tsx)
  category: "water",           // water | food | gear | hygiene | care | misc
  maxStack: 1,
  actions: [
    {
      id: "filtrer",
      label: "Filtrer et boire",
      effects: [{ needId: "hydration", amount: 20 }],
      // consumes absent : réutilisable
      message: "Vous filtrez de l'eau et buvez.",
    },
  ],
}
```

Exemple d'action avec prérequis : le repas lyophilisé exige un réchaud et une cartouche (`requires`) et consomme une bouteille d'eau (`uses`).

## Depuis une application ou un widget

Déclarer la permission `inventory` dans le manifeste, puis :

```tsx
import { useInventory } from "@/sdk";

function Sac() {
  const inventory = useInventory();
  return (
    <ul>
      {inventory.items.map(({ itemId, quantity, item }) => (
        <li key={itemId}>
          {item.name} ×{quantity}
          <button onClick={() => inventory.use(itemId)}>{item.actions?.[0]?.label}</button>
        </li>
      ))}
    </ul>
  );
}
```

`useInventory()` renvoie `{ items, total, count, has, definition, add, remove, use, missingFor }`, réactif.

API impérative (`os.inventory`) :

```ts
os.inventory.items();                        // [{ itemId, quantity, acquiredAt }]
os.inventory.count("eau"); os.inventory.has("rechaud");
os.inventory.add("eau", 2, "Achat");         // { ok, quantity, change } ou { ok: false, error, message }
os.inventory.remove("eau", 1, "Jetée");
os.inventory.use("repas-dahl", "cuisiner");  // { ok, effects, message } : les besoins vitaux sont mis à jour
os.inventory.missingFor("repas-dahl", "cuisiner"); // ["Réchaud MSR PocketRocket Deluxe"] si absent
os.inventory.definition("eau"); os.inventory.catalog();
os.inventory.subscribe((items) => {});
```

Codes d'erreur : `unknown-item`, `invalid-quantity`, `not-enough`, `stack-full`, `unknown-action`, `missing-requirement`. Seule une permission manquante lève une exception (`PermissionDeniedError`).

### Événements

| Événement | Charge utile |
| --- | --- |
| `inventory:changed` | `{ entries, change }` : `change` = `{ kind, itemId, delta, quantity, reason, source, at }` |
| `inventory:used` | `{ itemId, actionId, effects, message, source }` |

Les besoins vitaux écoutent `inventory:used` et appliquent les effets, que l'objet ait été utilisé depuis la tablette ou depuis le jeu.

## Depuis le jeu (GameBridge)

**Jeu → OS :**

| Message | Charge utile | Effet |
| --- | --- | --- |
| `inventory:add` | `{ itemId, quantity?, reason?, requestId? }` | ajoute (objet ramassé, récompense) |
| `inventory:remove` | `{ itemId, quantity?, reason?, requestId? }` | retire, refusé s'il n'y en a pas assez |
| `inventory:set` | `{ itemId, quantity, reason?, requestId? }` | fixe la quantité (chargement d'une sauvegarde) |
| `inventory:use` | `{ itemId, actionId?, requestId? }` | utilise l'objet (le joueur boit dans le monde 3D, par exemple) |
| `inventory:define` | `{ item, requestId? }` | déclare un objet absent du catalogue |
| `inventory:sync` | `{}` | redemande le contenu |

**OS → jeu :**

| Message | Charge utile | Quand |
| --- | --- | --- |
| `inventory:changed` | `{ items, change \| null }` | à la connexion (`change: null`), après chaque changement, et sur `inventory:sync` |
| `inventory:used` | `{ itemId, actionId, effects, message, source }` | quand un objet est utilisé : le jeu peut jouer l'animation |
| `inventory:result` | `{ requestId \| null, ok, itemId, quantity, error?, message? }` | en réponse à chaque demande du jeu |

Exemple côté Babylon.js :

```ts
const bridge = createGameBridge();

// Le joueur ramasse une bouteille dans le monde
pickable.onPick = () => bridge.host.emit("inventory:add", { itemId: "eau", reason: "Ramassée près du puits" });

// Un objet inconnu de l'OS : on le déclare d'abord
bridge.host.emit("inventory:define", {
  item: { id: "cle-hangar", name: "Clé du hangar", description: "Ouvre le hangar nord.", icon: "Key", category: "misc", maxStack: 1 },
});
bridge.host.emit("inventory:add", { itemId: "cle-hangar" });

// Animation quand le joueur utilise un objet depuis la tablette
bridge.host.on("inventory:used", ({ itemId, actionId }) => {
  if (itemId === "tente-mt900" && actionId === "dormir") player.playSleep();
});

// Afficher le sac dans le HUD
bridge.host.on("inventory:changed", ({ items }) => hud.setInventory(items));

// Ouvrir une porte seulement si le joueur a la clé
const requestId = crypto.randomUUID();
const off = bridge.host.on("inventory:result", (result) => {
  if (result.requestId !== requestId) return;
  off();
  if (result.ok) door.open();
  else hud.toast(result.message ?? "Il vous manque la clé");
});
bridge.host.emit("inventory:remove", { itemId: "cle-hangar", requestId });
```

## Tester en mode DEMO

- Application **Inventaire** : utiliser, jeter, voir l'effet sur chaque besoin vital avant d'agir.
- Application **Decathlon** : acheter de l'équipement ; il arrive dans l'inventaire après paiement.
- **Outils dev**, onglet **Jeu (bridge)** : « Ramasser une eau », « Boire (depuis le jeu) », « Déposer une eau », « Lire l'inventaire » simulent les messages du jeu ; le journal affiche les réponses de l'OS.
- `os.dev.resetInventory()` remet le sac de départ.
