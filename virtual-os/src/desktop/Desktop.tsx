import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownAZ, Image, LayoutGrid, Settings, Wrench } from "lucide-react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { openContextMenu, separator } from "@/components/menus/menuActions";
import { OccupancyGrid, resolveGridLayout, type GridItemInput } from "@/core/desktop";
import type { MenuItem } from "@/core/kernel";
import type { AppDefinition, Point, Rect, WidgetDefinition, WidgetInstance } from "@/core/types";
import { useLongPress } from "@/hooks/useLongPress";
import { useShell } from "@/layouts/ShellContext";
import { useKernel } from "@/sdk/context";
import { getWallpaperBackground } from "@/themes/wallpapers";
import { clamp } from "@/utils/math";
import { registerDesktopDrop } from "./appDrag";
import { DesktopIcon } from "./DesktopIcons";
import { DesktopWidget } from "./DesktopWidget";

/**
 * Bureau : fond d'écran, grille de placement (icônes + widgets), sélection, menu contextuel.
 * La grille est recalculée depuis les dimensions réelles du conteneur.
 */
export function Desktop() {
  const kernel = useKernel();
  const { toLocal } = useShell();
  const settings = useStore(kernel.settings.store, useShallow((s) => ({ wallpaper: s.wallpaper, custom: s.customWallpaperUrl })));
  const layout = useStore(kernel.desktop.store);
  const apps = useStore(kernel.registry.store, (state) => state.items);
  const widgetDefs = useStore(kernel.widgets.store, (state) => state.items);
  const viewport = useStore(kernel.display.store, (state) => state.viewport);
  const appDrag = useStore(kernel.shell, (state) => state.appDrag);
  const [selection, setSelection] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { cell, tileSize, padding, columns, rows, workHeight } = useMemo(() => {
    const metrics = viewport.layout;
    const height = viewport.height - metrics.taskbarHeight;
    const pad = metrics.gridPadding;
    const base = metrics.iconCell;
    const availableWidth = viewport.width - pad * 2;
    const availableHeight = height - pad * 2;
    const columns = Math.max(1, Math.floor(availableWidth / base.width));
    const rows = Math.max(1, Math.floor(availableHeight / base.height));
    return {
      // Les cellules sont étirées pour occuper toute la surface : sans cela, le reste
      // de la division laisse une bande inaccessible à droite et en bas.
      cell: {
        width: availableWidth >= base.width ? availableWidth / columns : base.width,
        height: availableHeight >= base.height ? availableHeight / rows : base.height,
      },
      // Taille visuelle d'une icône (carré de sélection), indépendante de l'étirement.
      tileSize: base.width,
      padding: pad,
      workHeight: height,
      columns,
      rows,
    };
  }, [viewport]);

  const shortcutApps = useMemo(() => {
    const byId = new Map(apps.map((app) => [app.id, app]));
    return layout.shortcuts
      .map((id) => byId.get(id))
      .filter((app): app is AppDefinition => Boolean(app && !app.hidden && kernel.registry.isAvailable(app.id, kernel.mode)));
  }, [apps, layout.shortcuts, kernel]);

  const widgets = useMemo(() => {
    // Un widget réservé à un autre mode (ex. widget de test hors démo) n'est pas affiché.
    const byId = new Map(widgetDefs.filter((def) => kernel.widgets.isAvailable(def.id, kernel.mode)).map((def) => [def.id, def]));
    return layout.widgets
      .map((instance) => ({ instance, definition: byId.get(instance.widgetId) }))
      .filter((entry): entry is { instance: WidgetInstance; definition: WidgetDefinition } => Boolean(entry.definition));
  }, [widgetDefs, layout.widgets, kernel]);

  const resolved = useMemo(() => {
    const items: GridItemInput[] = [
      ...widgets.map(({ instance, definition }) => ({
        id: instance.instanceId,
        position: instance.position,
        size: instance.size,
        // Sur un petit écran, le widget est réduit plutôt que repoussé hors de la zone visible.
        minSize: definition.minSize,
        flow: "end" as const,
      })),
      ...shortcutApps.map((app) => ({
        id: app.id,
        position: layout.iconPositions[app.id] ?? null,
        size: { columns: 1, rows: 1 },
        flow: "start" as const,
      })),
    ];
    return new Map(resolveGridLayout(items, columns, rows).map((item) => [item.id, item]));
  }, [widgets, shortcutApps, layout.iconPositions, columns, rows]);

  const rectOf = useCallback(
    (id: string): Rect => {
      const item = resolved.get(id);
      if (!item) return { x: 0, y: 0, width: cell.width, height: cell.height };
      return {
        x: padding + item.col * cell.width,
        y: padding + item.row * cell.height,
        width: item.columns * cell.width,
        height: item.rows * cell.height,
      };
    },
    [resolved, padding, cell],
  );

  /** Convertit un déplacement en pixels en cellule libre la plus proche. */
  const dropTarget = useCallback(
    (id: string, delta: Point) => {
      const item = resolved.get(id);
      if (!item) return null;
      const grid = new OccupancyGrid(columns, rows);
      resolved.forEach((other) => {
        if (other.id !== id && other.row < rows) grid.occupy(other.id, other.col, other.row, other);
      });
      const target = {
        col: clamp(Math.round(item.col + delta.x / cell.width), 0, columns - item.columns),
        row: clamp(Math.round(item.row + delta.y / cell.height), 0, Math.max(0, rows - item.rows)),
      };
      return grid.findNearest(target, item, id);
    },
    [resolved, columns, rows, cell],
  );

  /** Case libre la plus proche d'un point (coordonnées de l'OS) : là où atterrit une application tirée du menu Démarrer. */
  const cellAt = useCallback(
    (appId: string, point: Point) => {
      const scrollTop = scrollRef.current?.scrollTop ?? 0;
      const grid = new OccupancyGrid(columns, rows);
      resolved.forEach((other) => {
        if (other.id !== appId && other.row < rows) grid.occupy(other.id, other.col, other.row, other);
      });
      const target = {
        col: clamp(Math.floor((point.x - padding) / cell.width), 0, columns - 1),
        row: clamp(Math.floor((point.y + scrollTop - padding) / cell.height), 0, rows - 1),
      };
      return grid.findNearest(target, { columns: 1, rows: 1 }, appId);
    },
    [resolved, columns, rows, cell, padding],
  );

  useEffect(
    () =>
      registerDesktopDrop(kernel.shell, (appId, point) => {
        const target = cellAt(appId, point);
        if (!target) return;
        if (kernel.desktop.hasShortcut(appId)) kernel.desktop.moveIcon(appId, target);
        else kernel.desktop.addShortcut(appId, target);
        setSelection([appId]);
      }),
    [kernel, cellAt],
  );

  const dropPreview = appDrag?.overDesktop ? cellAt(appDrag.appId, appDrag.point) : null;

  const onIconDrop = useCallback(
    (appId: string, delta: Point) => {
      const target = dropTarget(appId, delta);
      if (target) kernel.desktop.moveIcon(appId, target);
    },
    [dropTarget, kernel],
  );
  const onWidgetMove = useCallback(
    (instanceId: string, delta: Point) => {
      const target = dropTarget(instanceId, delta);
      if (target) kernel.desktop.moveWidget(instanceId, target);
    },
    [dropTarget, kernel],
  );
  const onSelect = useCallback((appId: string, additive: boolean) => {
    setSelection((current) =>
      additive ? (current.includes(appId) ? current.filter((id) => id !== appId) : [...current, appId]) : [appId],
    );
  }, []);

  const desktopMenu = (clientX: number, clientY: number) => {
    const items: MenuItem[] = [
      { id: "widgets", label: "Ajouter des widgets…", icon: LayoutGrid, onSelect: () => kernel.shell.setState({ widgetLibraryOpen: true }) },
      { id: "arrange", label: "Organiser les icônes", icon: ArrowDownAZ, onSelect: () => kernel.desktop.arrangeIcons() },
      separator("s1"),
      { id: "wallpaper", label: "Changer le fond d'écran", icon: Image, onSelect: () => kernel.apps.open("settings", { args: { section: "appearance" } }) },
      { id: "settings", label: "Paramètres", icon: Settings, onSelect: () => kernel.apps.open("settings") },
    ];
    if (kernel.apps.get("devtools")) {
      items.push({ id: "devtools", label: "Outils de développement", icon: Wrench, onSelect: () => kernel.apps.open("devtools") });
    }
    openContextMenu(kernel.shell, toLocal(clientX, clientY), items, "desktop");
  };
  const longPress = useLongPress(desktopMenu);

  // Navigation clavier entre les icônes (flèches).
  const onKeyDown = (event: React.KeyboardEvent) => {
    const keys: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    const move = keys[event.key];
    if (!move || shortcutApps.length === 0) return;
    event.preventDefault();
    const currentId = selection[selection.length - 1] ?? shortcutApps[0]!.id;
    const current = resolved.get(currentId);
    if (!current) return;
    let best: { id: string; score: number } | null = null;
    for (const app of shortcutApps) {
      const other = resolved.get(app.id);
      if (!other || app.id === currentId) continue;
      const dx = other.col - current.col;
      const dy = other.row - current.row;
      if (Math.sign(dx) !== move[0] && move[0] !== 0) continue;
      if (Math.sign(dy) !== move[1] && move[1] !== 0) continue;
      const score = Math.abs(dx) + Math.abs(dy) + (move[0] === 0 ? Math.abs(dx) * 3 : Math.abs(dy) * 3);
      if (!best || score < best.score) best = { id: app.id, score };
    }
    const nextId = best?.id ?? currentId;
    setSelection([nextId]);
    event.currentTarget.querySelector<HTMLElement>(`[data-desktop-icon="${nextId}"]`)?.focus();
  };

  const tapToOpen = viewport.layout.breakpoint === "compact";
  const contentHeight = Math.max(
    workHeight,
    ...[...resolved.values()].map((item) => padding * 2 + (item.row + item.rows) * cell.height),
  );

  return (
    <div className="absolute inset-0 z-0" style={{ background: getWallpaperBackground(settings.wallpaper, settings.custom) }}>
      <div
        ref={scrollRef}
        role="region"
        aria-label="Bureau"
        data-desktop-drop=""
        className="vos-desktop-scroll absolute inset-x-0 top-0"
        style={{ height: workHeight, touchAction: "pan-y" }}
        onPointerDown={(event) => {
          longPress.onPointerDown(event);
          if (event.target === event.currentTarget || (event.target as HTMLElement).dataset.desktopSurface) setSelection([]);
        }}
        onPointerMove={longPress.onPointerMove}
        onPointerUp={longPress.onPointerUp}
        onPointerCancel={longPress.onPointerCancel}
        onContextMenu={(event) => {
          event.preventDefault();
          desktopMenu(event.clientX, event.clientY);
        }}
        onKeyDown={onKeyDown}
      >
        {/* overflow: clip : un élément glissé hors champ est rogné au lieu d'agrandir la zone de défilement. */}
        <div data-desktop-surface="true" className="relative w-full overflow-clip" style={{ height: contentHeight }}>
          {widgets.map(({ instance, definition }) => {
            const item = resolved.get(instance.instanceId);
            return (
              <DesktopWidget
                key={instance.instanceId}
                instance={instance}
                definition={definition}
                rect={rectOf(instance.instanceId)}
                gridSize={item ? { columns: item.columns, rows: item.rows } : instance.size}
                cell={cell}
                onMove={onWidgetMove}
              />
            );
          })}
          {dropPreview && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute flex items-start justify-center"
              style={{ left: padding + dropPreview.col * cell.width, top: padding + dropPreview.row * cell.height, width: cell.width, height: cell.height }}
            >
              <span className="rounded-control border-2 border-dashed border-white/60 bg-white/10" style={{ width: tileSize, height: Math.min(tileSize, cell.height) }} />
            </div>
          )}
          {shortcutApps.map((app) => (
            <DesktopIcon
              key={app.id}
              app={app}
              rect={rectOf(app.id)}
              tileSize={tileSize}
              selected={selection.includes(app.id)}
              tapToOpen={tapToOpen}
              onSelect={onSelect}
              onDrop={onIconDrop}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
