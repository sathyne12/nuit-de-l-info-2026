import { createStore, type StoreApi } from "zustand/vanilla";
import { DEFAULT_WIDGETS, STORAGE_KEYS } from "@/config/defaults";
import type { EventBus } from "@/core/events";
import type { AppRegistry, WidgetRegistry } from "@/core/registry";
import type { DocumentSpec, StorageService } from "@/core/storage";
import type { GridPosition, GridSize, OSEventMap, OSMode, WidgetConfig, WidgetInstance } from "@/core/types";
import { debounce } from "@/utils/debounce";
import { createId } from "@/utils/id";
import { clamp } from "@/utils/math";

/**
 * Disposition de l'utilisateur. On distingue :
 * - les applications installées (registre),
 * - les raccourcis du bureau (`shortcuts`),
 * - les applications épinglées à la barre des tâches (`pinned`).
 */
export interface DesktopLayout {
  shortcuts: string[];
  iconPositions: Record<string, GridPosition>;
  pinned: string[];
  widgets: WidgetInstance[];
  /** Applications déjà vues : les nouvelles reçoivent les valeurs par défaut de leur manifeste. */
  knownApps: string[];
  widgetsInitialized: boolean;
}

const emptyLayout = (): DesktopLayout => ({
  shortcuts: [],
  iconPositions: {},
  pinned: [],
  widgets: [],
  knownApps: [],
  widgetsInitialized: false,
});

export const DESKTOP_DOCUMENT: DocumentSpec<DesktopLayout> = {
  key: STORAGE_KEYS.desktop,
  version: 1,
  defaults: emptyLayout,
};

export interface DesktopServiceDeps {
  storage: StorageService;
  apps: AppRegistry;
  widgets: WidgetRegistry;
  events: EventBus<OSEventMap>;
  mode: OSMode;
}

export class DesktopService {
  readonly store: StoreApi<DesktopLayout>;
  private readonly persist = debounce(() => this.deps.storage.writeDocument(DESKTOP_DOCUMENT, this.layout), 250);

  constructor(private readonly deps: DesktopServiceDeps) {
    this.store = createStore<DesktopLayout>(emptyLayout);
  }

  get layout(): DesktopLayout {
    return this.store.getState();
  }

  load(): void {
    this.store.setState(this.deps.storage.readDocument(DESKTOP_DOCUMENT), true);
    this.reconcile();
  }

  /** Applique les valeurs par défaut des manifestes aux applications/widgets nouvellement installés. */
  reconcile(): void {
    const { apps, widgets, mode } = this.deps;
    const layout = this.layout;
    const known = new Set(layout.knownApps);
    const shortcuts = [...layout.shortcuts];
    const pinned = [...layout.pinned];
    let changed = false;
    for (const app of apps.list(mode)) {
      if (known.has(app.id)) continue;
      known.add(app.id);
      changed = true;
      if (app.showOnDesktop && !shortcuts.includes(app.id)) shortcuts.push(app.id);
      if (app.pinnedToTaskbar && !pinned.includes(app.id)) pinned.push(app.id);
    }
    let widgetInstances = layout.widgets;
    if (!layout.widgetsInitialized) {
      changed = true;
      widgetInstances = DEFAULT_WIDGETS.filter((entry) => widgets.isAvailable(entry.widgetId, mode)).map((entry) =>
        this.createInstance(entry.widgetId, entry.position ?? null, entry.size, entry.config),
      );
    }
    if (!changed) return;
    this.update({ knownApps: [...known], shortcuts, pinned, widgets: widgetInstances, widgetsInitialized: true });
  }

  reset(): void {
    this.store.setState(emptyLayout(), true);
    this.reconcile();
    this.persist.flush();
    this.deps.events.emit("system:layout-reset");
  }

  flush(): void {
    this.persist.flush();
  }

  // ----- Raccourcis ---------------------------------------------------------------

  hasShortcut(appId: string): boolean {
    return this.layout.shortcuts.includes(appId);
  }

  addShortcut(appId: string, position?: GridPosition): void {
    if (!this.deps.apps.has(appId) || this.hasShortcut(appId)) return;
    this.update({
      shortcuts: [...this.layout.shortcuts, appId],
      iconPositions: position ? { ...this.layout.iconPositions, [appId]: position } : this.layout.iconPositions,
    });
  }

  removeShortcut(appId: string): void {
    const { [appId]: _removed, ...iconPositions } = this.layout.iconPositions;
    this.update({ shortcuts: this.layout.shortcuts.filter((id) => id !== appId), iconPositions });
  }

  moveIcon(appId: string, position: GridPosition): void {
    this.update({ iconPositions: { ...this.layout.iconPositions, [appId]: position } });
  }

  /** Réorganise automatiquement les icônes (oublie les positions manuelles). */
  arrangeIcons(): void {
    this.update({ iconPositions: {} });
  }

  // ----- Barre des tâches -------------------------------------------------------------

  isPinned(appId: string): boolean {
    return this.layout.pinned.includes(appId);
  }

  pin(appId: string): void {
    if (this.deps.apps.has(appId) && !this.isPinned(appId)) this.update({ pinned: [...this.layout.pinned, appId] });
  }

  unpin(appId: string): void {
    this.update({ pinned: this.layout.pinned.filter((id) => id !== appId) });
  }

  // ----- Widgets -------------------------------------------------------------------------

  addWidget(widgetId: string, position: GridPosition | null = null): string | null {
    const def = this.deps.widgets.get(widgetId);
    if (!def || !this.deps.widgets.isAvailable(widgetId, this.deps.mode)) return null;
    if (def.singleton && this.layout.widgets.some((widget) => widget.widgetId === widgetId)) return null;
    const instance = this.createInstance(widgetId, position);
    this.update({ widgets: [...this.layout.widgets, instance] });
    return instance.instanceId;
  }

  removeWidget(instanceId: string): void {
    this.update({ widgets: this.layout.widgets.filter((widget) => widget.instanceId !== instanceId) });
  }

  moveWidget(instanceId: string, position: GridPosition): void {
    this.patchWidget(instanceId, () => ({ position }));
  }

  resizeWidget(instanceId: string, size: GridSize): void {
    this.patchWidget(instanceId, (widget) => {
      const def = this.deps.widgets.get(widget.widgetId);
      if (!def?.resizable) return {};
      return {
        size: {
          columns: clamp(Math.round(size.columns), def.minSize.columns, def.maxSize.columns),
          rows: clamp(Math.round(size.rows), def.minSize.rows, def.maxSize.rows),
        },
      };
    });
  }

  updateWidgetConfig(instanceId: string, patch: WidgetConfig): void {
    this.patchWidget(instanceId, (widget) => ({ config: { ...widget.config, ...patch } }));
  }

  private createInstance(
    widgetId: string,
    position: GridPosition | null,
    size?: GridSize,
    config?: WidgetConfig,
  ): WidgetInstance {
    const def = this.deps.widgets.get(widgetId);
    return {
      instanceId: createId("wdg"),
      widgetId,
      position,
      size: size ?? def?.defaultSize ?? { columns: 1, rows: 1 },
      config: { ...(def?.defaultConfig ?? {}), ...(config ?? {}) },
    };
  }

  private patchWidget(instanceId: string, patch: (widget: WidgetInstance) => Partial<WidgetInstance>): void {
    this.update({
      widgets: this.layout.widgets.map((widget) =>
        widget.instanceId === instanceId ? { ...widget, ...patch(widget) } : widget,
      ),
    });
  }

  private update(patch: Partial<DesktopLayout>): void {
    this.store.setState(patch);
    this.persist();
  }
}
