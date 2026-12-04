# Créer un widget

## Avec le générateur

```bash
npm run create:widget -- meteo
npm run create:widget -- stats-joueur --name "Statistiques" --icon BarChart3 --size 3x2
```

| Option | Défaut | Rôle |
| --- | --- | --- |
| `<id>` | (obligatoire) | identifiant kebab-case, nom du dossier |
| `--name` | dérivé de l'id | nom dans la bibliothèque de widgets |
| `--icon` | `LayoutGrid` | icône lucide-react (PascalCase, vérifiée) |
| `--size` | `2x2` | taille par défaut en cellules, de `1x1` à `6x6` |
| `--dry-run` | | affiche les fichiers sans les écrire |

Fichiers créés :

```
src/widgets/meteo/
├── manifest.ts   ← déclaration
├── Widget.tsx    ← composant (chargé à la demande)
├── Settings.tsx  ← formulaire « Configurer »
└── types.ts      ← type de la configuration
```

Le widget apparaît dans **clic droit sur le bureau → Ajouter des widgets…**.

## Le manifeste

```ts
import { CloudSun } from "lucide-react";
import { defineWidget } from "@/sdk";
import MeteoSettings from "./Settings";
import type { MeteoConfig } from "./types";

export default defineWidget<MeteoConfig>({
  id: "meteo",
  name: "Météo",
  description: "Conditions du monde du jeu",
  icon: CloudSun,
  loader: () => import("./Widget"),        // ou component: MeteoWidget
  configComponent: MeteoSettings,           // optionnel
  defaultConfig: { unit: "celsius" },
  defaultSize: { columns: 2, rows: 2 },     // en cellules de la grille d'icônes
  minSize: { columns: 1, rows: 1 },
  maxSize: { columns: 4, rows: 3 },
  resizable: true,
  movable: true,
  singleton: false,                          // true : une seule instance sur le bureau
  modes: ["demo", "game"],
  permissions: ["game"],                     // mêmes règles que les applications
});
```

`WidgetConfig` doit être sérialisable en JSON : il est enregistré avec la disposition du bureau.

## Le composant

```tsx
import { useAppStorage, useOS, useWidget } from "@/sdk";
import type { MeteoConfig } from "./types";

export default function MeteoWidget() {
  const os = useOS();
  const { config, setConfig, gridSize, size, remove } = useWidget<MeteoConfig>();
  const [refreshes, setRefreshes] = useAppStorage("refreshes", 0); // propre à cette instance

  return (
    <div className="flex size-full flex-col p-3">
      <span className="text-xs text-fg-muted">Unité : {config.unit}</span>
      {gridSize.rows > 1 && <p>Affichage détaillé</p>}
      <div data-no-drag>
        <button onClick={() => setRefreshes(refreshes + 1)}>Actualiser</button>
      </div>
    </div>
  );
}
```

- Le composant occupe toute la cellule (`size-full`). On adapte le contenu à `gridSize` (cellules) ou `size` (pixels).
- Tout le widget sert de poignée de déplacement. Les zones interactives doivent être dans un conteneur `data-no-drag` (les `input`, `textarea` et `select` sont exclus automatiquement).
- Chaque instance a son propre stockage (`useAppStorage`) et sa propre configuration.
- Un widget qui plante affiche « Widget en erreur » (clic pour relancer) sans affecter le reste du bureau.

## Interactions utilisateur

| Action | Effet |
| --- | --- |
| Glisser | déplace le widget ; il s'aligne sur la grille à l'emplacement libre le plus proche |
| Poignée en bas à droite | redimensionne entre `minSize` et `maxSize` |
| Clic droit / appui long | Configurer, Supprimer |

Position, taille et configuration sont enregistrées. Si l'écran devient trop petit, le widget est **temporairement** déplacé pour rester visible, sans perdre sa position enregistrée.
