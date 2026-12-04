import { useCallback, useContext, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import type {
  GridSize,
  JsonValue,
  NotificationItem,
  NotifyInput,
  OSEventMap,
  Rect,
  SettingKey,
  Size,
  SystemSettings,
  TabletState,
  InventoryEntry,
  InventoryResult,
  InventoryUseResult,
  ItemDefinition,
  WalletCurrency,
  WalletResult,
  WalletTransaction,
  WidgetConfig,
  WindowMode,
} from "@/core/types";
import { KernelContext, OSContext, WidgetContext, WindowContext, useKernel } from "./context";
import type { OS, OSGameApi } from "./types";

/** API système scoppée au contexte courant (application, widget ou système). */
export function useOS(): OS {
  const os = useContext(OSContext);
  if (!os) throw new Error("useOS() doit être utilisé à l'intérieur de <VirtualOS>.");
  return os;
}

/** S'abonne à un événement du bus ; désabonnement automatique au démontage. */
export function useEvent<K extends keyof OSEventMap>(type: K, handler: (payload: OSEventMap[K]) => void): void {
  const os = useOS();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  useEffect(() => os.events.on(type, (payload) => handlerRef.current(payload)), [os, type]);
}

export interface WindowHandle {
  id: string;
  appId: string;
  title: string;
  mode: WindowMode;
  isFocused: boolean;
  isMaximized: boolean;
  /** Rectangle affiché, relatif au bureau. */
  bounds: Rect;
  /** Dimensions de la zone de contenu de la fenêtre. */
  size: Size;
  args: unknown;
  setTitle(title: string): void;
  close(): void;
  minimize(): void;
  maximize(): void;
  restore(): void;
  toggleMaximize(): void;
  setFullscreen(fullscreen: boolean): void;
  setAlwaysOnTop(value: boolean): void;
  /** À répartir sur un élément pour en faire une zone de déplacement (fenêtres sans bordure). */
  dragRegionProps: {
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => void;
    onDoubleClick: () => void;
  };
}

/** Informations et contrôles de la fenêtre courante. */
export function useWindow(): WindowHandle {
  const ctx = useContext(WindowContext);
  const kernel = useKernel();
  if (!ctx) throw new Error("useWindow() doit être utilisé dans une fenêtre d'application.");
  const { windowId, contentSize, beginDrag } = ctx;
  const win = useStore(kernel.windows.store, (state) => state.windows[windowId]);
  const focused = useStore(kernel.windows.store, (state) => state.focusedId === windowId);
  useStore(kernel.windows.store, (state) => state.workArea);
  const wm = kernel.windows;
  return useMemo(
    () => ({
      id: windowId,
      appId: win?.ownerId ?? "",
      title: win?.title ?? "",
      mode: win?.mode ?? "normal",
      isFocused: focused,
      isMaximized: win?.mode === "maximized",
      bounds: wm.getDisplayRect(windowId) ?? { x: 0, y: 0, width: 0, height: 0 },
      size: contentSize,
      args: win?.args,
      setTitle: (title) => wm.setTitle(windowId, title),
      close: () => wm.close(windowId),
      minimize: () => wm.minimize(windowId),
      maximize: () => wm.maximize(windowId),
      restore: () => wm.restore(windowId),
      toggleMaximize: () => wm.toggleMaximize(windowId),
      setFullscreen: (value) => wm.setFullscreen(windowId, value),
      setAlwaysOnTop: (value) => wm.setAlwaysOnTop(windowId, value),
      dragRegionProps: { onPointerDown: beginDrag, onDoubleClick: () => wm.toggleMaximize(windowId) },
    }),
    [windowId, win, focused, contentSize, beginDrag, wm],
  );
}

export interface GameBridgeHandle extends OSGameApi {
  /** État de la tablette, réactif. */
  tabletState: TabletState;
}

/** Accès au GameBridge (permission "game" requise pour envoyer / écouter). */
export function useGameBridge(): GameBridgeHandle {
  const os = useOS();
  const kernel = useKernel();
  const tabletState = useStore(kernel.display.store, (state) => state.tabletState);
  return useMemo(() => {
    const game = os.game;
    return {
      get kind() {
        return game.kind;
      },
      send: game.send,
      on: game.on,
      getPlayer: game.getPlayer,
      getTabletState: game.getTabletState,
      requestTabletState: game.requestTabletState,
      tabletState,
    };
  }, [os, tabletState]);
}

export interface WalletHandle {
  /** Solde actuel, réactif. */
  balance: number;
  /** Historique réactif, du plus récent au plus ancien. */
  transactions: WalletTransaction[];
  currency: WalletCurrency;
  canAfford(amount: number): boolean;
  credit(amount: number, reason?: string): WalletResult;
  debit(amount: number, reason?: string): WalletResult;
  /** « 1 250 € » */
  format(amount: number): string;
}

/** Portefeuille du joueur, réactif (permission "wallet" requise). */
export function useWallet(): WalletHandle {
  const os = useOS();
  const kernel = useKernel();
  // Vérifie la permission dès le rendu, comme les autres accès protégés.
  os.wallet.balance();
  const { balance, transactions } = useStore(
    kernel.wallet.store,
    useShallow((state) => ({ balance: state.balance, transactions: state.transactions })),
  );
  return useMemo(
    () => ({
      balance,
      transactions,
      currency: os.wallet.currency,
      canAfford: (amount: number) => Number.isSafeInteger(amount) && amount >= 0 && amount <= balance,
      credit: os.wallet.credit,
      debit: os.wallet.debit,
      format: os.wallet.format,
    }),
    [balance, transactions, os],
  );
}

export interface InventoryItem extends InventoryEntry {
  /** Définition de l'objet (un objet inconnu reçoit une définition minimale). */
  item: ItemDefinition;
}

export interface InventoryHandle {
  /** Objets possédés avec leur définition, réactif. */
  items: InventoryItem[];
  /** Nombre total d'objets (somme des quantités). */
  total: number;
  count(itemId: string): number;
  has(itemId: string, quantity?: number): boolean;
  definition(itemId: string): ItemDefinition | undefined;
  add(itemId: string, quantity?: number, reason?: string): InventoryResult;
  remove(itemId: string, quantity?: number, reason?: string): InventoryResult;
  use(itemId: string, actionId?: string): InventoryUseResult;
  missingFor(itemId: string, actionId: string): string[];
}

/** Inventaire du joueur, réactif (permission "inventory" requise). */
export function useInventory(): InventoryHandle {
  const os = useOS();
  const kernel = useKernel();
  os.inventory.items();
  const entries = useStore(kernel.inventory.store, (state) => state.entries);
  const custom = useStore(kernel.inventory.store, (state) => state.custom);
  // Le lieu (bord de l'oasis…) change les actions possibles : `missingFor` doit être relu.
  const places = useStore(kernel.inventory.places, (state) => state.list);
  return useMemo(() => {
    const items = entries.map((entry) => ({
      ...entry,
      item: os.inventory.definition(entry.itemId) ?? { id: entry.itemId, name: entry.itemId, description: "", icon: "Package", category: "misc" as const },
    }));
    const count = (itemId: string) => entries.find((entry) => entry.itemId === itemId)?.quantity ?? 0;
    return {
      items,
      total: entries.reduce((sum, entry) => sum + entry.quantity, 0),
      count,
      has: (itemId: string, quantity = 1) => count(itemId) >= quantity,
      definition: os.inventory.definition,
      add: os.inventory.add,
      remove: os.inventory.remove,
      use: os.inventory.use,
      missingFor: os.inventory.missingFor,
    };
    // `custom` : une définition ajoutée par le jeu doit rafraîchir les objets affichés.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, custom, places, os]);
}

export interface SettingsHandle {
  settings: SystemSettings;
  /** Nécessite la permission "system". */
  set<K extends SettingKey>(key: K, value: SystemSettings[K]): void;
}

/** Paramètres système réactifs. */
export function useSettings(): SettingsHandle {
  const os = useOS();
  const kernel = useKernel();
  const settings = useStore(kernel.settings.store);
  return useMemo(() => ({ settings, set: os.settings.set }), [settings, os]);
}

/** Lecture réactive d'un seul paramètre (moins de rendus). */
export function useSetting<K extends SettingKey>(key: K): SystemSettings[K] {
  const kernel = useKernel();
  return useStore(kernel.settings.store, (state) => state[key]);
}

export interface NotificationsHandle {
  items: NotificationItem[];
  unreadCount: number;
  send(input: NotifyInput): string;
  remove(id: string): void;
  clear(): void;
  markAllRead(): void;
}

export function useNotifications(): NotificationsHandle {
  const os = useOS();
  const kernel = useKernel();
  const items = useStore(kernel.notifications.store, (state) => state.items);
  return useMemo(
    () => ({
      items,
      unreadCount: items.filter((item) => !item.read).length,
      send: os.notifications.send,
      remove: os.notifications.remove,
      clear: os.notifications.clear,
      markAllRead: os.notifications.markAllRead,
    }),
    [items, os],
  );
}

type Widen<T> = T extends string ? string : T extends number ? number : T extends boolean ? boolean : T;

/** Valeur persistée dans l'espace de stockage de l'application / du widget courant. */
export function useAppStorage<T extends JsonValue>(key: string, defaultValue: T): [Widen<T>, (value: Widen<T>) => void] {
  const os = useOS();
  const storage = useMemo(() => os.storage.own(), [os]);
  const subscribe = useCallback((listener: () => void) => storage.subscribe(key, listener), [storage, key]);
  const raw = useSyncExternalStore(subscribe, () => JSON.stringify(storage.get<T>(key) ?? null));
  const value = useMemo(() => (raw === "null" ? defaultValue : (JSON.parse(raw) as T)) as Widen<T>, [raw, defaultValue]);
  const setValue = useCallback((next: Widen<T>) => storage.set(key, next as JsonValue), [storage, key]);
  return [value, setValue];
}

/** Dimensions du conteneur de l'OS et point de rupture courant. */
export function useViewport(): { width: number; height: number; breakpoint: string; scale: number } {
  const kernel = useContext(KernelContext);
  if (!kernel) throw new Error("useViewport() doit être utilisé à l'intérieur de <VirtualOS>.");
  return useStore(
    kernel.display.store,
    useShallow((state) => ({
      width: state.viewport.width,
      height: state.viewport.height,
      breakpoint: state.viewport.layout.breakpoint,
      scale: state.viewport.scale,
    })),
  );
}

export interface WidgetHandle<C extends WidgetConfig> {
  instanceId: string;
  widgetId: string;
  config: C;
  setConfig(patch: Partial<C>): void;
  /** Taille en cellules de grille. */
  gridSize: GridSize;
  /** Taille en pixels. */
  size: Size;
  remove(): void;
}

/** Contexte du widget courant (configuration, taille). */
export function useWidget<C extends WidgetConfig = WidgetConfig>(): WidgetHandle<C> {
  const ctx = useContext(WidgetContext);
  const kernel = useKernel();
  if (!ctx) throw new Error("useWidget() doit être utilisé dans un widget.");
  const { instance, gridSize, pixelSize } = ctx;
  return useMemo(
    () => ({
      instanceId: instance.instanceId,
      widgetId: instance.widgetId,
      config: instance.config as C,
      setConfig: (patch) => kernel.desktop.updateWidgetConfig(instance.instanceId, patch as WidgetConfig),
      gridSize,
      size: pixelSize,
      remove: () => kernel.desktop.removeWidget(instance.instanceId),
    }),
    [instance, gridSize, pixelSize, kernel],
  );
}
