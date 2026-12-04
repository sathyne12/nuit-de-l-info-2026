import { useCallback } from "react";
import type { ShellStore } from "@/core/kernel";
import type { Point } from "@/core/types";
import { useShell } from "@/layouts/ShellContext";
import { useKernel } from "@/sdk/context";

/** Distance (px) à parcourir avant que l'appui devienne un glisser. */
const THRESHOLD = 6;

type DropHandler = (appId: string, point: Point) => void;

/** Le bureau monté pour chaque OS (une instance par kernel). */
const dropHandlers = new WeakMap<ShellStore, DropHandler>();

/** Le bureau s'enregistre pour recevoir les applications lâchées sur lui. */
export function registerDesktopDrop(shell: ShellStore, handler: DropHandler): () => void {
  dropHandlers.set(shell, handler);
  return () => {
    if (dropHandlers.get(shell) === handler) dropHandlers.delete(shell);
  };
}

/** Le point (coordonnées écran) est-il sur le bureau, et pas sur une fenêtre, la barre des tâches ou un panneau ? */
function isOverDesktop(doc: Document, clientX: number, clientY: number): boolean {
  return Boolean(doc.elementFromPoint(clientX, clientY)?.closest("[data-desktop-drop]"));
}

/**
 * Permet de tirer une application (menu Démarrer) vers le bureau pour y créer un raccourci.
 * Souris et stylet uniquement : au doigt, glisser fait défiler la liste
 * (le menu contextuel garde « Ajouter au bureau »).
 */
export function useAppDragSource() {
  const kernel = useKernel();
  const { toLocal } = useShell();

  return useCallback(
    (appId: string, event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || event.pointerType === "touch") return;
      const shell = kernel.shell;
      const doc = event.currentTarget.ownerDocument;
      const win = doc.defaultView ?? window;
      const pointerId = event.pointerId;
      const startX = event.clientX;
      const startY = event.clientY;
      let started = false;

      const update = (clientX: number, clientY: number) => {
        shell.setState({ appDrag: { appId, point: toLocal(clientX, clientY), overDesktop: isOverDesktop(doc, clientX, clientY) } });
      };
      const stop = () => {
        win.removeEventListener("pointermove", move);
        win.removeEventListener("pointerup", up);
        win.removeEventListener("pointercancel", stop);
        win.removeEventListener("keydown", key, true);
        if (started) shell.setState({ appDrag: null, interacting: false });
      };
      const move = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        if (!started) {
          if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < THRESHOLD) return;
          started = true;
          // Le menu se ferme pour dégager le bureau ; `interacting` coupe les iframes qui captureraient le pointeur.
          shell.setState({ startMenuOpen: false, contextMenu: null, interacting: true });
        }
        ev.preventDefault();
        update(ev.clientX, ev.clientY);
      };
      const up = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        if (started && isOverDesktop(doc, ev.clientX, ev.clientY)) {
          dropHandlers.get(shell)?.(appId, toLocal(ev.clientX, ev.clientY));
        }
        stop();
      };
      const key = (ev: KeyboardEvent) => {
        if (ev.key !== "Escape" || !started) return;
        ev.stopPropagation();
        stop();
      };

      win.addEventListener("pointermove", move);
      win.addEventListener("pointerup", up);
      win.addEventListener("pointercancel", stop);
      win.addEventListener("keydown", key, true);
    },
    [kernel, toLocal],
  );
}
