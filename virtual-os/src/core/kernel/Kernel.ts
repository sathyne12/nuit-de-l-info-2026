import { createStore, type StoreApi } from "zustand/vanilla";
import { STORAGE_KEYS } from "@/config/defaults";
import { DesktopService } from "@/core/desktop";
import { DisplayService, getWorkArea } from "@/core/display";
import { EventBus } from "@/core/events";
import {
  NotificationService,
  WebAudioSoundPlayer,
  setNotifySink,
  type SoundPlayer,
} from "@/core/notifications";
import { PermissionService } from "@/core/permissions";
import { createAppRegistry, createWidgetRegistry, type AppRegistry, type WidgetRegistry } from "@/core/registry";
import { SettingsService } from "@/core/settings";
import { LocalStorageDriver, StorageService, type DocumentSpec, type StorageDriver } from "@/core/storage";
import { InventoryService } from "@/core/inventory";
import { WalletService } from "@/core/wallet";
import type {
  AppManifest,
  GameBridge,
  GameToOSEventMap,
  InventoryErrorCode,
  NotifyInput,
  OSEventMap,
  OSMode,
  Rect,
  TabletState,
  Unsubscribe,
  WalletResult,
  WidgetManifest,
} from "@/core/types";
import { WindowManager } from "@/core/window-manager";
import { debounce } from "@/utils/debounce";
import { AppService } from "./AppService";
import { createShellStore, type ShellStore } from "./shell";

export interface KernelInfo {
  name: string;
  version: string;
}

export interface KernelOptions {
  mode: OSMode;
  bridge: GameBridge;
  /** Pilote de stockage (défaut : localStorage, espace "vos-<mode>"). */
  storage?: StorageDriver;
  apps?: AppManifest[];
  widgets?: WidgetManifest[];
  sound?: SoundPlayer;
  info?: KernelInfo;
  /** Solde d'un portefeuille neuf (défaut : `WALLET_INITIAL_BALANCE`). */
  initialBalance?: number;
  /** Contenu d'un inventaire neuf (défaut : `INVENTORY_INITIAL`). */
  initialInventory?: Array<{ itemId: string; quantity: number }>;
}

export type KernelStatus = "idle" | "booting" | "ready" | "error";

interface WindowsDocument {
  bounds: Record<string, Rect>;
}
const WINDOWS_DOCUMENT: DocumentSpec<WindowsDocument> = {
  key: STORAGE_KEYS.windows,
  version: 1,
  defaults: () => ({ bounds: {} }),
};

/**
 * Noyau de l'OS : instancie et relie les services. Aucune dépendance à React
 * ni à Babylon.js. Une instance = un OS (plusieurs OS peuvent coexister).
 */
export class Kernel {
  readonly mode: OSMode;
  readonly info: KernelInfo;
  readonly bridge: GameBridge;
  readonly events: EventBus<OSEventMap>;
  readonly storage: StorageService;
  readonly settings: SettingsService;
  readonly registry: AppRegistry;
  readonly widgets: WidgetRegistry;
  readonly permissions: PermissionService;
  readonly display: DisplayService;
  readonly windows: WindowManager;
  readonly apps: AppService;
  readonly desktop: DesktopService;
  readonly notifications: NotificationService;
  readonly wallet: WalletService;
  readonly inventory: InventoryService;
  readonly shell: ShellStore;
  readonly status: StoreApi<{ status: KernelStatus; error: string | null }>;

  private windowBounds: Record<string, Rect> = {};
  private readonly saveWindowBounds = debounce(
    () => this.storage.writeDocument(WINDOWS_DOCUMENT, { bounds: this.windowBounds }),
    300,
  );
  private loading: Promise<void> | null = null;
  private subscriptions: Unsubscribe[] = [];
  private attached = false;

  constructor(options: KernelOptions) {
    this.mode = options.mode;
    this.info = options.info ?? { name: "PDA OS", version: "0.1.0" };
    this.bridge = options.bridge;
    this.status = createStore(() => ({ status: "idle" as KernelStatus, error: null as string | null }));
    this.events = new EventBus<OSEventMap>();
    this.storage = new StorageService(options.storage ?? new LocalStorageDriver(`vos-${options.mode}`));
    this.settings = new SettingsService(this.storage, this.events);
    this.registry = createAppRegistry();
    this.widgets = createWidgetRegistry();
    this.permissions = new PermissionService();
    this.display = new DisplayService(this.bridge.getTabletState());
    this.shell = createShellStore();
    this.windows = new WindowManager({
      recall: (key) => this.windowBounds[key],
      remember: (key, bounds) => {
        this.windowBounds = { ...this.windowBounds, [key]: bounds };
        this.saveWindowBounds();
      },
    });
    this.apps = new AppService({
      registry: this.registry,
      windows: this.windows,
      events: this.events,
      bridge: this.bridge,
      mode: this.mode,
    });
    this.desktop = new DesktopService({
      storage: this.storage,
      apps: this.registry,
      widgets: this.widgets,
      events: this.events,
      mode: this.mode,
    });
    this.notifications = new NotificationService({
      storage: this.storage,
      events: this.events,
      settings: this.settings,
      sound: options.sound ?? new WebAudioSoundPlayer(),
      isVisible: () => this.display.isVisible(),
      onHiddenNotification: (item) =>
        this.bridge.send("notification:hud", { id: item.id, title: item.title, message: item.message, type: item.type }),
    });

    this.wallet = new WalletService({ storage: this.storage, events: this.events, initialBalance: options.initialBalance });
    this.inventory = new InventoryService({ storage: this.storage, events: this.events, initial: options.initialInventory });

    if (options.apps) this.registry.register(...options.apps);
    if (options.widgets) this.widgets.register(...options.widgets);
  }

  /** Charge les données persistées (une seule fois) puis branche les services. */
  async start(): Promise<void> {
    if (!this.loading) {
      this.status.setState({ status: "booting" });
      this.loading = this.load();
    }
    try {
      await this.loading;
    } catch (error) {
      this.status.setState({ status: "error", error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
    this.attach();
    this.status.setState({ status: "ready", error: null });
  }

  /** Débranche les services (réversible : `start()` peut être rappelé). */
  stop(): void {
    if (!this.attached) return;
    this.attached = false;
    this.subscriptions.splice(0).forEach((unsubscribe) => unsubscribe());
    this.saveWindowBounds.flush();
    this.desktop.flush();
    this.notifications.flush();
    this.bridge.disconnect();
    this.events.emit("game:disconnected", { kind: this.bridge.kind });
    setNotifySink(null);
  }

  notify(input: NotifyInput): string {
    return this.notifications.send(input);
  }

  /** Dimensions réelles du conteneur (et échelle CSS éventuelle appliquée par l'hôte). */
  setViewport(width: number, height: number, scale = 1): void {
    if (!this.display.setViewport(width, height, scale)) return;
    const viewport = this.display.viewport;
    const rect: Rect = { x: 0, y: 0, width: viewport.width, height: viewport.height };
    this.windows.setViewport(rect, getWorkArea(viewport), viewport.layout.breakpoint === "compact");
    this.events.emit("system:viewport-changed", {
      width: viewport.width,
      height: viewport.height,
      breakpoint: viewport.layout.breakpoint,
    });
  }

  /** Demande au jeu de changer l'état de la tablette (ex. "Ranger la tablette"). */
  requestTabletState(state: TabletState): void {
    this.bridge.send("tablet:request", { state });
  }

  private async load(): Promise<void> {
    await this.storage.hydrate();
    this.settings.load();
    this.windowBounds = this.storage.readDocument(WINDOWS_DOCUMENT).bounds;
    this.syncPermissions();
    this.desktop.load();
    this.notifications.load();
    this.wallet.load();
    this.inventory.load();
  }

  private attach(): void {
    if (this.attached) return;
    this.attached = true;
    const subs = this.subscriptions;

    // Jeu → OS
    subs.push(
      this.bridge.onAny((type, payload) => {
        this.events.emitDynamic(`game:${type}`, payload);
        this.handleGameEvent(type, payload);
      }),
    );
    this.applyTabletState(this.bridge.getTabletState());
    void this.bridge
      .connect()
      .then(() => {
        this.events.emit("game:connected", { kind: this.bridge.kind });
        this.bridge.send("wallet:changed", { balance: this.wallet.balance, transaction: null });
        this.bridge.send("inventory:changed", { items: this.inventory.entries, change: null });
      })
      .catch((error) => console.error("[Kernel] Connexion au GameBridge impossible", error));

    // Fermeture des applications et focus
    subs.push(
      this.windows.store.subscribe((state, previous) => {
        Object.values(previous.windows).forEach((win) => {
          if (!state.windows[win.id]) {
            this.events.emit("app:closed", { appId: win.ownerId, windowId: win.id });
            this.bridge.send("app:closed", { appId: win.ownerId, windowId: win.id });
          }
        });
        if (state.focusedId !== previous.focusedId) this.events.emit("window:focused", { windowId: state.focusedId });
      }),
    );

    // Applications ajoutées à chaud
    subs.push(
      this.registry.store.subscribe(() => {
        this.syncPermissions();
        this.desktop.reconcile();
      }),
      this.widgets.store.subscribe(() => this.syncPermissions()),
    );

    // Portefeuille → jeu : chaque opération (le solde initial part à la connexion).
    subs.push(
      this.events.on("wallet:changed", ({ balance, transaction }) => this.bridge.send("wallet:changed", { balance, transaction })),
    );

    // Inventaire → jeu : chaque changement et chaque objet utilisé (le contenu initial part à la connexion).
    // Jeu → inventaire : les lieux où se trouve le joueur (ex. au bord de l'oasis pour la gourde filtrante).
    subs.push(
      this.events.on("game:world:changed", ({ key, value }) => {
        if (key === "player.places" && Array.isArray(value)) this.inventory.setPlaces(value.filter((v): v is string => typeof v === "string"));
      }),
      this.events.on("inventory:changed", ({ entries, change }) => this.bridge.send("inventory:changed", { items: entries, change })),
      this.events.on("inventory:used", (used) => this.bridge.send("inventory:used", used)),
    );

    setNotifySink((input) => this.notifications.send(input));
    this.events.emit("system:ready", { mode: this.mode });
  }

  private handleGameEvent(type: keyof GameToOSEventMap, payload: GameToOSEventMap[keyof GameToOSEventMap]) {
    if (type === "tablet:state") {
      this.applyTabletState((payload as GameToOSEventMap["tablet:state"]).state);
    } else if (type === "notification") {
      const data = payload as GameToOSEventMap["notification"];
      this.notifications.send({ ...data, source: "game" });
    } else if (type === "wallet:credit" || type === "wallet:debit" || type === "wallet:set") {
      this.handleWalletRequest(type, payload as GameToOSEventMap[typeof type]);
    } else if (type === "wallet:sync") {
      this.bridge.send("wallet:changed", { balance: this.wallet.balance, transaction: null });
    } else if (type.startsWith("inventory:")) {
      this.handleInventoryRequest(type, payload);
    }
  }

  /** Demandes du jeu sur l'inventaire ; la réponse `inventory:result` reprend leur `requestId`. */
  private handleInventoryRequest(type: keyof GameToOSEventMap, payload: GameToOSEventMap[keyof GameToOSEventMap]) {
    if (type === "inventory:sync") {
      this.bridge.send("inventory:changed", { items: this.inventory.entries, change: null });
      return;
    }
    const reply = (requestId: string | undefined, itemId: string, result: { ok: boolean; quantity: number; error?: InventoryErrorCode; message?: string }) =>
      this.bridge.send(
        "inventory:result",
        result.ok
          ? { requestId: requestId ?? null, ok: true, itemId, quantity: result.quantity }
          : {
              requestId: requestId ?? null,
              ok: false,
              itemId,
              quantity: result.quantity,
              error: result.error,
              message: result.message,
            },
      );
    const operation = { source: "game" };
    if (type === "inventory:define") {
      const { item, requestId } = payload as GameToOSEventMap["inventory:define"];
      const ok = this.inventory.define(item);
      reply(requestId, item?.id ?? "", ok ? { ok, quantity: this.inventory.count(item.id) } : { ok, quantity: 0, error: "unknown-item", message: "Définition d'objet invalide." });
    } else if (type === "inventory:use") {
      const { itemId, actionId, requestId } = payload as GameToOSEventMap["inventory:use"];
      reply(requestId, itemId, this.inventory.use(itemId, actionId, operation));
    } else if (type === "inventory:set") {
      const { itemId, quantity, reason, requestId } = payload as GameToOSEventMap["inventory:set"];
      reply(requestId, itemId, this.inventory.set(itemId, quantity, { ...operation, reason }));
    } else if (type === "inventory:add" || type === "inventory:remove") {
      const { itemId, quantity = 1, reason, requestId } = payload as GameToOSEventMap["inventory:add"];
      const result =
        type === "inventory:add"
          ? this.inventory.add(itemId, quantity, { ...operation, reason })
          : this.inventory.remove(itemId, quantity, { ...operation, reason });
      reply(requestId, itemId, result);
    }
  }

  /** Demandes du jeu sur le portefeuille ; la réponse `wallet:result` reprend leur `requestId`. */
  private handleWalletRequest(
    type: "wallet:credit" | "wallet:debit" | "wallet:set",
    request: GameToOSEventMap["wallet:credit"] | GameToOSEventMap["wallet:set"],
  ) {
    const operation = { reason: request.reason, source: "game" };
    let result: WalletResult;
    if (type === "wallet:set") result = this.wallet.set((request as GameToOSEventMap["wallet:set"]).balance, operation);
    else {
      const amount = (request as GameToOSEventMap["wallet:credit"]).amount;
      result = type === "wallet:credit" ? this.wallet.credit(amount, operation) : this.wallet.debit(amount, operation);
    }
    this.bridge.send(
      "wallet:result",
      result.ok
        ? { requestId: request.requestId ?? null, ok: true, balance: result.balance }
        : { requestId: request.requestId ?? null, ok: false, balance: result.balance, error: result.error, message: result.message },
    );
  }

  private applyTabletState(state: TabletState) {
    const previous = this.display.setTabletState(state);
    if (previous !== state) this.events.emit("tablet:state-changed", { state, previous });
    if (state === "CLOSED") this.shell.setState({ startMenuOpen: false, notificationCenterOpen: false, contextMenu: null });
  }

  private syncPermissions() {
    this.registry.list().forEach((app) => this.permissions.setDeclared(app.id, app.permissions));
    this.widgets.list().forEach((widget) => this.permissions.setDeclared(`widget:${widget.id}`, widget.permissions));
  }
}

export function createKernel(options: KernelOptions): Kernel {
  return new Kernel(options);
}
