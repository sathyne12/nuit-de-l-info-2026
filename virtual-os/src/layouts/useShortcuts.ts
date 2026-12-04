import { useEffect, type RefObject } from "react";
import { SHORTCUTS, type ShortcutAction } from "@/config/shortcuts";
import { closeOverlays, togglePanel, type Kernel } from "@/core/kernel";

function matches(event: KeyboardEvent, combo: string): boolean {
  const parts = combo.split("+");
  const key = parts[parts.length - 1]!;
  const mods = new Set(parts.slice(0, -1));
  if (event.altKey !== mods.has("Alt")) return false;
  if (event.shiftKey !== mods.has("Shift")) return false;
  if (event.ctrlKey !== mods.has("Ctrl")) return false;
  if (event.metaKey !== mods.has("Meta")) return false;
  if (key.length === 1) return event.code === `Key${key.toUpperCase()}` || event.key.toLowerCase() === key.toLowerCase();
  if (key === "Space") return event.code === "Space";
  return event.key === key;
}

/** Raccourcis clavier globaux, actifs lorsque le focus est dans l'OS. */
export function useShortcuts(kernel: Kernel, rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const wm = kernel.windows;
    const focused = () => (wm.state.focusedId ? wm.get(wm.state.focusedId) : undefined);
    const actions: Record<ShortcutAction, () => boolean> = {
      toggleStartMenu: () => (togglePanel(kernel.shell, "startMenuOpen"), true),
      toggleNotifications: () => (togglePanel(kernel.shell, "notificationCenterOpen"), true),
      closeWindow: () => {
        const win = focused();
        if (win?.closable) wm.close(win.id);
        return Boolean(win);
      },
      minimizeWindow: () => {
        const win = focused();
        if (win) wm.minimize(win.id);
        return Boolean(win);
      },
      maximizeWindow: () => {
        const win = focused();
        if (win) wm.maximize(win.id);
        return Boolean(win);
      },
      restoreWindow: () => {
        const win = focused();
        if (!win) return false;
        if (win.mode === "normal" && !win.snap) wm.minimize(win.id);
        else wm.restore(win.id);
        return true;
      },
      snapLeft: () => {
        const win = focused();
        if (win) wm.snap(win.id, "left");
        return Boolean(win);
      },
      snapRight: () => {
        const win = focused();
        if (win) wm.snap(win.id, "right");
        return Boolean(win);
      },
      cycleWindows: () => (wm.cycle(), true),
      closeOverlays: () => {
        const shell = kernel.shell.getState();
        const open = shell.startMenuOpen || shell.notificationCenterOpen || shell.contextMenu !== null;
        if (open) closeOverlays(kernel.shell);
        return open;
      },
    };
    const onKeyDown = (event: KeyboardEvent) => {
      for (const [action, combo] of Object.entries(SHORTCUTS) as Array<[ShortcutAction, string]>) {
        if (matches(event, combo) && actions[action]()) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
      }
    };
    root.addEventListener("keydown", onKeyDown);
    return () => root.removeEventListener("keydown", onKeyDown);
  }, [kernel, rootRef]);
}
