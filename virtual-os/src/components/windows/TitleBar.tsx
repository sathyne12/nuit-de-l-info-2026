import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Copy, Maximize2, Minus, Pin, PinOff, Square, X } from "lucide-react";
import { openContextMenu, separator } from "@/components/menus/menuActions";
import { FADE } from "@/components/animations/presets";
import type { SnapZone, WindowState } from "@/core/types";
import { useShell } from "@/layouts/ShellContext";
import { useKernel } from "@/sdk/context";
import { cn } from "@/utils/cn";

interface TitleBarProps {
  win: WindowState;
  titleId: string;
  focused: boolean;
  compact: boolean;
  onBeginDrag: (event: ReactPointerEvent<HTMLElement>) => void;
}

const SNAP_LAYOUTS: Array<{ zones: Array<{ zone: SnapZone | "maximize"; className: string }>; label: string }> = [
  {
    label: "Moitiés",
    zones: [
      { zone: "left", className: "col-span-1 row-span-2" },
      { zone: "right", className: "col-span-1 row-span-2" },
    ],
  },
  {
    label: "Quarts",
    zones: [
      { zone: "top-left", className: "" },
      { zone: "top-right", className: "" },
      { zone: "bottom-left", className: "" },
      { zone: "bottom-right", className: "" },
    ],
  },
  { label: "Plein", zones: [{ zone: "maximize", className: "col-span-2 row-span-2" }] },
];

const ZONE_LABELS: Record<SnapZone | "maximize", string> = {
  left: "Ancrer à gauche",
  right: "Ancrer à droite",
  "top-left": "Ancrer en haut à gauche",
  "top-right": "Ancrer en haut à droite",
  "bottom-left": "Ancrer en bas à gauche",
  "bottom-right": "Ancrer en bas à droite",
  maximize: "Agrandir",
};

export function TitleBar({ win, titleId, focused, compact, onBeginDrag }: TitleBarProps) {
  const kernel = useKernel();
  const { toLocal } = useShell();
  const wm = kernel.windows;
  const [flyout, setFlyout] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maximized = win.mode === "maximized";
  const Icon = win.icon;

  useEffect(() => () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
  }, []);

  const applyZone = (zone: SnapZone | "maximize") => {
    setFlyout(false);
    if (zone === "maximize") wm.maximize(win.id);
    else wm.snap(win.id, zone);
  };

  const openMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    openContextMenu(kernel.shell, toLocal(event.clientX, event.clientY), [
      { id: "restore", label: "Restaurer", disabled: win.mode === "normal" && !win.snap, onSelect: () => wm.restore(win.id) },
      { id: "minimize", label: "Réduire", icon: Minus, disabled: !win.minimizable, onSelect: () => wm.minimize(win.id) },
      { id: "maximize", label: "Agrandir", icon: Square, disabled: !win.maximizable || maximized, onSelect: () => wm.maximize(win.id) },
      { id: "fullscreen", label: "Plein écran", icon: Maximize2, checked: win.mode === "fullscreen", onSelect: () => wm.setFullscreen(win.id, win.mode !== "fullscreen") },
      separator("s1"),
      { id: "snap-left", label: "Ancrer à gauche", shortcut: "Alt+Maj+←", disabled: !win.resizable, onSelect: () => wm.snap(win.id, "left") },
      { id: "snap-right", label: "Ancrer à droite", shortcut: "Alt+Maj+→", disabled: !win.resizable, onSelect: () => wm.snap(win.id, "right") },
      { id: "on-top", label: "Toujours au-dessus", icon: Pin, checked: win.alwaysOnTop, onSelect: () => wm.setAlwaysOnTop(win.id, !win.alwaysOnTop) },
      separator("s2"),
      { id: "close", label: "Fermer", icon: X, danger: true, shortcut: "Alt+Maj+W", disabled: !win.closable, onSelect: () => wm.close(win.id) },
    ]);
  };

  const showSnap = win.maximizable && win.resizable && !compact;

  return (
    <header
      className={cn(
        "relative flex h-9 shrink-0 items-center gap-2 border-b border-line bg-window-header pl-3 compact:h-12",
        focused ? "text-fg" : "text-fg-muted",
      )}
      style={{ touchAction: "none" }}
      onPointerDown={onBeginDrag}
      onDoubleClick={(event) => {
        if (!(event.target as HTMLElement).closest("[data-no-drag]") && win.maximizable) wm.toggleMaximize(win.id);
      }}
      onContextMenu={openMenu}
    >
      {Icon && <Icon size={15} className="shrink-0 opacity-80" />}
      <h2 id={titleId} className="min-w-0 flex-1 truncate text-xs font-medium compact:text-sm">
        {win.title}
      </h2>
      <div data-no-drag className="flex h-full shrink-0 items-stretch">
        <WindowButton
          label={win.alwaysOnTop ? "Ne plus garder au-dessus" : "Garder au-dessus"}
          onClick={() => wm.setAlwaysOnTop(win.id, !win.alwaysOnTop)}
          className={cn(!win.alwaysOnTop && "hidden @[420px]:inline-flex compact:hidden", win.alwaysOnTop && "text-accent")}
        >
          {win.alwaysOnTop ? <PinOff size={13} /> : <Pin size={13} />}
        </WindowButton>
        {win.minimizable && (
          <WindowButton label="Réduire" onClick={() => wm.minimize(win.id)}>
            <Minus size={15} />
          </WindowButton>
        )}
        {win.maximizable && !compact && (
          <div
            className="relative flex"
            onPointerEnter={() => {
              if (!showSnap) return;
              hoverTimer.current = setTimeout(() => setFlyout(true), 450);
            }}
            onPointerLeave={() => {
              if (hoverTimer.current) clearTimeout(hoverTimer.current);
              setFlyout(false);
            }}
          >
            <WindowButton label={maximized ? "Restaurer" : "Agrandir"} onClick={() => wm.toggleMaximize(win.id)}>
              {maximized ? <Copy size={12} className="-scale-x-100" /> : <Square size={12} />}
            </WindowButton>
            <AnimatePresence>
              {flyout && (
                <motion.div
                  role="menu"
                  aria-label="Dispositions d'ancrage"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={FADE}
                  className="vos-glass absolute right-0 top-full z-10 mt-1 flex gap-2 rounded-panel p-2 shadow-popover"
                >
                  {SNAP_LAYOUTS.map((layout) => (
                    <div key={layout.label} className="grid h-12 w-16 grid-cols-2 grid-rows-2 gap-0.5" title={layout.label}>
                      {layout.zones.map(({ zone, className }) => (
                        <button
                          key={zone}
                          type="button"
                          role="menuitem"
                          aria-label={ZONE_LABELS[zone]}
                          onClick={() => applyZone(zone)}
                          className={cn("rounded-[3px] border border-line-strong bg-surface-2 hover:border-accent hover:bg-accent", className)}
                        />
                      ))}
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
        {win.closable && (
          <WindowButton label="Fermer" onClick={() => wm.close(win.id)} className="hover:!bg-danger hover:!text-white">
            <X size={15} />
          </WindowButton>
        )}
      </div>
    </header>
  );
}

function WindowButton({
  label,
  onClick,
  children,
  className,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      onPointerDown={(event) => event.stopPropagation()}
      className={cn(
        "inline-flex w-10 items-center justify-center text-fg-muted transition-colors hover:bg-hover hover:text-fg compact:w-12",
        className,
      )}
    >
      {children}
    </button>
  );
}
