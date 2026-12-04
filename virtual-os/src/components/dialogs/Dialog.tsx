import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { INSTANT, SPRINGS } from "@/components/animations/presets";
import { IconButton } from "@/components/ui/Button";
import { useShell } from "@/layouts/ShellContext";

interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}

/** Boîte de dialogue système (au-dessus du bureau et des fenêtres). */
export function Dialog({ open, title, onClose, children, width = 520 }: DialogProps) {
  const { reducedMotion } = useShell();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = panelRef.current?.ownerDocument.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>("button, input, [tabindex]")?.focus({ preventScroll: true });
    return () => previous?.focus?.({ preventScroll: true });
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="dialog"
          className="absolute inset-0 z-45 flex items-center justify-center bg-black/35 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reducedMotion ? INSTANT : { duration: 0.15 }}
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="flex max-h-full w-full flex-col overflow-hidden rounded-window bg-window text-fg shadow-window-active"
            style={{ maxWidth: `calc(${width}px * var(--os-ui-scale))` }}
            initial={reducedMotion ? false : { scale: 0.96, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.97, y: 4 }}
            transition={reducedMotion ? INSTANT : SPRINGS.panel}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                onClose();
              }
            }}
          >
            <header className="flex h-12 shrink-0 items-center justify-between border-b border-line pl-5 pr-2">
              <h2 className="text-sm font-semibold">{title}</h2>
              <IconButton icon={X} label="Fermer" onClick={onClose} />
            </header>
            <div className="vos-scroll min-h-0 flex-1 p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
