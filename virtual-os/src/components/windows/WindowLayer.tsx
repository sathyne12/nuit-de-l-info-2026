import { AnimatePresence, motion } from "motion/react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { INSTANT, SPRINGS } from "@/components/animations/presets";
import { useShell } from "@/layouts/ShellContext";
import { useKernel } from "@/sdk/context";
import { Window } from "./Window";

/** Couche des fenêtres. Les fenêtres minimisées restent montées (état conservé). */
export function WindowLayer() {
  const kernel = useKernel();
  const ids = useStore(kernel.windows.store, useShallow((state) => Object.keys(state.windows)));
  const fullscreenFocused = useStore(kernel.windows.store, (state) =>
    state.focusedId ? state.windows[state.focusedId]?.mode === "fullscreen" : false,
  );
  return (
    <div className="pointer-events-none absolute inset-0" style={{ zIndex: fullscreenFocused ? 35 : 10 }}>
      <AnimatePresence>
        {ids.map((id) => (
          <Window key={id} id={id} />
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Aperçu de la zone d'ancrage pendant un déplacement. */
export function SnapPreview() {
  const kernel = useKernel();
  const { reducedMotion } = useShell();
  const rect = useStore(kernel.shell, (state) => state.snapPreview);
  return (
    <AnimatePresence>
      {rect && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-[9] rounded-window border-2 border-accent bg-accent-soft"
          initial={{ opacity: 0, x: rect.x + 12, y: rect.y + 12, width: rect.width - 24, height: rect.height - 24 }}
          animate={{ opacity: 1, x: rect.x + 6, y: rect.y + 6, width: rect.width - 12, height: rect.height - 12 }}
          exit={{ opacity: 0 }}
          transition={reducedMotion ? INSTANT : SPRINGS.snappy}
        />
      )}
    </AnimatePresence>
  );
}
