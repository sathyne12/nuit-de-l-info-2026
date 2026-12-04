import { useRef } from "react";

/**
 * Appui long (tactile) → ouvre un menu contextuel. À combiner avec onContextMenu pour la souris.
 */
export function useLongPress(onLongPress: (clientX: number, clientY: number) => void, delay = 520) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    origin.current = null;
  };
  return {
    onPointerDown: (event: React.PointerEvent) => {
      if (event.pointerType !== "touch") return;
      origin.current = { x: event.clientX, y: event.clientY };
      const { clientX, clientY } = event;
      timer.current = setTimeout(() => {
        timer.current = null;
        onLongPress(clientX, clientY);
      }, delay);
    },
    onPointerMove: (event: React.PointerEvent) => {
      if (!origin.current) return;
      if (Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > 8) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
  };
}
