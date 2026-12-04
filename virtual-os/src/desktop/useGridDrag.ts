import { useRef, useState } from "react";
import type { Point } from "@/core/types";
import { useShell } from "@/layouts/ShellContext";

const THRESHOLD = 5;

/**
 * Glisser-déposer d'un élément du bureau (icône, widget) : suit le pointeur
 * puis appelle `onDrop` avec le déplacement total. Souris, stylet et tactile.
 */
export function useGridDrag({ enabled, onDrop }: { enabled: boolean; onDrop: (delta: Point) => void }) {
  const { toLocal } = useShell();
  const [offset, setOffset] = useState<Point | null>(null);
  const suppressClick = useRef(false);

  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (!enabled || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("[data-no-drag], input, textarea, select")) return;
    const element = event.currentTarget;
    // Écoute sur la fenêtre hôte : un premier mouvement rapide peut déjà sortir de l'élément.
    const target = element.ownerDocument.defaultView ?? window;
    const pointerId = event.pointerId;
    const start = toLocal(event.clientX, event.clientY);
    let moved = false;
    let delta: Point = { x: 0, y: 0 };
    suppressClick.current = false;

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const point = toLocal(ev.clientX, ev.clientY);
      delta = { x: point.x - start.x, y: point.y - start.y };
      if (!moved) {
        if (Math.hypot(delta.x, delta.y) < THRESHOLD) return;
        moved = true;
        element.setPointerCapture?.(pointerId);
      }
      setOffset(delta);
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", end);
      target.removeEventListener("pointercancel", end);
      if (element.hasPointerCapture?.(pointerId)) element.releasePointerCapture(pointerId);
      if (moved) {
        suppressClick.current = true;
        if (ev.type !== "pointercancel") onDrop(delta);
      }
      setOffset(null);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", end);
    target.addEventListener("pointercancel", end);
  };

  /** À appeler dans onClick : true si le clic termine un glisser (à ignorer). */
  const consumeClick = () => {
    const value = suppressClick.current;
    suppressClick.current = false;
    return value;
  };

  return { offset, dragging: offset !== null, onPointerDown, consumeClick };
}
