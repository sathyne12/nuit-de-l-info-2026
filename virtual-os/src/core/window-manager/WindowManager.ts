import { createStore, type StoreApi } from "zustand/vanilla";
import { LAYOUT } from "@/config/layout";
import type { OpenWindowRequest, Rect, Size, SnapZone, WindowMode, WindowState } from "@/core/types";
import { createId } from "@/utils/id";
import { centerIn, clampBounds, containBounds, fitSize, fitToArea, getDisplayRect, type DisplayContext } from "./geometry";

export interface WindowManagerState {
  windows: Record<string, WindowState>;
  /** Ordre d'empilement, du fond vers le premier plan. */
  order: string[];
  focusedId: string | null;
  workArea: Rect;
  viewport: Rect;
  compact: boolean;
}

export interface WindowManagerOptions {
  /** Restitue la dernière géométrie mémorisée pour une clé. */
  recall?: (key: string) => Rect | undefined;
  /** Mémorise la géométrie d'une fenêtre (fermeture, déplacement). */
  remember?: (key: string, bounds: Rect) => void;
}

const DEFAULT_SIZE: Size = { width: 760, height: 500 };
const DEFAULT_MIN: Size = { width: 260, height: 180 };

/**
 * Gestionnaire de fenêtres centralisé, totalement indépendant des applications :
 * il ne manipule que des fenêtres identifiées par un `ownerId` opaque.
 */
export class WindowManager {
  readonly store: StoreApi<WindowManagerState>;

  constructor(private readonly options: WindowManagerOptions = {}) {
    const viewport = { x: 0, y: 0, width: 1280, height: 800 };
    this.store = createStore<WindowManagerState>(() => ({
      windows: {},
      order: [],
      focusedId: null,
      workArea: { ...viewport, height: 752 },
      viewport,
      compact: false,
    }));
  }

  // ----- Lecture --------------------------------------------------------------

  get state(): WindowManagerState {
    return this.store.getState();
  }

  get(id: string): WindowState | undefined {
    return this.state.windows[id];
  }

  list(): WindowState[] {
    const { windows, order } = this.state;
    return order.map((id) => windows[id]).filter((win): win is WindowState => Boolean(win));
  }

  byOwner(ownerId: string): WindowState[] {
    return this.list().filter((win) => win.ownerId === ownerId);
  }

  get displayContext(): DisplayContext {
    const { workArea, viewport, compact } = this.state;
    return { workArea, viewport, compact };
  }

  getDisplayRect(id: string): Rect | null {
    const win = this.get(id);
    return win ? getDisplayRect(win, this.displayContext) : null;
  }

  /** Une fenêtre est masquée si elle ou l'un de ses parents modaux est minimisé. */
  isHidden(id: string): boolean {
    let win = this.get(id);
    while (win) {
      if (win.mode === "minimized") return true;
      win = win.modalOf ? this.get(win.modalOf) : undefined;
    }
    return false;
  }

  /** Ordre de rendu final (couches : normales, puis "toujours au-dessus"). */
  getStackOrder(): string[] {
    const { order } = this.state;
    const onTop = (id: string): boolean => {
      let win = this.get(id);
      while (win) {
        if (win.alwaysOnTop) return true;
        win = win.modalOf ? this.get(win.modalOf) : undefined;
      }
      return false;
    };
    return [...order.filter((id) => !onTop(id)), ...order.filter(onTop)];
  }

  getModalChild(id: string): WindowState | undefined {
    return this.list().find((win) => win.modalOf === id);
  }

  // ----- Cycle de vie -------------------------------------------------------------

  open(request: OpenWindowRequest): string {
    const opts = request.options ?? {};
    const { workArea, order } = this.state;
    const id = createId("win");
    const minSize: Size = { width: opts.minWidth ?? DEFAULT_MIN.width, height: opts.minHeight ?? DEFAULT_MIN.height };
    const maxSize: Size | null =
      opts.maxWidth || opts.maxHeight
        ? { width: opts.maxWidth ?? Number.POSITIVE_INFINITY, height: opts.maxHeight ?? Number.POSITIVE_INFINITY }
        : null;
    const persistKey = opts.rememberBounds === false ? null : (request.persistKey ?? null);
    const remembered = persistKey ? this.options.recall?.(persistKey) : undefined;

    let bounds: Rect;
    if (remembered) {
      const sameKeyOpen = this.list().filter((win) => win.persistKey === persistKey).length;
      const offset = sameKeyOpen * LAYOUT.cascadeStep;
      bounds = { ...remembered, x: remembered.x + offset, y: remembered.y + offset };
    } else {
      const size = fitSize(
        { width: opts.width ?? DEFAULT_SIZE.width, height: opts.height ?? DEFAULT_SIZE.height },
        minSize,
        maxSize,
        workArea,
      );
      const position = opts.position ?? "cascade";
      if (typeof position === "object") {
        bounds = { ...size, ...position };
      } else {
        const center = centerIn(size, workArea);
        const step = position === "cascade" ? (order.length % 6) * LAYOUT.cascadeStep : 0;
        const origin = position === "cascade" ? -LAYOUT.cascadeStep * 2 : 0;
        bounds = { ...size, x: center.x + origin + step, y: center.y + origin + step };
      }
    }
    // À l'ouverture, la fenêtre doit être entièrement visible (une position mémorisée
    // peut provenir d'un autre écran ou d'un glisser partiellement hors champ).
    bounds = containBounds(clampBounds(bounds, workArea, minSize, maxSize), workArea);

    const startMode: Exclude<WindowMode, "minimized"> =
      opts.startState === "maximized" ? "maximized" : opts.startState === "fullscreen" ? "fullscreen" : "normal";
    const tooSmall = minSize.width > workArea.width || minSize.height > workArea.height;
    const mode: Exclude<WindowMode, "minimized"> = tooSmall && startMode === "normal" ? "maximized" : startMode;

    const win: WindowState = {
      id,
      ownerId: request.ownerId,
      title: request.title,
      icon: request.icon ?? null,
      bounds,
      mode,
      restoreMode: mode,
      snap: null,
      alwaysOnTop: opts.alwaysOnTop ?? false,
      modalOf: request.modalOf && this.get(request.modalOf) ? request.modalOf : null,
      frame: opts.frame ?? "default",
      resizable: opts.resizable ?? true,
      maximizable: opts.maximizable ?? true,
      minimizable: opts.minimizable ?? true,
      closable: opts.closable ?? true,
      minSize,
      maxSize,
      persistKey,
      args: request.args,
      createdAt: Date.now(),
    };
    if (win.modalOf) {
      // Une fenêtre modale se centre sur son parent.
      const parent = this.getDisplayRect(win.modalOf);
      if (parent) win.bounds = clampBounds({ ...bounds, ...centerIn(bounds, parent) }, workArea, minSize, maxSize);
      win.minimizable = false;
    }

    this.store.setState((state) => ({
      windows: { ...state.windows, [id]: win },
      order: [...state.order, id],
    }));
    this.focus(id);
    return id;
  }

  close(id: string): void {
    const win = this.get(id);
    if (!win) return;
    const toRemove = new Set<string>([id]);
    // Ferme récursivement les fenêtres modales enfants.
    let added = true;
    while (added) {
      added = false;
      for (const other of this.list()) {
        if (other.modalOf && toRemove.has(other.modalOf) && !toRemove.has(other.id)) {
          toRemove.add(other.id);
          added = true;
        }
      }
    }
    toRemove.forEach((removedId) => this.rememberBounds(removedId));
    this.store.setState((state) => {
      const windows = { ...state.windows };
      toRemove.forEach((removedId) => delete windows[removedId]);
      return { windows, order: state.order.filter((other) => !toRemove.has(other)) };
    });
    if (this.state.focusedId && toRemove.has(this.state.focusedId)) this.focusTopmost();
  }

  closeAll(): void {
    this.list().forEach((win) => this.close(win.id));
  }

  focus(id: string): void {
    let target = this.get(id);
    if (!target) return;
    // Une fenêtre bloquée par une modale redirige le focus vers celle-ci.
    let modal = this.getModalChild(target.id);
    while (modal) {
      target = modal;
      modal = this.getModalChild(target.id);
    }
    const chain: string[] = [];
    let cursor: WindowState | undefined = target;
    while (cursor) {
      chain.unshift(cursor.id);
      cursor = cursor.modalOf ? this.get(cursor.modalOf) : undefined;
    }
    const focusId = target.id;
    this.store.setState((state) => {
      const windows = { ...state.windows };
      chain.forEach((chainId) => {
        const win = windows[chainId];
        if (win?.mode === "minimized") windows[chainId] = { ...win, mode: win.restoreMode };
      });
      return {
        windows,
        order: [...state.order.filter((other) => !chain.includes(other)), ...chain],
        focusedId: focusId,
      };
    });
  }

  /** Donne le focus à la fenêtre visible la plus haute (ou à aucune). */
  focusTopmost(): void {
    const stack = this.getStackOrder();
    const next = [...stack].reverse().find((id) => !this.isHidden(id));
    if (next) this.focus(next);
    else this.store.setState({ focusedId: null });
  }

  blur(): void {
    this.store.setState({ focusedId: null });
  }

  /** Passe à la fenêtre suivante (style Alt+Tab). */
  cycle(): void {
    const order = this.state.order.filter((id) => !this.get(id)?.modalOf);
    if (order.length < 2) {
      if (order[0]) this.focus(order[0]);
      return;
    }
    const first = order[0];
    if (first) this.focus(first);
  }

  // ----- États ------------------------------------------------------------------------

  minimize(id: string): void {
    const win = this.get(id);
    if (!win || !win.minimizable || win.mode === "minimized") return;
    this.patch(id, { mode: "minimized", restoreMode: win.mode });
    if (this.state.focusedId === id || this.isHidden(this.state.focusedId ?? "")) this.focusTopmost();
  }

  maximize(id: string): void {
    const win = this.get(id);
    if (!win || !win.maximizable) return;
    this.patch(id, { mode: "maximized", restoreMode: "maximized" });
    this.focus(id);
  }

  restore(id: string): void {
    const win = this.get(id);
    if (!win) return;
    if (win.mode === "minimized") {
      this.focus(id);
      return;
    }
    if (win.mode === "maximized" || win.mode === "fullscreen") {
      this.patch(id, { mode: "normal", restoreMode: "normal" });
    } else if (win.snap) {
      this.patch(id, { snap: null });
    }
    this.focus(id);
  }

  toggleMaximize(id: string): void {
    const win = this.get(id);
    if (!win) return;
    if (win.mode === "maximized") this.restore(id);
    else this.maximize(id);
  }

  setFullscreen(id: string, fullscreen: boolean): void {
    const win = this.get(id);
    if (!win) return;
    const mode: WindowMode = fullscreen ? "fullscreen" : "normal";
    this.patch(id, { mode, restoreMode: mode });
    this.focus(id);
  }

  snap(id: string, zone: SnapZone | null): void {
    const win = this.get(id);
    if (!win) return;
    if (zone && !win.resizable) return;
    this.patch(id, { snap: zone, mode: "normal", restoreMode: "normal" });
    this.focus(id);
  }

  setBounds(id: string, rect: Rect): void {
    const win = this.get(id);
    if (!win) return;
    const bounds = clampBounds(rect, this.state.workArea, win.minSize, win.maxSize);
    this.patch(id, { bounds, snap: null, mode: "normal", restoreMode: "normal" });
    this.rememberBounds(id);
  }

  move(id: string, x: number, y: number): void {
    const win = this.get(id);
    if (win) this.setBounds(id, { ...win.bounds, x, y });
  }

  resize(id: string, width: number, height: number): void {
    const win = this.get(id);
    if (win) this.setBounds(id, { ...win.bounds, width, height });
  }

  setAlwaysOnTop(id: string, alwaysOnTop: boolean): void {
    this.patch(id, { alwaysOnTop });
  }

  setTitle(id: string, title: string): void {
    this.patch(id, { title });
  }

  /** Remplace les arguments de lancement (réouverture d'une app singleton avec de nouveaux arguments). */
  setArgs(id: string, args: unknown): void {
    this.patch(id, { args });
  }

  /**
   * Appelé lorsque le conteneur change de taille : chaque fenêtre est
   * redimensionnée / repositionnée si nécessaire pour rester accessible.
   */
  setViewport(viewport: Rect, workArea: Rect, compact: boolean): void {
    this.store.setState((state) => {
      const windows: Record<string, WindowState> = {};
      const usable = workArea.width > 0 && workArea.height > 0;
      Object.values(state.windows).forEach((win) => {
        if (!usable) {
          windows[win.id] = win;
          return;
        }
        // La taille enregistrée est conservée (elle revient si l'écran s'agrandit) ;
        // seule la position est ramenée pour que la fenêtre, telle qu'affichée, tienne dans la zone.
        const shown = fitToArea(win.bounds, workArea);
        const inside = containBounds(shown, workArea);
        windows[win.id] = { ...win, bounds: { ...win.bounds, x: inside.x, y: inside.y } };
      });
      return { windows, viewport, workArea, compact };
    });
  }

  private patch(id: string, patch: Partial<WindowState>): void {
    this.store.setState((state) => {
      const win = state.windows[id];
      if (!win) return state;
      return { windows: { ...state.windows, [id]: { ...win, ...patch } } };
    });
  }

  private rememberBounds(id: string): void {
    const win = this.get(id);
    if (win?.persistKey) this.options.remember?.(win.persistKey, win.bounds);
  }
}
