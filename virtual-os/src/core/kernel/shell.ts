import { createStore, type StoreApi } from "zustand/vanilla";
import type { IconComponent, Point, Rect } from "@/core/types";

export type MenuItem =
  | {
      type?: "item";
      id: string;
      label: string;
      icon?: IconComponent;
      shortcut?: string;
      disabled?: boolean;
      checked?: boolean;
      danger?: boolean;
      onSelect: () => void;
    }
  | { type: "separator"; id: string };

export interface ContextMenuState {
  /** Position relative au conteneur de l'OS. */
  position: Point;
  items: MenuItem[];
  /** Identifie l'élément ciblé (pour l'accessibilité / le style). */
  target?: string;
}

/** Application tirée depuis le menu Démarrer vers le bureau. */
export interface AppDragState {
  appId: string;
  /** Position du pointeur, relative au conteneur de l'OS. */
  point: Point;
  /** Le pointeur survole-t-il le bureau (et pas une fenêtre ni la barre des tâches) ? */
  overDesktop: boolean;
}

/** État de l'interface système (menus, panneaux, interactions en cours). */
export interface ShellState {
  startMenuOpen: boolean;
  notificationCenterOpen: boolean;
  widgetLibraryOpen: boolean;
  configuringWidget: string | null;
  contextMenu: ContextMenuState | null;
  /** Aperçu de la zone d'ancrage pendant un déplacement de fenêtre. */
  snapPreview: Rect | null;
  /** Déplacement / redimensionnement en cours (désactive les iframes). */
  interacting: boolean;
  appDrag: AppDragState | null;
}

export type ShellStore = StoreApi<ShellState>;

export function createShellStore(): ShellStore {
  return createStore<ShellState>(() => ({
    startMenuOpen: false,
    notificationCenterOpen: false,
    widgetLibraryOpen: false,
    configuringWidget: null,
    contextMenu: null,
    snapPreview: null,
    interacting: false,
    appDrag: null,
  }));
}

/** Ferme tous les panneaux flottants. */
export function closeOverlays(shell: ShellStore): void {
  shell.setState({
    startMenuOpen: false,
    notificationCenterOpen: false,
    contextMenu: null,
  });
}

export function togglePanel(shell: ShellStore, panel: "startMenuOpen" | "notificationCenterOpen"): void {
  const open = !shell.getState()[panel];
  shell.setState({ startMenuOpen: false, notificationCenterOpen: false, contextMenu: null, [panel]: open });
}
