/**
 * Raccourcis clavier globaux de l'OS (actifs lorsque le focus est dans l'OS).
 * Format : modificateurs séparés par "+", puis la touche (KeyboardEvent.key ou code).
 * Alt+Shift est utilisé pour éviter les conflits avec le navigateur et le jeu.
 */
export const SHORTCUTS = {
  toggleStartMenu: "Alt+Shift+Space",
  closeWindow: "Alt+Shift+W",
  minimizeWindow: "Alt+Shift+M",
  maximizeWindow: "Alt+Shift+ArrowUp",
  restoreWindow: "Alt+Shift+ArrowDown",
  snapLeft: "Alt+Shift+ArrowLeft",
  snapRight: "Alt+Shift+ArrowRight",
  cycleWindows: "Alt+Shift+Tab",
  toggleNotifications: "Alt+Shift+N",
  closeOverlays: "Escape",
} as const;

export type ShortcutAction = keyof typeof SHORTCUTS;
