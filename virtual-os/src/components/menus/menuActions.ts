import type { MenuItem, ShellStore } from "@/core/kernel";
import type { Point } from "@/core/types";

/** Ouvre le menu contextuel système à une position locale. */
export function openContextMenu(shell: ShellStore, position: Point, items: MenuItem[], target?: string): void {
  shell.setState({
    contextMenu: { position, items, target },
    startMenuOpen: false,
    notificationCenterOpen: false,
  });
}

export const separator = (id: string): MenuItem => ({ type: "separator", id });
