# SDK

Toutes les applications et tous les widgets passent par `@/sdk`. Chaque fenêtre et chaque instance de widget reçoit **sa propre** instance de l'API `OS` :

- les permissions sont vérifiées pour cette application ;
- les abonnements (`events.on`, `game.on`, `settings.subscribe`…) sont **retirés automatiquement** à la fermeture.

En dehors d'un composant (module utilitaire), `notify()` reste disponible.

## Hooks

| Hook | Retour |
| --- | --- |
| `useOS()` | l'API `OS` du contexte courant |
| `useWindow()` | `{ id, appId, title, mode, isFocused, isMaximized, bounds, size, args, setTitle, close, minimize, maximize, restore, … }` (réactif) |
| `useWidget<C>()` | `{ instanceId, widgetId, config, setConfig, gridSize, size, remove }` |
| `useAppStorage(key, défaut)` | `[valeur, setValeur]` persistant, isolé par application ou instance de widget |
| `useSettings()` | `{ settings, set }` (écriture : permission `system`) |
| `useSetting(key)` | une valeur de paramètre, réactive |
| `useNotifications()` | `{ items, unreadCount, send, remove, clear, markAllRead }` |
| `useEvent(type, handler)` | abonnement au bus, retiré au démontage ; le handler peut changer sans réabonnement |
| `useGameBridge()` | API `os.game` + `tabletState` réactif (permission `game`) |
| `useWallet()` | `{ balance, transactions, currency, canAfford, credit, debit, format }` réactif (permission `wallet`, voir [WALLET.md](WALLET.md)) |
| `useInventory()` | `{ items, total, count, has, definition, add, remove, use, missingFor }` réactif (permission `inventory`, voir [INVENTORY.md](INVENTORY.md)) |
| `useViewport()` | `{ width, height, breakpoint, scale }` de l'écran de l'OS |
| `useClock("minute" \| "second")` | `Date` mise à jour à chaque minute (défaut) ou seconde |

## API `OS`

```ts
const os = useOS();

os.mode;                      // "demo" | "game"
os.scope;                     // { kind: "app", appId, windowId } | { kind: "widget", … } | { kind: "system" }
os.system.name; os.system.version; os.system.viewport();

// Applications
os.apps.open("settings", { args: { section: "appearance" } }); // → windowId | null
os.apps.open("about", { modalOf: windowId });
os.apps.close("example");     // id d'application (toutes ses fenêtres) ou id de fenêtre
os.apps.list();               // { includeHidden: true } pour inclure les apps cachées
os.apps.get("example"); os.apps.isRunning("example");

// Fenêtres
os.windows.focus(id); os.windows.close(id);
os.windows.minimize(id); os.windows.maximize(id); os.windows.restore(id); os.windows.toggleMaximize(id);
os.windows.snap(id, "left");  // left | right | top-left | top-right | bottom-left | bottom-right | null
os.windows.setFullscreen(id, true);
os.windows.setTitle(id, "Titre"); os.windows.setAlwaysOnTop(id, true);
os.windows.list(); os.windows.get(id);

// Notifications (voir NOTIFICATIONS.md)
os.notifications.send({ title: "Enregistré", type: "success" });

// Événements (voir EVENTS.md)
const off = os.events.on("app:opened", ({ appId }) => {});
os.events.emit("custom:event", { value: 1 });

// Stockage
const store = os.storage.own();          // espace de l'application ou de l'instance de widget
store.get("clé", 0); store.set("clé", 1); store.remove("clé"); store.keys(); store.clear();
store.subscribe("clé", () => {});
os.storage.get("autre-app", "clé");      // permission "system" si ce n'est pas son propre espace

// Paramètres système
os.settings.get("theme"); os.settings.all();
os.settings.set("accentColor", "#2563eb"); // permission "system"
os.settings.subscribe((settings) => {});

// Bureau
os.desktop.addShortcut("notes"); os.desktop.removeShortcut("notes"); os.desktop.hasShortcut("notes");
os.desktop.pin("notes"); os.desktop.unpin("notes"); os.desktop.isPinned("notes");
os.desktop.resetLayout();                // permission "system"

// Jeu (permission "game", voir GAME_BRIDGE.md)
os.game.on("player:updated", (player) => {});
os.game.send("device:command", { deviceId: "porte-1", command: "open" });
await os.game.getPlayer();
os.game.getTabletState(); os.game.requestTabletState("CLOSED");

// Portefeuille du joueur (permission "wallet", voir WALLET.md)
os.wallet.balance(); os.wallet.canAfford(120);
os.wallet.credit(50, "Mission terminée");   // { ok, balance, transaction } ou { ok: false, error, message }
os.wallet.debit(120, "Achat : ration");
os.wallet.format(1250);                     // « 1 250 € »

// Inventaire du joueur (permission "inventory", voir INVENTORY.md)
os.inventory.add("eau", 2, "Achat");        // { ok, quantity, change } ou { ok: false, error, message }
os.inventory.use("eau");                    // boit : l'hydratation remonte

// Outils de développement : non null uniquement en mode DEMO
os.dev?.simulateGameEvent("notification", { title: "Test" });
```

## Composants d'interface

Ils respectent le thème, la densité et le mode compact :

`Button` (`variant`: primary | secondary | ghost | danger, `size`, `icon`), `IconButton`, `Switch`, `TextField`, `Slider`, `SegmentedControl`, `Field`, `Card`, `Spinner`, `AppIcon`, `ItemIcon` (icône d'un objet de l'inventaire à partir de son nom, voir `ITEM_ICONS`), `HeartLogo`, `WindowDragRegion` (zone de déplacement des fenêtres sans bordure).

Utilitaires : `cn()` (concaténation de classes), `formatTime`, `formatDate`, `formatRelative`, `ACCENT_PRESETS`, `WALLPAPERS`.

## Classes Tailwind disponibles

Les couleurs du thème sont exposées comme utilitaires : `bg-window`, `bg-surface`, `bg-control`, `bg-hover`, `bg-active`, `text-fg`, `text-fg-muted`, `text-fg-subtle`, `border-line`, `bg-accent`, `text-accent-fg`, `text-success`… Rayons : `rounded-window`, `rounded-panel`, `rounded-control`. Variantes : `dark:`, `compact:`, `large:`, et les container queries `@sm:`, `@md:`… Voir [THEMING.md](THEMING.md).

## Erreurs

- `PermissionDeniedError` : appel nécessitant une permission non déclarée.
- `useOS()`, `useWindow()` ou `useWidget()` hors de leur contexte : une erreur explicite est levée.
