import { LAYOUT } from "@/config/layout";
import type { Point, Rect, Size, SnapZone, WindowState } from "@/core/types";
import { clamp } from "@/utils/math";

export const TITLEBAR_GRAB_HEIGHT = 36;

export function getSnapRect(zone: SnapZone, area: Rect): Rect {
  const halfW = Math.round(area.width / 2);
  const halfH = Math.round(area.height / 2);
  switch (zone) {
    case "left":
      return { x: area.x, y: area.y, width: halfW, height: area.height };
    case "right":
      return { x: area.x + halfW, y: area.y, width: area.width - halfW, height: area.height };
    case "top-left":
      return { x: area.x, y: area.y, width: halfW, height: halfH };
    case "top-right":
      return { x: area.x + halfW, y: area.y, width: area.width - halfW, height: halfH };
    case "bottom-left":
      return { x: area.x, y: area.y + halfH, width: halfW, height: area.height - halfH };
    case "bottom-right":
      return { x: area.x + halfW, y: area.y + halfH, width: area.width - halfW, height: area.height - halfH };
  }
}

/**
 * Zone d'ancrage correspondant à la position du pointeur pendant un déplacement.
 * Bords gauche/droit → moitiés ; coins → quarts ; bord haut → maximisation.
 */
export function detectSnapZone(point: Point, area: Rect): SnapZone | "maximize" | null {
  const edge = LAYOUT.snapEdgeThreshold;
  const corner = LAYOUT.snapCornerSize;
  const left = point.x <= area.x + edge;
  const right = point.x >= area.x + area.width - edge;
  const top = point.y <= area.y + edge;
  const nearTop = point.y <= area.y + corner;
  const nearBottom = point.y >= area.y + area.height - corner;
  if (left) return nearTop ? "top-left" : nearBottom ? "bottom-left" : "left";
  if (right) return nearTop ? "top-right" : nearBottom ? "bottom-right" : "right";
  if (top) return "maximize";
  return null;
}

/** Contraint une taille entre min/max et la zone disponible. */
export function fitSize(size: Size, min: Size, max: Size | null, area: Size): Size {
  const maxW = Math.min(max?.width ?? Infinity, area.width);
  const maxH = Math.min(max?.height ?? Infinity, area.height);
  return {
    width: Math.round(clamp(size.width, Math.min(min.width, area.width), maxW)),
    height: Math.round(clamp(size.height, Math.min(min.height, area.height), maxH)),
  };
}

/**
 * Garantit qu'une fenêtre reste accessible : sa barre de titre ne sort jamais
 * par le haut et une portion minimale reste visible horizontalement / verticalement.
 */
export function clampBounds(bounds: Rect, area: Rect, min: Size, max: Size | null): Rect {
  const size = fitSize(bounds, min, max, area);
  const visible = Math.min(LAYOUT.windowVisibleMin, size.width);
  return {
    ...size,
    x: Math.round(clamp(bounds.x, area.x - size.width + visible, area.x + area.width - visible)),
    y: Math.round(clamp(bounds.y, area.y, area.y + area.height - TITLEBAR_GRAB_HEIGHT)),
  };
}

/** Ramène une fenêtre entièrement dans la zone (si elle y tient), sans la redimensionner. */
export function containBounds(bounds: Rect, area: Rect): Rect {
  return {
    ...bounds,
    x: Math.round(clamp(bounds.x, area.x, Math.max(area.x, area.x + area.width - bounds.width))),
    y: Math.round(clamp(bounds.y, area.y, Math.max(area.y, area.y + area.height - bounds.height))),
  };
}

/**
 * Rectangle affiché d'une fenêtre « normale » : si elle est plus grande que la zone
 * de travail (petit écran), elle est réduite à la zone et ramenée entièrement dedans.
 * Une fenêtre qui tient garde sa position, même partiellement hors champ (glisser).
 */
export function fitToArea(bounds: Rect, area: Rect): Rect {
  if (area.width <= 0 || area.height <= 0) return bounds;
  const width = Math.min(bounds.width, area.width);
  const height = Math.min(bounds.height, area.height);
  if (width === bounds.width && height === bounds.height) return bounds;
  return containBounds({ ...bounds, width, height }, area);
}

export function centerIn(size: Size, area: Rect): Point {
  return {
    x: Math.round(area.x + (area.width - size.width) / 2),
    y: Math.round(area.y + (area.height - size.height) / 2),
  };
}

export interface DisplayContext {
  workArea: Rect;
  viewport: Rect;
  compact: boolean;
}

/** Rectangle réellement affiché d'une fenêtre selon son état. */
export function getDisplayRect(win: WindowState, ctx: DisplayContext): Rect {
  const mode = win.mode === "minimized" ? win.restoreMode : win.mode;
  if (mode === "fullscreen") return ctx.viewport;
  if (ctx.compact && win.frame !== "none") return ctx.workArea;
  if (ctx.compact) return clampBounds(win.bounds, ctx.workArea, win.minSize, win.maxSize);
  if (mode === "maximized") return ctx.workArea;
  if (win.snap) return getSnapRect(win.snap, ctx.workArea);
  return fitToArea(win.bounds, ctx.workArea);
}
