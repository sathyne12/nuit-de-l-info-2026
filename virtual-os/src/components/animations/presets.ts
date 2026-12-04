import type { Transition } from "motion/react";

/** Ressorts partagés : interruptibles, ils repartent de la position / vitesse courante. */
export const SPRINGS = {
  window: { type: "spring", stiffness: 520, damping: 44, mass: 0.9 },
  panel: { type: "spring", stiffness: 480, damping: 38, mass: 0.8 },
  snappy: { type: "spring", stiffness: 700, damping: 46 },
  soft: { type: "spring", stiffness: 260, damping: 30 },
} satisfies Record<string, Transition>;

export const FADE = { duration: 0.16, ease: [0.2, 0, 0, 1] } satisfies Transition;

export const INSTANT = { duration: 0 } satisfies Transition;
