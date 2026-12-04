import type { Kernel } from "@/core/kernel";
import { formatMoney } from "@/core/wallet";
import type { Permission, Unsubscribe, WindowState } from "@/core/types";
import type { AppInfo, OS, OSDevApi, OSScope, SentGameMessage, WindowInfo } from "./types";

/** Bridge simulable (MockGameBridge) — détecté par duck typing pour ne pas dépendre de l'implémentation. */
interface SimulatableBridge {
  simulate(type: string, payload: unknown): void;
  onSent(listener: (message: SentGameMessage) => void): Unsubscribe;
  getSentMessages(): readonly SentGameMessage[];
}

function isSimulatable(bridge: unknown): bridge is SimulatableBridge {
  return typeof (bridge as Partial<SimulatableBridge>).simulate === "function";
}

export function scopeId(scope: OSScope): string {
  if (scope.kind === "app") return scope.appId;
  if (scope.kind === "widget") return `widget:${scope.widgetId}`;
  return "system";
}

export interface DisposableOS extends OS {
  /** Annule tous les abonnements créés via cette instance (fermeture de fenêtre…). */
  dispose(): void;
}

/**
 * Crée l'API publique pour un contexte donné. Chaque fenêtre / widget reçoit sa propre
 * instance : les permissions sont vérifiées et les abonnements nettoyés automatiquement.
 */
export function createOSApi(kernel: Kernel, scope: OSScope = { kind: "system" }): DisposableOS {
  const id = scopeId(scope);
  const subscriptions = new Set<Unsubscribe>();
  const track = (unsubscribe: Unsubscribe): Unsubscribe => {
    const wrapped = () => {
      subscriptions.delete(wrapped);
      unsubscribe();
    };
    subscriptions.add(wrapped);
    return wrapped;
  };
  const require = (permission: Permission) => kernel.permissions.assert(id, permission);
  const ownStorageScope = scope.kind === "app" ? scope.appId : scope.kind === "widget" ? `widget:${scope.instanceId}` : "system";
  const storageScope = (target: string) => {
    require("storage");
    if (target !== ownStorageScope && !kernel.permissions.has(id, "system")) {
      throw new Error(`"${id}" ne peut accéder qu'à son propre espace de stockage ("${ownStorageScope}").`);
    }
    return kernel.storage.scoped(target);
  };

  const toAppInfo = (appId: string): AppInfo | undefined => {
    const app = kernel.apps.get(appId);
    if (!app) return undefined;
    return {
      id: app.id,
      name: app.name,
      description: app.description,
      icon: app.icon,
      category: app.category,
      hidden: app.hidden,
      running: kernel.apps.isRunning(app.id),
    };
  };
  const toWindowInfo = (win: WindowState): WindowInfo => ({
    id: win.id,
    appId: win.ownerId,
    title: win.title,
    mode: win.mode,
    snap: win.snap,
    focused: kernel.windows.state.focusedId === win.id,
    alwaysOnTop: win.alwaysOnTop,
    bounds: kernel.windows.getDisplayRect(win.id) ?? win.bounds,
  });

  const dev: OSDevApi | null =
    kernel.mode === "demo"
      ? {
          simulateGameEvent: (type, payload) => {
            if (isSimulatable(kernel.bridge)) kernel.bridge.simulate(type, payload);
            else console.warn("[DevTools] Le bridge courant ne permet pas la simulation.");
          },
          onGameMessage: (listener) =>
            isSimulatable(kernel.bridge) ? track(kernel.bridge.onSent(listener)) : () => {},
          getGameMessages: () => (isSimulatable(kernel.bridge) ? kernel.bridge.getSentMessages() : []),
          onAnyEvent: (listener) => track(kernel.events.onAny(listener)),
          emitDynamic: (type, payload) => kernel.events.emitDynamic(type, payload),
          storageEntries: () =>
            kernel.storage.keys().map((key) => ({ key, value: kernel.storage.getRaw(key) ?? "" })),
          removeStorageKey: (key) => kernel.storage.remove(key),
          resetWallet: () => kernel.wallet.reset({ source: id }),
          resetInventory: () => kernel.inventory.reset({ source: id }),
        }
      : null;

  const os: DisposableOS = {
    mode: kernel.mode,
    scope,
    system: {
      name: kernel.info.name,
      version: kernel.info.version,
      viewport: () => {
        const { width, height, layout } = kernel.display.viewport;
        return { width, height, breakpoint: layout.breakpoint };
      },
    },
    apps: {
      open: (appId, options) => {
        require("apps");
        return kernel.apps.open(appId, options);
      },
      close: (target) => {
        require("apps");
        kernel.apps.close(target);
      },
      list: (options) =>
        kernel.registry
          .list(kernel.mode)
          .filter((app) => options?.includeHidden || !app.hidden)
          .map((app) => toAppInfo(app.id))
          .filter((app): app is AppInfo => Boolean(app)),
      get: toAppInfo,
      isRunning: (appId) => kernel.apps.isRunning(appId),
    },
    windows: {
      focus: (windowId) => kernel.windows.focus(windowId),
      close: (windowId) => kernel.windows.close(windowId),
      minimize: (windowId) => kernel.windows.minimize(windowId),
      maximize: (windowId) => kernel.windows.maximize(windowId),
      restore: (windowId) => kernel.windows.restore(windowId),
      toggleMaximize: (windowId) => kernel.windows.toggleMaximize(windowId),
      snap: (windowId, zone) => kernel.windows.snap(windowId, zone),
      setFullscreen: (windowId, fullscreen) => kernel.windows.setFullscreen(windowId, fullscreen),
      setTitle: (windowId, title) => kernel.windows.setTitle(windowId, title),
      setAlwaysOnTop: (windowId, value) => kernel.windows.setAlwaysOnTop(windowId, value),
      list: () => kernel.windows.list().map(toWindowInfo),
      get: (windowId) => {
        const win = kernel.windows.get(windowId);
        return win ? toWindowInfo(win) : undefined;
      },
    },
    notifications: {
      send: (input) => {
        require("notifications");
        const defaults =
          scope.kind === "app"
            ? { appId: scope.appId, source: scope.appId }
            : scope.kind === "widget"
              ? { source: `widget:${scope.widgetId}` }
              : {};
        return kernel.notifications.send(input, defaults);
      },
      remove: (notificationId) => kernel.notifications.remove(notificationId),
      clear: () => kernel.notifications.clear(),
      markAllRead: () => kernel.notifications.markAllRead(),
      list: () => kernel.notifications.items,
      unreadCount: () => kernel.notifications.unreadCount,
    },
    events: {
      emit: (type, ...args) => {
        require("events");
        kernel.events.emit(type, ...args);
      },
      on: (type, handler) => {
        require("events");
        return track(kernel.events.on(type, handler));
      },
      once: (type, handler) => {
        require("events");
        return track(kernel.events.once(type, handler));
      },
    },
    storage: {
      get: <T extends import("@/core/types").JsonValue>(target: string, key: string, fallback?: T) => {
        const value = storageScope(target).get<T>(key);
        return value === undefined ? fallback : value;
      },
      set: (target, key, value) => storageScope(target).set(key, value),
      remove: (target, key) => storageScope(target).remove(key),
      keys: (target) => storageScope(target).keys(),
      clear: (target) => storageScope(target).clear(),
      own: () => storageScope(ownStorageScope),
    } as OS["storage"],
    settings: {
      get: (key) => kernel.settings.get(key),
      all: () => kernel.settings.all,
      set: (key, value) => {
        require("system");
        kernel.settings.set(key, value);
      },
      subscribe: (listener) => track(kernel.settings.store.subscribe((state) => listener(state))),
    },
    desktop: {
      addShortcut: (appId) => kernel.desktop.addShortcut(appId),
      removeShortcut: (appId) => kernel.desktop.removeShortcut(appId),
      hasShortcut: (appId) => kernel.desktop.hasShortcut(appId),
      pin: (appId) => kernel.desktop.pin(appId),
      unpin: (appId) => kernel.desktop.unpin(appId),
      isPinned: (appId) => kernel.desktop.isPinned(appId),
      resetLayout: () => {
        require("system");
        kernel.desktop.reset();
      },
    },
    game: {
      get kind() {
        return kernel.bridge.kind;
      },
      send: (type, payload) => {
        require("game");
        kernel.bridge.send(type, payload);
      },
      on: (type, handler) => {
        require("game");
        return track(kernel.bridge.on(type, handler));
      },
      getPlayer: () => {
        require("game");
        return kernel.bridge.getPlayer();
      },
      getTabletState: () => kernel.display.tabletState,
      requestTabletState: (state) => kernel.requestTabletState(state),
    },
    wallet: {
      get currency() {
        return kernel.wallet.currency;
      },
      balance: () => {
        require("wallet");
        return kernel.wallet.balance;
      },
      transactions: (limit) => {
        require("wallet");
        const all = kernel.wallet.transactions;
        return limit === undefined ? all : all.slice(0, Math.max(0, limit));
      },
      canAfford: (amount) => {
        require("wallet");
        return kernel.wallet.canAfford(amount);
      },
      credit: (amount, reason) => {
        require("wallet");
        return kernel.wallet.credit(amount, { reason, source: id });
      },
      debit: (amount, reason) => {
        require("wallet");
        return kernel.wallet.debit(amount, { reason, source: id });
      },
      set: (balance, reason) => {
        require("wallet");
        require("system");
        return kernel.wallet.set(balance, { reason, source: id });
      },
      format: (amount) => formatMoney(amount, kernel.wallet.currency),
      subscribe: (listener) => {
        require("wallet");
        return track(kernel.events.on("wallet:changed", ({ balance, transaction }) => listener(balance, transaction)));
      },
    },
    inventory: {
      items: () => {
        require("inventory");
        return kernel.inventory.entries;
      },
      definition: (itemId) => kernel.inventory.definition(itemId),
      catalog: () => kernel.inventory.definitions(),
      count: (itemId) => {
        require("inventory");
        return kernel.inventory.count(itemId);
      },
      has: (itemId, quantity = 1) => {
        require("inventory");
        return kernel.inventory.has(itemId, quantity);
      },
      add: (itemId, quantity = 1, reason) => {
        require("inventory");
        return kernel.inventory.add(itemId, quantity, { reason, source: id });
      },
      remove: (itemId, quantity = 1, reason) => {
        require("inventory");
        return kernel.inventory.remove(itemId, quantity, { reason, source: id });
      },
      use: (itemId, actionId) => {
        require("inventory");
        return kernel.inventory.use(itemId, actionId, { source: id });
      },
      missingFor: (itemId, actionId) => {
        const item = kernel.inventory.definition(itemId);
        return item ? kernel.inventory.missingFor(item, actionId) : [itemId];
      },
      subscribe: (listener) => {
        require("inventory");
        return track(kernel.events.on("inventory:changed", ({ entries }) => listener(entries)));
      },
    },
    dev,
    dispose: () => {
      [...subscriptions].forEach((unsubscribe) => unsubscribe());
    },
  };
  return os;
}
