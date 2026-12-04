import { AnimatePresence, motion } from "motion/react";
import { useShell } from "@/layouts/ShellContext";

/** Écran de démarrage (logo cœur). */
export function BootScreen({ visible }: { visible: boolean }) {
  const { identity, reducedMotion } = useShell();
  const Logo = identity.logo;
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="boot"
          role="status"
          aria-label={`Démarrage de ${identity.name}`}
          className="absolute inset-0 z-[60] flex flex-col items-center justify-center gap-5 bg-os-bg"
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.45, ease: "easeOut" }}
        >
          <motion.div
            initial={reducedMotion ? false : { scale: 0.8, opacity: 0 }}
            animate={reducedMotion ? { opacity: 1 } : { scale: [1, 1.08, 1], opacity: 1 }}
            transition={reducedMotion ? { duration: 0 } : { scale: { duration: 1.2, repeat: Infinity, ease: "easeInOut" }, opacity: { duration: 0.3 } }}
          >
            <Logo size="calc(72px * var(--os-ui-scale))" />
          </motion.div>
          <div className="text-center">
            <div className="text-lg font-semibold tracking-tight">{identity.name}</div>
            <div className="mt-1 text-xs text-fg-muted">{identity.tagline}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
