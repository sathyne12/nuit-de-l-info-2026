import { createStore, type StoreApi } from "zustand/vanilla";
import { DEFAULT_SETTINGS, STORAGE_KEYS } from "@/config/defaults";
import type { EventBus } from "@/core/events";
import type { StorageService, DocumentSpec } from "@/core/storage";
import type { OSEventMap, SettingKey, SystemSettings } from "@/core/types";

export const SETTINGS_DOCUMENT: DocumentSpec<SystemSettings> = {
  key: STORAGE_KEYS.settings,
  version: 1,
  defaults: () => ({ ...DEFAULT_SETTINGS }),
};

export class SettingsService {
  readonly store: StoreApi<SystemSettings>;

  constructor(
    private readonly storage: StorageService,
    private readonly events: EventBus<OSEventMap>,
  ) {
    this.store = createStore<SystemSettings>(() => ({ ...DEFAULT_SETTINGS }));
  }

  /** Charge les paramètres persistés (après hydratation du stockage). */
  load(): void {
    this.store.setState(this.storage.readDocument(SETTINGS_DOCUMENT), true);
  }

  get all(): SystemSettings {
    return this.store.getState();
  }

  get<K extends SettingKey>(key: K): SystemSettings[K] {
    return this.store.getState()[key];
  }

  set<K extends SettingKey>(key: K, value: SystemSettings[K]): void {
    if (Object.is(this.get(key), value)) return;
    this.store.setState({ [key]: value } as Pick<SystemSettings, K>);
    this.storage.writeDocument(SETTINGS_DOCUMENT, this.all);
    this.events.emit("system:settings-changed", { key, value });
  }

  reset(): void {
    this.store.setState({ ...DEFAULT_SETTINGS }, true);
    this.storage.writeDocument(SETTINGS_DOCUMENT, this.all);
  }
}
