import type { EmitArgs } from "@/core/events";
import type { OpenAppOptions } from "@/core/kernel";
import type { ScopedStorage } from "@/core/storage";
import type {
  AppCategory,
  GameEventType,
  GameToOSEventMap,
  IconComponent,
  JsonValue,
  NotificationItem,
  NotifyInput,
  OSEventMap,
  OSMessageType,
  OSMode,
  OSToGameEventMap,
  PlayerSnapshot,
  Rect,
  SettingKey,
  SnapZone,
  SystemSettings,
  TabletState,
  Unsubscribe,
  InventoryEntry,
  InventoryResult,
  InventoryUseResult,
  ItemDefinition,
  WalletCurrency,
  WalletResult,
  WalletTransaction,
  WindowMode,
} from "@/core/types";

/** Contexte d'exécution d'une API : système, application ou widget. */
export type OSScope =
  | { kind: "system" }
  | { kind: "app"; appId: string; windowId: string }
  | { kind: "widget"; widgetId: string; instanceId: string };

export interface AppInfo {
  id: string;
  name: string;
  description: string;
  icon: IconComponent;
  category: AppCategory;
  hidden: boolean;
  running: boolean;
}

export interface WindowInfo {
  id: string;
  appId: string;
  title: string;
  mode: WindowMode;
  snap: SnapZone | null;
  focused: boolean;
  alwaysOnTop: boolean;
  bounds: Rect;
}

export interface OSEventsApi {
  emit<K extends keyof OSEventMap>(type: K, ...args: EmitArgs<OSEventMap[K]>): void;
  on<K extends keyof OSEventMap>(type: K, handler: (payload: OSEventMap[K]) => void): Unsubscribe;
  once<K extends keyof OSEventMap>(type: K, handler: (payload: OSEventMap[K]) => void): Unsubscribe;
}

export interface OSStorageApi {
  get<T extends JsonValue>(scope: string, key: string): T | undefined;
  get<T extends JsonValue>(scope: string, key: string, fallback: T): T;
  set(scope: string, key: string, value: JsonValue): void;
  remove(scope: string, key: string): void;
  keys(scope: string): string[];
  clear(scope: string): void;
  /** Stockage de l'application / du widget courant. */
  own(): ScopedStorage;
}

export interface OSGameApi {
  readonly kind: string;
  send<K extends OSMessageType>(type: K, payload: OSToGameEventMap[K]): void;
  on<K extends GameEventType>(type: K, handler: (payload: GameToOSEventMap[K]) => void): Unsubscribe;
  getPlayer(): Promise<PlayerSnapshot | null>;
  getTabletState(): TabletState;
  requestTabletState(state: TabletState): void;
}

/**
 * Portefeuille du joueur (permission `wallet`). Les montants sont des entiers positifs ;
 * `credit` et `debit` ne lèvent pas d'exception : ils renvoient `{ ok: false, error }` en cas de refus.
 */
export interface OSWalletApi {
  readonly currency: WalletCurrency;
  balance(): number;
  /** Historique, du plus récent au plus ancien (`limit` : nombre maximal d'opérations). */
  transactions(limit?: number): WalletTransaction[];
  canAfford(amount: number): boolean;
  credit(amount: number, reason?: string): WalletResult;
  debit(amount: number, reason?: string): WalletResult;
  /** Fixe le solde. Nécessite en plus la permission `system`. */
  set(balance: number, reason?: string): WalletResult;
  /** « 1 250 € » */
  format(amount: number): string;
  subscribe(listener: (balance: number, transaction: WalletTransaction) => void): Unsubscribe;
}

/**
 * Inventaire du joueur (permission `inventory`). Les méthodes ne lèvent pas d'exception :
 * elles renvoient `{ ok: false, error, message }` en cas de refus.
 */
export interface OSInventoryApi {
  /** Objets possédés, dans l'ordre d'acquisition. */
  items(): InventoryEntry[];
  /** Définition d'un objet (catalogue de l'OS ou objet déclaré par le jeu). */
  definition(itemId: string): ItemDefinition | undefined;
  /** Tous les objets connus. */
  catalog(): ItemDefinition[];
  count(itemId: string): number;
  has(itemId: string, quantity?: number): boolean;
  add(itemId: string, quantity?: number, reason?: string): InventoryResult;
  remove(itemId: string, quantity?: number, reason?: string): InventoryResult;
  /** Utilise un objet (`actionId` : première action par défaut) ; les effets s'appliquent aux besoins vitaux. */
  use(itemId: string, actionId?: string): InventoryUseResult;
  /** Noms des objets manquants pour une action (vide si elle est possible). */
  missingFor(itemId: string, actionId: string): string[];
  subscribe(listener: (items: InventoryEntry[]) => void): Unsubscribe;
}

export interface SentGameMessage {
  type: OSMessageType;
  payload: unknown;
  at: number;
}

/** Outils réservés au mode DEMO (null en mode GAME). */
export interface OSDevApi {
  simulateGameEvent<K extends GameEventType>(type: K, payload: GameToOSEventMap[K]): void;
  onGameMessage(listener: (message: SentGameMessage) => void): Unsubscribe;
  getGameMessages(): readonly SentGameMessage[];
  onAnyEvent(listener: (type: string, payload: unknown) => void): Unsubscribe;
  emitDynamic(type: string, payload: unknown): void;
  storageEntries(): Array<{ key: string; value: string }>;
  removeStorageKey(key: string): void;
  /** Remet le portefeuille au solde de départ et vide son historique. */
  resetWallet(): WalletResult;
  /** Remet l'inventaire de départ. */
  resetInventory(): void;
}

/** API publique de l'OS, la seule que les applications et widgets doivent utiliser. */
export interface OS {
  readonly mode: OSMode;
  readonly scope: OSScope;
  readonly system: {
    readonly name: string;
    readonly version: string;
    viewport(): { width: number; height: number; breakpoint: string };
  };
  readonly apps: {
    open(appId: string, options?: OpenAppOptions): string | null;
    close(appIdOrWindowId: string): void;
    list(options?: { includeHidden?: boolean }): AppInfo[];
    get(appId: string): AppInfo | undefined;
    isRunning(appId: string): boolean;
  };
  readonly windows: {
    focus(windowId: string): void;
    close(windowId: string): void;
    minimize(windowId: string): void;
    maximize(windowId: string): void;
    restore(windowId: string): void;
    toggleMaximize(windowId: string): void;
    snap(windowId: string, zone: SnapZone | null): void;
    setFullscreen(windowId: string, fullscreen: boolean): void;
    setTitle(windowId: string, title: string): void;
    setAlwaysOnTop(windowId: string, alwaysOnTop: boolean): void;
    list(): WindowInfo[];
    get(windowId: string): WindowInfo | undefined;
  };
  readonly notifications: {
    send(input: NotifyInput): string;
    remove(id: string): void;
    clear(): void;
    markAllRead(): void;
    list(): NotificationItem[];
    unreadCount(): number;
  };
  readonly events: OSEventsApi;
  readonly storage: OSStorageApi;
  readonly settings: {
    get<K extends SettingKey>(key: K): SystemSettings[K];
    all(): SystemSettings;
    /** Nécessite la permission "system". */
    set<K extends SettingKey>(key: K, value: SystemSettings[K]): void;
    subscribe(listener: (settings: SystemSettings) => void): Unsubscribe;
  };
  readonly desktop: {
    addShortcut(appId: string): void;
    removeShortcut(appId: string): void;
    hasShortcut(appId: string): boolean;
    pin(appId: string): void;
    unpin(appId: string): void;
    isPinned(appId: string): boolean;
    /** Nécessite la permission "system". */
    resetLayout(): void;
  };
  /** Nécessite la permission "game". */
  readonly game: OSGameApi;
  /** Nécessite la permission "wallet". */
  readonly wallet: OSWalletApi;
  /** Nécessite la permission "inventory". */
  readonly inventory: OSInventoryApi;
  readonly dev: OSDevApi | null;
}
