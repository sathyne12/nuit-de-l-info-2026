import { createContext, useContext, type PointerEvent as ReactPointerEvent } from "react";
import type { Kernel } from "@/core/kernel";
import type { GridSize, Size, WidgetInstance, WidgetDefinition } from "@/core/types";
import type { OS } from "./types";

export const KernelContext = createContext<Kernel | null>(null);
export const OSContext = createContext<OS | null>(null);

export interface WindowContextValue {
  windowId: string;
  /** Taille de la zone de contenu (px). */
  contentSize: Size;
  /** Démarre un déplacement de fenêtre (zones de glisser personnalisées). */
  beginDrag: (event: ReactPointerEvent<HTMLElement>) => void;
}
export const WindowContext = createContext<WindowContextValue | null>(null);

export interface WidgetContextValue {
  instance: WidgetInstance;
  definition: WidgetDefinition;
  gridSize: GridSize;
  pixelSize: Size;
}
export const WidgetContext = createContext<WidgetContextValue | null>(null);

/** Usage interne (shell). Les applications utilisent `useOS()`. */
export function useKernel(): Kernel {
  const kernel = useContext(KernelContext);
  if (!kernel) throw new Error("useKernel() doit être utilisé à l'intérieur de <VirtualOS>.");
  return kernel;
}
