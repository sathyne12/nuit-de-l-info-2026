import type { IconComponent, Rect, Size } from "./common";

export type WindowMode = "normal" | "minimized" | "maximized" | "fullscreen";
export type SnapZone = "left" | "right" | "top-left" | "top-right" | "bottom-left" | "bottom-right";
export type WindowFrameStyle = "default" | "none";
export type WindowPosition = "center" | "cascade" | { x: number; y: number };

/** Options de fenêtre déclarées dans les manifestes (toutes optionnelles). */
export interface WindowOptions {
  width?: number;
  height?: number;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  resizable?: boolean;
  maximizable?: boolean;
  minimizable?: boolean;
  closable?: boolean;
  frame?: WindowFrameStyle;
  position?: WindowPosition;
  /** État initial de la fenêtre. */
  startState?: "normal" | "maximized" | "fullscreen";
  alwaysOnTop?: boolean;
  /** Mémorise la dernière position/taille entre deux ouvertures (défaut : true). */
  rememberBounds?: boolean;
}

export interface WindowState {
  id: string;
  /** Identifiant libre du propriétaire (l'id d'application pour les apps). */
  ownerId: string;
  title: string;
  icon: IconComponent | null;
  /** Rectangle "normal" (hors maximisation / snap), relatif au conteneur de l'OS. */
  bounds: Rect;
  mode: WindowMode;
  /** Mode à restaurer après une minimisation. */
  restoreMode: Exclude<WindowMode, "minimized">;
  snap: SnapZone | null;
  alwaysOnTop: boolean;
  modalOf: string | null;
  frame: WindowFrameStyle;
  resizable: boolean;
  maximizable: boolean;
  minimizable: boolean;
  closable: boolean;
  minSize: Size;
  maxSize: Size | null;
  /** Clé utilisée pour mémoriser la géométrie (null = pas de mémorisation). */
  persistKey: string | null;
  args: unknown;
  createdAt: number;
}

export interface OpenWindowRequest {
  ownerId: string;
  title: string;
  icon?: IconComponent | null;
  options?: WindowOptions;
  args?: unknown;
  modalOf?: string | null;
  persistKey?: string | null;
}
