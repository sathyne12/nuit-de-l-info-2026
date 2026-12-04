import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AppWindow, Pin, PinOff, X } from "lucide-react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { FADE, INSTANT, SPRINGS } from "@/components/animations/presets";
import { openContextMenu, separator } from "@/components/menus/menuActions";
import { togglePanel } from "@/core/kernel";
import type { AppDefinition } from "@/core/types";
import { useShell } from "@/layouts/ShellContext";
import { useKernel } from "@/sdk/context";
import { cn } from "@/utils/cn";
import { SystemTray } from "./SystemTray";

/** Barre des tâches : bouton Démarrer (cœur), applications épinglées et ouvertes, zone système. */
export function Taskbar() {
  const kernel = useKernel();
  const { identity } = useShell();
  const Logo = identity.logo;
  const height = useStore(kernel.display.store, (state) => state.viewport.layout.taskbarHeight);
  const startOpen = useStore(kernel.shell, (state) => state.startMenuOpen);
  const pinned = useStore(kernel.desktop.store, (state) => state.pinned);
  const runningIds = useStore(
    kernel.windows.store,
    useShallow((state) => {
      const seen: string[] = [];
      Object.values(state.windows)
        .sort((a, b) => a.createdAt - b.createdAt)
        .forEach((win) => {
          if (!seen.includes(win.ownerId)) seen.push(win.ownerId);
        });
      return seen;
    }),
  );
  const apps = useStore(kernel.registry.store, (state) => state.items);

  const entries = useMemo(() => {
    const ids = [...pinned, ...runningIds.filter((id) => !pinned.includes(id))];
    return ids
      .map((id) => apps.find((app) => app.id === id))
      .filter((app): app is AppDefinition => Boolean(app && kernel.registry.isAvailable(app.id, kernel.mode)));
  }, [pinned, runningIds, apps, kernel]);

  return (
    <nav
      aria-label="Barre des tâches"
      className="vos-glass absolute inset-x-0 bottom-0 z-20 flex items-center gap-1 border-t border-line px-1.5"
      style={{ height }}
    >
      <button
        type="button"
        aria-label="Menu Démarrer"
        aria-expanded={startOpen}
        aria-haspopup="dialog"
        data-shell-toggle="start"
        onClick={() => togglePanel(kernel.shell, "startMenuOpen")}
        className={cn(
          "flex aspect-square h-[78%] shrink-0 items-center justify-center rounded-control transition-colors hover:bg-hover active:bg-active",
          startOpen && "bg-active",
        )}
      >
        <Logo size="62%" />
      </button>
      <div className="mx-1 h-1/2 w-px shrink-0 bg-line" />
      <ul className="flex h-full min-w-0 flex-1 items-center gap-0.5 overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
        <AnimatePresence initial={false}>
          {entries.map((app) => (
            <TaskbarApp key={app.id} app={app} pinned={pinned.includes(app.id)} />
          ))}
        </AnimatePresence>
      </ul>
      <SystemTray />
    </nav>
  );
}

function TaskbarApp({ app, pinned }: { app: AppDefinition; pinned: boolean }) {
  const kernel = useKernel();
  const { toLocal, reducedMotion } = useShell();
  const windows = useStore(
    kernel.windows.store,
    useShallow((state) => Object.values(state.windows).filter((win) => win.ownerId === app.id)),
  );
  const focused = useStore(kernel.windows.store, (state) =>
    state.focusedId ? state.windows[state.focusedId]?.ownerId === app.id : false,
  );
  const [listOpen, setListOpen] = useState(false);
  const running = windows.length > 0;
  const Icon = app.icon;

  const onClick = () => {
    if (windows.length > 1) setListOpen((open) => !open);
    else kernel.apps.activate(app.id);
  };

  const onContextMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    openContextMenu(kernel.shell, toLocal(event.clientX, event.clientY), [
      { id: "open", label: running && !app.singleton ? "Nouvelle fenêtre" : "Ouvrir", icon: AppWindow, disabled: running && app.singleton, onSelect: () => kernel.apps.open(app.id) },
      pinned
        ? { id: "unpin", label: "Désépingler", icon: PinOff, onSelect: () => kernel.desktop.unpin(app.id) }
        : { id: "pin", label: "Épingler à la barre des tâches", icon: Pin, onSelect: () => kernel.desktop.pin(app.id) },
      separator("s"),
      { id: "close", label: windows.length > 1 ? "Fermer toutes les fenêtres" : "Fermer la fenêtre", icon: X, disabled: !running, danger: true, onSelect: () => kernel.apps.close(app.id) },
    ]);
  };

  return (
    <motion.li
      layout={!reducedMotion}
      initial={reducedMotion ? false : { opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.6 }}
      transition={reducedMotion ? INSTANT : SPRINGS.panel}
      className="relative h-full shrink-0"
      onPointerLeave={() => setListOpen(false)}
    >
      <button
        type="button"
        aria-label={running ? `${app.name} (${windows.length} fenêtre${windows.length > 1 ? "s" : ""})` : app.name}
        aria-pressed={focused}
        title={app.name}
        onClick={onClick}
        onContextMenu={onContextMenu}
        className={cn(
          "relative flex aspect-square h-full items-center justify-center rounded-control transition-colors hover:bg-hover active:bg-active",
          focused && "bg-hover",
        )}
      >
        <motion.span whileTap={reducedMotion ? undefined : { scale: 0.86 }} className="flex">
          <Icon size="calc(22px * var(--os-ui-scale))" className={running ? "text-fg" : "text-fg-muted"} />
        </motion.span>
        <span
          aria-hidden="true"
          className={cn(
            "absolute bottom-1 h-[3px] rounded-full transition-all duration-200",
            !running && "w-0 opacity-0",
            running && !focused && "w-1.5 bg-fg-subtle",
            focused && "w-4 bg-accent",
          )}
        />
      </button>
      <AnimatePresence>
        {listOpen && windows.length > 1 && (
          <motion.ul
            role="menu"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={reducedMotion ? INSTANT : FADE}
            className="vos-glass absolute bottom-full left-0 mb-1 w-60 rounded-panel p-1 shadow-popover"
          >
            {windows.map((win) => (
              <li key={win.id} className="flex items-center">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    kernel.windows.focus(win.id);
                    setListOpen(false);
                  }}
                  className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-control px-2 text-left text-sm hover:bg-hover"
                >
                  <Icon size={14} className="shrink-0 text-fg-muted" />
                  <span className={cn("truncate", win.mode === "minimized" && "text-fg-muted")}>{win.title}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Fermer ${win.title}`}
                  onClick={() => kernel.windows.close(win.id)}
                  className="flex size-7 items-center justify-center rounded-control text-fg-muted hover:bg-hover hover:text-fg"
                >
                  <X size={13} />
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
