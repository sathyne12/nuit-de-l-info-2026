import { BREAKPOINTS, LAYOUT } from "@/config/layout";
import type { Rect, Size } from "@/core/types";

export type Breakpoint = "compact" | "medium" | "expanded" | "large";

export interface LayoutMetrics {
  breakpoint: Breakpoint;
  /** Facteur de densité appliqué aux espacements / typographies. */
  uiScale: number;
  taskbarHeight: number;
  iconCell: Size;
  gridPadding: number;
  orientation: "portrait" | "landscape";
}

export interface ViewportState extends Size {
  /** Échelle CSS appliquée par l'hôte (transform), pour convertir les coordonnées pointeur. */
  scale: number;
  layout: LayoutMetrics;
}

export function getBreakpoint(width: number, height: number): Breakpoint {
  if (width < BREAKPOINTS.compactWidth || height < BREAKPOINTS.compactHeight) return "compact";
  if (width < BREAKPOINTS.mediumWidth) return "medium";
  if (width < BREAKPOINTS.largeWidth) return "expanded";
  return "large";
}

/** Densité : on n'agrandit pas tout proportionnellement, seulement sur les très grandes surfaces. */
export function getUiScale(width: number, height: number): number {
  const shortSide = Math.min(width, height);
  if (shortSide >= 2000) return 1.5;
  if (shortSide >= 1400) return 1.25;
  return 1;
}

export function computeLayout(width: number, height: number): LayoutMetrics {
  const breakpoint = getBreakpoint(width, height);
  const uiScale = getUiScale(width, height);
  const compact = breakpoint === "compact";
  const cell = compact ? LAYOUT.compactIconCell : LAYOUT.iconCell;
  return {
    breakpoint,
    uiScale,
    taskbarHeight: Math.round((compact ? LAYOUT.compactTaskbarHeight : LAYOUT.taskbarHeight) * uiScale),
    iconCell: { width: Math.round(cell.width * uiScale), height: Math.round(cell.height * uiScale) },
    gridPadding: Math.round(LAYOUT.gridPadding * uiScale),
    orientation: height > width ? "portrait" : "landscape",
  };
}

export function createViewport(width: number, height: number, scale = 1): ViewportState {
  return { width, height, scale, layout: computeLayout(width, height) };
}

/** Zone utilisable par les fenêtres (sans la barre des tâches). */
export function getWorkArea(viewport: ViewportState): Rect {
  return {
    x: 0,
    y: 0,
    width: viewport.width,
    height: Math.max(0, viewport.height - viewport.layout.taskbarHeight),
  };
}
