import type { EventBus } from "@/core/events";
import type { AppRegistry } from "@/core/registry";
import type { WindowManager } from "@/core/window-manager";
import type { AppDefinition, GameBridge, OSEventMap, OSMode, WindowState } from "@/core/types";

export interface OpenAppOptions {
  /** Arguments transmis à l'application (`useWindow().args`). */
  args?: unknown;
  /** Ouvre la fenêtre comme modale d'une autre fenêtre. */
  modalOf?: string;
}

/** Fait le lien entre le registre d'applications et le gestionnaire de fenêtres. */
export class AppService {
  constructor(
    private readonly deps: {
      registry: AppRegistry;
      windows: WindowManager;
      events: EventBus<OSEventMap>;
      bridge: GameBridge;
      mode: OSMode;
    },
  ) {}

  get(appId: string): AppDefinition | undefined {
    const app = this.deps.registry.get(appId);
    return app && this.deps.registry.isAvailable(appId, this.deps.mode) ? app : undefined;
  }

  /**
   * Ouvre une application. Une application `singleton` déjà ouverte est simplement
   * mise au premier plan. Retourne l'id de la fenêtre, ou null si l'app est introuvable.
   */
  open(appId: string, options: OpenAppOptions = {}): string | null {
    const app = this.get(appId);
    if (!app) {
      console.warn(`[Apps] Application inconnue ou indisponible dans ce mode : "${appId}"`);
      return null;
    }
    const existing = this.windowsOf(appId);
    if (app.singleton && existing.length > 0) {
      const target = existing[existing.length - 1]!;
      if (options.args !== undefined) this.deps.windows.setArgs(target.id, options.args);
      this.deps.windows.focus(target.id);
      return target.id;
    }
    const windowId = this.deps.windows.open({
      ownerId: app.id,
      title: app.name,
      icon: app.icon,
      options: app.window,
      args: options.args,
      modalOf: options.modalOf ?? null,
      persistKey: app.id,
    });
    this.deps.events.emit("app:opened", { appId, windowId });
    this.deps.bridge.send("app:opened", { appId, windowId });
    return windowId;
  }

  /** Ferme une fenêtre (id de fenêtre) ou toutes les fenêtres d'une application (id d'app). */
  close(target: string): void {
    const { windows } = this.deps;
    if (windows.get(target)) {
      windows.close(target);
      return;
    }
    this.windowsOf(target).forEach((win) => windows.close(win.id));
  }

  windowsOf(appId: string): WindowState[] {
    return this.deps.windows.byOwner(appId);
  }

  isRunning(appId: string): boolean {
    return this.windowsOf(appId).length > 0;
  }

  /**
   * Comportement d'un bouton de barre des tâches : ouvre l'app, ou bascule
   * sa fenêtre la plus haute entre premier plan et minimisée.
   */
  activate(appId: string): void {
    const { windows } = this.deps;
    const list = this.windowsOf(appId);
    if (list.length === 0) {
      this.open(appId);
      return;
    }
    const stack = windows.getStackOrder();
    const top = [...list].sort((a, b) => stack.indexOf(b.id) - stack.indexOf(a.id))[0]!;
    if (windows.state.focusedId === top.id && top.mode !== "minimized") windows.minimize(top.id);
    else windows.focus(top.id);
  }
}
