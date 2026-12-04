import { createStore, type StoreApi } from "zustand/vanilla";
import {
  NOTIFICATION_DEFAULT_DURATION,
  NOTIFICATION_HISTORY_LIMIT,
  STORAGE_KEYS,
} from "@/config/defaults";
import type { EventBus } from "@/core/events";
import type { SettingsService } from "@/core/settings";
import type { DocumentSpec, StorageService } from "@/core/storage";
import type { NotificationItem, NotifyInput, NotifyOptions, OSEventMap } from "@/core/types";
import { debounce } from "@/utils/debounce";
import { createId } from "@/utils/id";
import type { SoundPlayer } from "./sound";

export interface NotificationStoreState {
  /** Historique, du plus récent au plus ancien. */
  items: NotificationItem[];
  /** Notifications actuellement affichées en toast. */
  toasts: string[];
}

export interface NotificationGroup {
  key: string;
  source: string;
  items: NotificationItem[];
  unread: number;
}

type StoredNotification = Omit<NotificationItem, "actions">;

const HISTORY_DOCUMENT: DocumentSpec<StoredNotification[]> = {
  key: STORAGE_KEYS.notifications,
  version: 1,
  defaults: () => [],
  merge: (_defaults, stored) => (Array.isArray(stored) ? (stored as StoredNotification[]) : []),
};

const MAX_VISIBLE_TOASTS = 4;

export interface NotificationServiceDeps {
  storage: StorageService;
  events: EventBus<OSEventMap>;
  settings: SettingsService;
  sound: SoundPlayer;
  /** Appelé quand l'OS n'est pas visible (tablette rangée) : relais vers le HUD du jeu. */
  isVisible: () => boolean;
  onHiddenNotification?: (item: NotificationItem) => void;
}

export class NotificationService {
  readonly store: StoreApi<NotificationStoreState>;
  private readonly persist = debounce(() => this.save(), 400);

  constructor(private readonly deps: NotificationServiceDeps) {
    this.store = createStore<NotificationStoreState>(() => ({ items: [], toasts: [] }));
  }

  load(): void {
    const stored = this.deps.storage.readDocument(HISTORY_DOCUMENT);
    this.store.setState({ items: stored.map((item) => ({ ...item, actions: [] })), toasts: [] });
  }

  get items(): NotificationItem[] {
    return this.store.getState().items;
  }

  get unreadCount(): number {
    return this.items.filter((item) => !item.read).length;
  }

  send(input: NotifyInput, defaults: Partial<NotifyOptions> = {}): string {
    const options: NotifyOptions = typeof input === "string" ? { title: input } : input;
    const merged = { ...defaults, ...options };
    const source = merged.source ?? merged.appId ?? "system";
    const item: NotificationItem = {
      id: createId("ntf"),
      title: merged.title ?? "",
      message: merged.message ?? "",
      type: merged.type ?? "info",
      source,
      appId: merged.appId ?? null,
      group: merged.group ?? source,
      duration: merged.duration ?? NOTIFICATION_DEFAULT_DURATION,
      persistent: merged.persistent ?? false,
      actions: merged.actions ?? [],
      createdAt: Date.now(),
      read: false,
    };
    if (!item.title && !item.message) item.title = "Notification";

    const { doNotDisturb, notificationSound, notificationVolume } = this.deps.settings.all;
    this.store.setState((state) => {
      const items = [item, ...state.items].slice(0, NOTIFICATION_HISTORY_LIMIT);
      if (doNotDisturb) return { items };
      let toasts = [...state.toasts, item.id];
      if (toasts.length > MAX_VISIBLE_TOASTS) {
        const dropIndex = toasts.findIndex((id) => !items.find((other) => other.id === id)?.persistent);
        toasts = toasts.filter((_, index) => index !== (dropIndex === -1 ? 0 : dropIndex));
      }
      return { items, toasts };
    });

    if (!doNotDisturb && notificationSound && !merged.silent) {
      this.deps.sound.play(item.type, notificationVolume);
    }
    if (!this.deps.isVisible()) this.deps.onHiddenNotification?.(item);
    this.deps.events.emit("notification:created", { id: item.id, source });
    this.persist();
    return item.id;
  }

  /** Retire le toast (la notification reste dans l'historique). */
  dismissToast(id: string): void {
    this.store.setState((state) => ({ toasts: state.toasts.filter((other) => other !== id) }));
  }

  remove(id: string): void {
    this.store.setState((state) => ({
      items: state.items.filter((item) => item.id !== id),
      toasts: state.toasts.filter((other) => other !== id),
    }));
    this.persist();
  }

  /** Supprime tout l'historique, ou un seul groupe. */
  clear(group?: string): void {
    this.store.setState((state) => {
      const items = group ? state.items.filter((item) => item.group !== group) : [];
      const ids = new Set(items.map((item) => item.id));
      return { items, toasts: state.toasts.filter((id) => ids.has(id)) };
    });
    this.persist();
  }

  markRead(id: string): void {
    this.store.setState((state) => ({
      items: state.items.map((item) => (item.id === id && !item.read ? { ...item, read: true } : item)),
    }));
    this.persist();
  }

  markAllRead(): void {
    if (this.unreadCount === 0) return;
    this.store.setState((state) => ({ items: state.items.map((item) => (item.read ? item : { ...item, read: true })) }));
    this.persist();
  }

  flush(): void {
    this.persist.flush();
  }

  private save(): void {
    const stored: StoredNotification[] = this.items.map(({ actions: _actions, ...rest }) => rest);
    this.deps.storage.writeDocument(HISTORY_DOCUMENT, stored);
  }
}

/** Regroupe les notifications par clé de groupe, en conservant l'ordre chronologique. */
export function groupNotifications(items: NotificationItem[]): NotificationGroup[] {
  const groups = new Map<string, NotificationGroup>();
  for (const item of items) {
    let group = groups.get(item.group);
    if (!group) {
      group = { key: item.group, source: item.source, items: [], unread: 0 };
      groups.set(item.group, group);
    }
    group.items.push(item);
    if (!item.read) group.unread += 1;
  }
  return [...groups.values()];
}
