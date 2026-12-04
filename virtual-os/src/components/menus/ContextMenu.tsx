import { useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { useStore } from "zustand";
import { FADE, INSTANT } from "@/components/animations/presets";
import type { MenuItem } from "@/core/kernel";
import { useShell } from "@/layouts/ShellContext";
import { useKernel } from "@/sdk/context";
import { cn } from "@/utils/cn";

/** Menu contextuel système unique, positionné en coordonnées locales et contraint au conteneur. */
export function ContextMenu() {
  const kernel = useKernel();
  const { reducedMotion } = useShell();
  const menu = useStore(kernel.shell, (state) => state.contextMenu);
  const viewport = useStore(kernel.display.store, (state) => state.viewport);
  const close = () => kernel.shell.setState({ contextMenu: null });

  return (
    <AnimatePresence>
      {menu && (
        <div
          key="ctx"
          className="absolute inset-0 z-50"
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
          onContextMenu={(event) => {
            event.preventDefault();
            if (event.target === event.currentTarget) close();
          }}
        >
          <MenuPanel
            items={menu.items}
            x={menu.position.x}
            y={menu.position.y}
            bounds={{ width: viewport.width, height: viewport.height }}
            onClose={close}
            reducedMotion={reducedMotion}
          />
        </div>
      )}
    </AnimatePresence>
  );
}

function MenuPanel({
  items,
  x,
  y,
  bounds,
  onClose,
  reducedMotion,
}: {
  items: MenuItem[];
  x: number;
  y: number;
  bounds: { width: number; height: number };
  onClose: () => void;
  reducedMotion: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x, y, ready: false });

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const margin = 6;
    setPosition({
      x: x + width + margin > bounds.width ? Math.max(margin, x - width) : x,
      y: y + height + margin > bounds.height ? Math.max(margin, bounds.height - height - margin) : y,
      ready: true,
    });
    element.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
  }, [x, y, bounds.width, bounds.height]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const buttons = [...(ref.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])];
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      buttons[(index + delta + buttons.length) % buttons.length]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "Home") {
      buttons[0]?.focus();
    } else if (event.key === "End") {
      buttons[buttons.length - 1]?.focus();
    }
  };

  return (
    <motion.div
      ref={ref}
      role="menu"
      className="vos-glass absolute left-0 top-0 min-w-52 rounded-panel p-1 shadow-popover"
      style={{ x: position.x, y: position.y, visibility: position.ready ? "visible" : "hidden" }}
      initial={reducedMotion ? false : { opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={reducedMotion ? INSTANT : FADE}
      onKeyDown={onKeyDown}
    >
      {items.map((item) =>
        item.type === "separator" ? (
          <div key={item.id} role="separator" className="mx-2 my-1 h-px bg-line" />
        ) : (
          <button
            key={item.id}
            type="button"
            role={item.checked !== undefined ? "menuitemcheckbox" : "menuitem"}
            aria-checked={item.checked}
            disabled={item.disabled}
            onClick={() => {
              onClose();
              item.onSelect();
            }}
            className={cn(
              "flex h-8 w-full items-center gap-2.5 rounded-control px-2.5 text-left text-sm transition-colors hover:bg-hover focus-visible:bg-hover focus-visible:outline-none disabled:opacity-40 compact:h-11",
              item.danger ? "text-danger" : "text-fg",
            )}
          >
            <span className="flex w-4 shrink-0 justify-center text-fg-muted">
              {item.checked ? <Check size={14} className="text-accent" /> : item.icon ? <item.icon size={15} /> : null}
            </span>
            <span className="flex-1 truncate">{item.label}</span>
            {item.shortcut && <span className="pl-4 text-xs text-fg-subtle">{item.shortcut}</span>}
          </button>
        ),
      )}
    </motion.div>
  );
}
