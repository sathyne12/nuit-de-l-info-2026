import { createContext, useContext, type RefObject } from "react";
import type { OSIdentity } from "@/config/identity";
import type { Point } from "@/core/types";

export interface ShellContextValue {
  rootRef: RefObject<HTMLDivElement | null>;
  identity: OSIdentity;
  /** Convertit des coordonnées écran (clientX/Y) en coordonnées locales de l'OS (gère les transform CSS). */
  toLocal: (clientX: number, clientY: number) => Point;
  /** Les animations doivent-elles être réduites ? */
  reducedMotion: boolean;
}

export const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell(): ShellContextValue {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error("useShell() doit être utilisé à l'intérieur de <VirtualOS>.");
  return ctx;
}
