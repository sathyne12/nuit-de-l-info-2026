import { useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BellOff, CheckCheck, Trash2, X } from "lucide-react";
import { useStore } from "zustand";
import { INSTANT, SPRINGS } from "@/components/animations/presets";
import { IconButton } from "@/components/ui/Button";
import { Switch } from "@/components/ui/controls";
import { groupNotifications } from "@/core/notifications";
import type { NotificationItem } from "@/core/types";
import { useClock } from "@/hooks/useClock";
import { useShell } from "@/layouts/ShellContext";
import { useKernel } from "@/sdk/context";
import { cn } from "@/utils/cn";
import { formatDate, formatRelative, formatTime } from "@/utils/time";
import { NOTIFICATION_ICONS } from "./notificationVisuals";

/** Centre de notifications : historique groupé, non lues, Ne pas déranger. */
export function NotificationCenter() {
  const kernel = useKernel();
  const { reducedMotion } = useShell();
  const open = useStore(kernel.shell, (state) => state.notificationCenterOpen);
  const viewport = useStore(kernel.display.store, (state) => state.viewport);
  const compact = viewport.layout.breakpoint === "compact";
  const bottom = viewport.layout.taskbarHeight + (compact ? 0 : 8);

  // Les notifications vues sont marquées comme lues à la fermeture du centre.
  useEffect(() => {
    if (!open) return;
    return () => kernel.notifications.markAllRead();
  }, [open, kernel]);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          key="center"
          data-shell-panel
          aria-label="Centre de notifications"
          className={cn("vos-glass absolute z-30 flex flex-col overflow-hidden shadow-popover", compact ? "inset-x-0 top-0" : "right-2 rounded-panel")}
          style={
            compact
              ? { bottom }
              : { bottom, width: `min(calc(380px * var(--os-ui-scale)), calc(100% - 16px))`, maxHeight: `calc(100% - ${bottom + 8}px)` }
          }
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 28 }}
          transition={reducedMotion ? INSTANT : SPRINGS.panel}
          onKeyDown={(event) => {
            if (event.key === "Escape") kernel.shell.setState({ notificationCenterOpen: false });
          }}
        >
          <CenterContent />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function CenterContent() {
  const kernel = useKernel();
  const { reducedMotion } = useShell();
  const items = useStore(kernel.notifications.store, (state) => state.items);
  const dnd = useStore(kernel.settings.store, (state) => state.doNotDisturb);
  const timeFormat = useStore(kernel.settings.store, (state) => state.timeFormat);
  const groups = useMemo(() => groupNotifications(items), [items]);
  const now = useClock("minute");

  return (
    <>
      <div className="flex shrink-0 items-end justify-between gap-3 border-b border-line px-4 pb-3 pt-4">
        <div>
          <div className="text-2xl font-semibold tabular-nums leading-none">{formatTime(now, timeFormat)}</div>
          <div className="mt-1 text-xs capitalize text-fg-muted">{formatDate(now, "long")}</div>
        </div>
        <label className="flex items-center gap-2 text-xs text-fg-muted">
          <BellOff size={14} />
          Ne pas déranger
          <Switch label="Ne pas déranger" checked={dnd} onChange={(value) => kernel.settings.set("doNotDisturb", value)} />
        </label>
      </div>
      <div className="flex shrink-0 items-center justify-between px-4 py-2">
        <span className="text-xs font-semibold text-fg-muted">Notifications</span>
        <div className="flex gap-0.5">
          <IconButton icon={CheckCheck} label="Tout marquer comme lu" size={15} onClick={() => kernel.notifications.markAllRead()} disabled={items.length === 0} />
          <IconButton icon={Trash2} label="Tout effacer" size={15} onClick={() => kernel.notifications.clear()} disabled={items.length === 0} />
        </div>
      </div>
      <div className="vos-scroll min-h-0 flex-1 px-3 pb-3">
        {groups.length === 0 && <div className="px-2 py-10 text-center text-xs text-fg-muted">Aucune notification</div>}
        <AnimatePresence initial={false}>
          {groups.map((group) => (
            <motion.section
              key={group.key}
              layout={!reducedMotion}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mb-3"
            >
              <header className="mb-1 flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
                  {sourceLabel(kernel, group.source)}
                  {group.unread > 0 && <span className="ml-1.5 text-accent">• {group.unread}</span>}
                </span>
                <button type="button" onClick={() => kernel.notifications.clear(group.key)} className="text-[11px] text-fg-subtle hover:text-fg">
                  Effacer
                </button>
              </header>
              <AnimatePresence initial={false}>
                {group.items.map((item) => (
                  <NotificationRow key={item.id} item={item} reducedMotion={reducedMotion} />
                ))}
              </AnimatePresence>
            </motion.section>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}

function NotificationRow({ item, reducedMotion }: { item: NotificationItem; reducedMotion: boolean }) {
  const kernel = useKernel();
  const visual = NOTIFICATION_ICONS[item.type];
  return (
    <motion.article
      layout={!reducedMotion}
      initial={reducedMotion ? false : { opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 40, height: 0, marginBottom: 0 }}
      transition={reducedMotion ? INSTANT : SPRINGS.panel}
      className={cn("group relative mb-1.5 flex gap-3 rounded-control border border-line bg-surface-2 p-3", !item.read && "border-l-2 border-l-accent")}
    >
      <visual.icon size={18} className={cn("mt-0.5 shrink-0", visual.className)} aria-label={visual.label} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-sm font-medium">{item.title}</span>
          <time className="shrink-0 text-[10.5px] text-fg-subtle">{formatRelative(item.createdAt)}</time>
        </div>
        {item.message && <p className="vos-selectable mt-0.5 text-xs text-fg-muted">{item.message}</p>}
        {item.actions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {item.actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => {
                  action.onClick();
                  if (action.dismiss !== false) kernel.notifications.remove(item.id);
                }}
                className="h-6.5 rounded-chip bg-control px-2.5 text-xs font-medium hover:bg-active"
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        aria-label="Supprimer la notification"
        onClick={() => kernel.notifications.remove(item.id)}
        className="absolute right-1.5 top-1.5 hidden size-5 items-center justify-center rounded-chip text-fg-subtle hover:bg-hover hover:text-fg group-hover:flex group-focus-within:flex"
      >
        <X size={12} />
      </button>
    </motion.article>
  );
}

function sourceLabel(kernel: ReturnType<typeof useKernel>, source: string): string {
  if (source === "system") return "Système";
  if (source === "game") return "Jeu";
  return kernel.registry.get(source)?.name ?? source;
}
