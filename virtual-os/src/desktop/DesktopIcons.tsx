import { memo } from "react";
import { Pin, PinOff, SquareArrowOutUpRight, Trash2, AppWindow } from "lucide-react";
import { useStore } from "zustand";
import { openContextMenu, separator } from "@/components/menus/menuActions";
import { AppIcon } from "@/components/ui/AppIcon";
import type { AppDefinition, Point, Rect } from "@/core/types";
import { useLongPress } from "@/hooks/useLongPress";
import { useShell } from "@/layouts/ShellContext";
import { useKernel } from "@/sdk/context";
import { cn } from "@/utils/cn";
import { useGridDrag } from "./useGridDrag";

interface DesktopIconProps {
  app: AppDefinition;
  rect: Rect;
  /** Côté du carré de l'icône (la cellule peut être plus large). */
  tileSize: number;
  selected: boolean;
  tapToOpen: boolean;
  onSelect: (appId: string, additive: boolean) => void;
  onDrop: (appId: string, delta: Point) => void;
}

/** Raccourci d'application sur le bureau : sélection, ouverture, glisser-déposer, menu. */
export const DesktopIcon = memo(function DesktopIcon({ app, rect, tileSize, selected, tapToOpen, onSelect, onDrop }: DesktopIconProps) {
  const kernel = useKernel();
  const { toLocal } = useShell();
  const pinned = useStore(kernel.desktop.store, (state) => state.pinned.includes(app.id));
  const { offset, dragging, onPointerDown, consumeClick } = useGridDrag({
    enabled: true,
    onDrop: (delta) => onDrop(app.id, delta),
  });

  const showMenu = (clientX: number, clientY: number) => {
    onSelect(app.id, false);
    openContextMenu(kernel.shell, toLocal(clientX, clientY), [
      { id: "open", label: "Ouvrir", icon: SquareArrowOutUpRight, onSelect: () => kernel.apps.open(app.id) },
      {
        id: "new",
        label: "Nouvelle fenêtre",
        icon: AppWindow,
        disabled: app.singleton,
        onSelect: () => kernel.apps.open(app.id),
      },
      separator("s1"),
      pinned
        ? { id: "unpin", label: "Désépingler de la barre des tâches", icon: PinOff, onSelect: () => kernel.desktop.unpin(app.id) }
        : { id: "pin", label: "Épingler à la barre des tâches", icon: Pin, onSelect: () => kernel.desktop.pin(app.id) },
      { id: "remove", label: "Retirer du bureau", icon: Trash2, danger: true, onSelect: () => kernel.desktop.removeShortcut(app.id) },
    ]);
  };
  const longPress = useLongPress(showMenu);
  // Le carré doit contenir l'icône et deux lignes de libellé (2 × 15 px) sans rogner le texte :
  // la taille de l'icône s'adapte au côté du carré (padding 2 × 6 px, écart 4 px).
  const side = Math.min(tileSize, rect.height);
  const iconSize = Math.max(28, Math.min(46, side - 12 - 4 - 30));

  return (
    <button
      type="button"
      data-desktop-icon={app.id}
      aria-label={app.name}
      aria-pressed={selected}
      title={app.description || app.name}
      className={cn(
        // Le bouton couvre la cellule (zone de clic, alignement de la grille) ;
        // le surlignage est un carré de taille fixe (tileSize), contenu centré.
        "group absolute flex flex-col items-center text-center outline-none",
        dragging && "z-10 opacity-85",
      )}
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.width,
        height: rect.height,
        transform: offset ? `translate(${offset.x}px, ${offset.y}px)` : undefined,
        touchAction: "none",
      }}
      onPointerDown={(event) => {
        longPress.onPointerDown(event);
        onPointerDown(event);
      }}
      onPointerMove={longPress.onPointerMove}
      onPointerUp={longPress.onPointerUp}
      onPointerCancel={longPress.onPointerCancel}
      onClick={(event) => {
        if (consumeClick()) return;
        onSelect(app.id, event.ctrlKey || event.metaKey);
        if (tapToOpen) kernel.apps.open(app.id);
      }}
      onDoubleClick={() => kernel.apps.open(app.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter") kernel.apps.open(app.id);
        if (event.key === "Delete") kernel.desktop.removeShortcut(app.id);
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        showMenu(event.clientX, event.clientY);
      }}
    >
      <span
        className={cn(
          "flex max-w-full flex-none flex-col items-center justify-center gap-1 rounded-control p-1.5 transition-colors group-focus-visible:ring-2 group-focus-visible:ring-accent",
          selected ? "bg-white/18 ring-1 ring-white/25" : "group-hover:bg-white/10",
        )}
        style={{ width: tileSize, height: side }}
      >
        <span className="shrink-0">
          <AppIcon icon={app.icon} color={app.color} size={iconSize} />
        </span>
        <span className="line-clamp-2 max-w-full shrink-0 break-words text-xs font-medium leading-tight text-white [text-shadow:0_1px_3px_rgba(0,0,0,.65)]">
          {app.name}
        </span>
      </span>
    </button>
  );
});
