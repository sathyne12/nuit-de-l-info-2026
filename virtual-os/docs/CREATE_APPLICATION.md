# Créer une application

## Avec le générateur

```bash
npm run create:app -- notes
npm run create:app -- carte-du-monde --name "Carte" --icon Map --color "#0ea5e9"
npm run create:app -- wiki --web https://fr.wikipedia.org
```

| Option | Défaut | Rôle |
| --- | --- | --- |
| `<id>` | (obligatoire) | identifiant kebab-case, devient le nom du dossier et l'espace de stockage |
| `--name` | dérivé de l'id | nom affiché |
| `--icon` | `AppWindow` (`Globe` pour le web) | icône [lucide-react](https://lucide.dev/icons) en PascalCase, vérifiée |
| `--color` | `#6366f1` | couleur de la tuile d'icône |
| `--category` | `utilities` (`web`) | catégorie du menu Démarrer |
| `--web <url>` | | crée une application web (iframe) au lieu d'une application React |
| `--dry-run` | | affiche les fichiers sans les écrire |

Le générateur refuse un identifiant invalide ou un dossier existant. Il crée :

```
src/applications/notes/
├── manifest.ts   ← déclaration (découverte automatique)
├── App.tsx       ← composant principal, exemple d'usage du SDK
└── types.ts      ← types des arguments et des données persistées
```

Aucune autre modification n'est nécessaire : l'application apparaît au rechargement.

## Le manifeste

```ts
import { NotebookPen } from "lucide-react";
import { defineApp } from "@/sdk";

export default defineApp({
  id: "notes",                    // kebab-case, unique
  name: "Notes",
  description: "Prendre des notes",
  icon: NotebookPen,
  color: "#f59e0b",
  category: "productivity",
  keywords: ["texte", "mémo"],    // utilisés par la recherche du menu Démarrer

  showOnDesktop: true,            // raccourci sur le bureau
  showInStartMenu: true,          // false : absente du menu
  pinnedToTaskbar: false,         // épinglée par défaut
  hidden: false,                  // true : ouverture par code uniquement
  singleton: true,                // une seule fenêtre ; une 2e ouverture la remet au premier plan
  modes: ["demo", "game"],        // modes où l'application est installée (défaut : tous)
  permissions: [],                // voir ci-dessous

  loader: () => import("./App"),  // ou component: NotesApp (chargement immédiat)

  window: {
    width: 720, height: 520,
    minWidth: 320, minHeight: 240,
    maxWidth: 1200, maxHeight: 900,
    resizable: true, maximizable: true, minimizable: true, closable: true,
    frame: "default",             // "default" | "none" (sans bordure : utiliser <WindowDragRegion>)
    position: "cascade",          // "cascade" | "center" | { x, y }
    startState: "normal",         // "normal" | "maximized" | "fullscreen"
    alwaysOnTop: false,
    rememberBounds: true,         // mémorise position et taille entre deux ouvertures
  },
});
```

### Installée, sur le bureau, épinglée

Ces trois notions sont indépendantes :

- **installée** : présente dans le registre et dans « Toutes les applications » (sauf `hidden`) ;
- **raccourci sur le bureau** : `showOnDesktop` donne la valeur initiale ; l'utilisateur peut ensuite ajouter ou retirer le raccourci ;
- **épinglée** : `pinnedToTaskbar` donne la valeur initiale ; même principe.

Les choix de l'utilisateur sont conservés. Une application ajoutée plus tard reçoit ses valeurs par défaut au premier démarrage qui la découvre.

### Permissions

| Permission | Par défaut | Donne accès à |
| --- | --- | --- |
| `storage` | ✔ | son propre espace de stockage |
| `notifications` | ✔ | `os.notifications` |
| `apps` | ✔ | ouvrir ou fermer des applications, lister les fenêtres |
| `events` | ✔ | le bus d'événements |
| `game` | à déclarer | `os.game` / `useGameBridge()` |
| `wallet` | à déclarer | `os.wallet` / `useWallet()`, le portefeuille du joueur ([WALLET.md](WALLET.md)) |
| `inventory` | à déclarer | `os.inventory` / `useInventory()`, l'inventaire du joueur ([INVENTORY.md](INVENTORY.md)) |
| `system` | à déclarer | écrire les paramètres système, réinitialiser le bureau, lire le stockage des autres |

Un appel non autorisé lève `PermissionDeniedError`.

## Le composant

```tsx
import { Button, useAppStorage, useOS, useWindow, type AppProps } from "@/sdk";

interface NotesArgs { noteId?: string }

export default function NotesApp({ args }: AppProps<NotesArgs | undefined>) {
  const os = useOS();
  const win = useWindow();
  const [notes, setNotes] = useAppStorage<string[]>("notes", []);

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <h1 className="text-lg font-semibold">{notes.length} note(s)</h1>
      <Button onClick={() => setNotes([...notes, "Nouvelle note"])}>Ajouter</Button>
      <Button variant="secondary" onClick={() => win.setTitle(`Notes (${notes.length})`)}>Mettre à jour le titre</Button>
      <Button variant="ghost" onClick={() => os.apps.open("settings", { args: { section: "appearance" } })}>
        Ouvrir les paramètres
      </Button>
    </div>
  );
}
```

Règles :

- **Importer uniquement depuis `@/sdk`**, React, des bibliothèques externes ou des fichiers du dossier de l'application. Le test d'architecture le vérifie.
- Les `args` ne sont pas validés à l'exécution : les traiter comme optionnels.
- Le contenu occupe toute la zone de la fenêtre (`h-full`). Gérer soi-même le défilement (`overflow-auto`).
- Pour s'adapter à la taille de la fenêtre, utiliser les container queries : `@sm:`, `@md:`… ou `useWindow().size`.
- Une application qui plante est isolée par une ErrorBoundary : elle affiche un écran d'erreur avec « Relancer », et une notification est envoyée.

## Ouvrir une application par code

```ts
const windowId = os.apps.open("notes", { args: { noteId: "42" } });
os.apps.open("about", { modalOf: win.id });   // modale de la fenêtre courante
os.apps.close("notes");                        // toutes ses fenêtres (ou un windowId)
```

## Applications web

```ts
export default defineApp({
  id: "wiki",
  name: "Wiki",
  icon: Globe,
  type: "web",
  url: "https://fr.wikipedia.org",
  web: {
    sandbox: "allow-scripts allow-same-origin allow-forms allow-popups",
    allow: "fullscreen",
    loadTimeout: 8000,
  },
});
```

Le composant `WebApp` affiche l'URL dans une iframe isolée. Il refuse les protocoles autres que http(s) et le contenu mixte (http dans une page https). Il affiche une aide si la page ne se charge pas.

**Aucun contournement n'est tenté** : un site qui interdit l'intégration (`X-Frame-Options`, `frame-ancestors`) restera vide, et un message propose de l'ouvrir dans un onglet. `web.source: "remote"` est réservé à un futur navigateur distant (flux WebRTC) et affiche pour l'instant un écran d'attente.

## Paramètres de l'application Paramètres

Pour ajouter une section à l'application Paramètres, créer `src/applications/settings/sections/<nom>.tsx` :

```tsx
import { Gamepad2 } from "lucide-react";
import { defineSettingsSection } from "../defineSettingsSection";

export default defineSettingsSection({
  id: "controls",
  label: "Contrôles",
  icon: Gamepad2,
  order: 50,
  component: ControlsSection,
});
```

Elle est découverte automatiquement. On peut ouvrir directement une section avec `os.apps.open("settings", { args: { section: "controls" } })`.
