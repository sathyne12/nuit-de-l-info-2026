import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { INSTANT, SPRINGS } from "@/components/animations/presets";
import type { NotificationItem } from "@/core/types";
import { useShell } from "@/layouts/ShellContext";
import { useKernel } from "@/sdk/context";
import { cn } from "@/utils/cn";
import { NOTIFICATION_ICONS } from "./notificationVisuals";

/** Notifications temporaires / persistantes affichées par-dessus le bureau. */
export function Toasts() {
  const kernel = useKernel();
  const { reducedMotion } = useShell();
  const toasts = useStore(
    kernel.notifications.store,
    useShallow((state) =>
      state.toasts.map((id) => state.items.find((item) => item.id === id)).filter((item): item is NotificationItem => Boolean(item)),
    ),
  );
  const centerOpen = useStore(kernel.shell, (state) => state.notificationCenterOpen);
  const layout = useStore(kernel.display.store, (state) => state.viewport.layout);
  const compact = layout.breakpoint === "compact";

  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none absolute z-40 flex flex-col gap-2",
        compact ? "inset-x-2 top-2" : "right-3 w-[min(calc(360px*var(--os-ui-scale)),calc(100%-24px))]",
        centerOpen && !compact && "opacity-0",
      )}
      style={compact ? undefined : { bottom: layout.taskbarHeight + 12 }}
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => (
          <Toast key={item.id} item={item} reducedMotion={reducedMotion} compact={compact} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function Toast({ item, reducedMotion, compact }: { item: NotificationItem; reducedMotion: boolean; compact: boolean }) {
  const kernel = useKernel();
  const [paused, setPaused] = useState(false);
  const remaining = useRef(item.duration);
  const visual = NOTIFICATION_ICONS[item.type];

  useEffect(() => {
    if (item.persistent || paused) return;
    const started = Date.now();
    const timer = setTimeout(() => kernel.notifications.dismissToast(item.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(800, remaining.current - (Date.now() - started));
    };
  }, [paused, item.persistent, item.id, kernel]);

  const dismiss = () => kernel.notifications.dismissToast(item.id);

  return (
    <motion.div
      layout={!reducedMotion}
      role={item.type === "error" ? "alert" : "status"}
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: compact ? 0 : 48, y: compact ? -24 : 0, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: compact ? 0 : 60, y: compact ? -16 : 0, scale: 0.96 }}
      transition={reducedMotion ? INSTANT : SPRINGS.panel}
      drag={compact ? "y" : "x"}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={{ left: 0.1, right: 0.8, top: 0.8, bottom: 0.1 }}
      onDragEnd={(_, info) => {
        if (info.offset.x > 90 || info.offset.y < -50) dismiss();
      }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="vos-glass pointer-events-auto relative flex gap-3 rounded-panel p-3.5 pr-9 text-fg shadow-popover"
    >
      <visual.icon size={18} className={cn("mt-0.5 shrink-0", visual.className)} aria-label={visual.label} />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{item.title}</div>
        {item.message && <p className="mt-0.5 text-xs text-fg-muted">{item.message}</p>}
        {item.actions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {item.actions.map((action, index) => (
              <button
                key={action.label}
                type="button"
                onClick={() => {
                  action.onClick();
                  if (action.dismiss !== false) dismiss();
                  kernel.notifications.markRead(item.id);
                }}
                className={cn(
                  "h-7 rounded-control px-3 text-xs font-medium transition-colors",
                  index === 0 ? "bg-accent text-accent-fg hover:brightness-110" : "bg-control hover:bg-active",
                )}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        aria-label="Fermer la notification"
        onClick={dismiss}
        className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-chip text-fg-subtle hover:bg-hover hover:text-fg"
      >
        <X size={13} />
      </button>
    </motion.div>
  );
}
