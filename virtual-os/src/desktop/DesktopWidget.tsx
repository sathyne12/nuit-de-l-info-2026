import { memo, Suspense, useEffect, useMemo, useState } from "react";
import { MoreHorizontal, Settings2, Trash2 } from "lucide-react";
import { openContextMenu } from "@/components/menus/menuActions";
import { Spinner } from "@/components/ui/controls";
import { ErrorBoundary } from "@/components/windows/ErrorBoundary";
import { resolveComponent } from "@/components/windows/resolveComponent";
import type { GridSize, Point, Rect, WidgetDefinition, WidgetInstance } from "@/core/types";
import { useLongPress } from "@/hooks/useLongPress";
import { useShell } from "@/layouts/ShellContext";
import { OSContext, WidgetContext, useKernel, type WidgetContextValue } from "@/sdk/context";
import { createOSApi } from "@/sdk/createOSApi";
import { cn } from "@/utils/cn";
import { useGridDrag } from "./useGridDrag";

interface DesktopWidgetProps {
  instance: WidgetInstance;
  definition: WidgetDefinition;
  rect: Rect;
  gridSize: GridSize;
  cell: { width: number; height: number };
  onMove: (instanceId: string, delta: Point) => void;
}

const GAP = 8;

/** Cadre d'un widget sur le bureau : rendu isolé, déplacement, redimensionnement, menu. */
export const DesktopWidget = memo(function DesktopWidget({ instance, definition, rect, gridSize, cell, onMove }: DesktopWidgetProps) {
  const kernel = useKernel();
  const { toLocal } = useShell();
  const os = useMemo(
    () => createOSApi(kernel, { kind: "widget", widgetId: definition.id, instanceId: instance.instanceId }),
    [kernel, definition.id, instance.instanceId],
  );
  useEffect(() => () => os.dispose(), [os]);
  const Component = resolveComponent(definition);
  const [resizePreview, setResizePreview] = useState<GridSize | null>(null);
  const { offset, dragging, onPointerDown } = useGridDrag({
    enabled: definition.movable,
    onDrop: (delta) => onMove(instance.instanceId, delta),
  });

  const effectiveSize = resizePreview ?? gridSize;
  const pixelSize = {
    width: effectiveSize.columns * cell.width - GAP,
    height: effectiveSize.rows * cell.height - GAP,
  };
  const contextValue = useMemo<WidgetContextValue>(
    () => ({ instance, definition, gridSize, pixelSize: { width: gridSize.columns * cell.width - GAP, height: gridSize.rows * cell.height - GAP } }),
    [instance, definition, gridSize, cell.width, cell.height],
  );

  const showMenu = (clientX: number, clientY: number) => {
    openContextMenu(kernel.shell, toLocal(clientX, clientY), [
      {
        id: "configure",
        label: "Configurer",
        icon: Settings2,
        disabled: !definition.ConfigComponent,
        onSelect: () => kernel.shell.setState({ configuringWidget: instance.instanceId }),
      },
      { id: "remove", label: "Supprimer le widget", icon: Trash2, danger: true, onSelect: () => kernel.desktop.removeWidget(instance.instanceId) },
    ]);
  };
  const longPress = useLongPress(showMenu);

  const beginResize = (event: React.PointerEvent<HTMLElement>) => {
    event.stopPropagation();
    const element = event.currentTarget;
    const pointerId = event.pointerId;
    element.setPointerCapture?.(pointerId);
    const start = toLocal(event.clientX, event.clientY);
    const compute = (ev: PointerEvent): GridSize => {
      const point = toLocal(ev.clientX, ev.clientY);
      const columns = Math.round((rect.width + GAP + point.x - start.x) / cell.width);
      const rows = Math.round((rect.height + GAP + point.y - start.y) / cell.height);
      return {
        columns: Math.min(definition.maxSize.columns, Math.max(definition.minSize.columns, columns)),
        rows: Math.min(definition.maxSize.rows, Math.max(definition.minSize.rows, rows)),
      };
    };
    const move = (ev: PointerEvent) => setResizePreview(compute(ev));
    const end = (ev: PointerEvent) => {
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", end);
      element.removeEventListener("pointercancel", end);
      setResizePreview(null);
      if (ev.type === "pointerup") kernel.desktop.resizeWidget(instance.instanceId, compute(ev));
    };
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", end);
    element.addEventListener("pointercancel", end);
  };

  return (
    <div
      role="group"
      aria-label={`Widget ${definition.name}`}
      data-widget-id={instance.instanceId}
      className={cn(
        "vos-glass group absolute overflow-hidden rounded-panel text-fg shadow-widget transition-[box-shadow,opacity]",
        dragging && "z-10 opacity-90 shadow-popover",
      )}
      style={{
        left: rect.x + GAP / 2,
        top: rect.y + GAP / 2,
        width: pixelSize.width,
        height: pixelSize.height,
        transform: offset ? `translate(${offset.x}px, ${offset.y}px)` : undefined,
        touchAction: definition.movable ? "none" : undefined,
        cursor: definition.movable ? "grab" : undefined,
      }}
      onPointerDown={(event) => {
        longPress.onPointerDown(event);
        onPointerDown(event);
      }}
      onPointerMove={longPress.onPointerMove}
      onPointerUp={longPress.onPointerUp}
      onPointerCancel={longPress.onPointerCancel}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        showMenu(event.clientX, event.clientY);
      }}
    >
      <OSContext.Provider value={os}>
        <WidgetContext.Provider value={contextValue}>
          <ErrorBoundary
            onError={(error) => console.error(`[widget:${definition.id}]`, error)}
            fallback={(error, reset) => (
              <button type="button" onClick={reset} className="flex size-full flex-col items-center justify-center gap-1 p-2 text-center text-xs text-fg-muted">
                <span className="font-medium text-danger">Widget en erreur</span>
                <span className="line-clamp-2">{error.message}</span>
                <span className="text-fg-subtle">Cliquer pour relancer</span>
              </button>
            )}
          >
            <Suspense fallback={<div className="flex size-full items-center justify-center"><Spinner /></div>}>
              {Component && <Component />}
            </Suspense>
          </ErrorBoundary>
        </WidgetContext.Provider>
      </OSContext.Provider>

      <button
        type="button"
        data-no-drag
        aria-label={`Options du widget ${definition.name}`}
        onClick={(event) => showMenu(event.clientX, event.clientY)}
        className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-chip bg-black/25 text-white opacity-0 transition-opacity hover:bg-black/40 focus-visible:opacity-100 group-hover:opacity-100 compact:opacity-70"
      >
        <MoreHorizontal size={14} />
      </button>
      {definition.resizable && (
        <div
          data-no-drag
          aria-hidden="true"
          onPointerDown={beginResize}
          className="absolute bottom-0 right-0 size-4 cursor-nwse-resize opacity-0 transition-opacity group-hover:opacity-100"
          style={{ touchAction: "none", background: "linear-gradient(135deg, transparent 50%, var(--os-border-strong) 50%)" }}
        />
      )}
      {resizePreview && (
        <div className="pointer-events-none absolute inset-0 rounded-panel ring-2 ring-accent ring-inset" />
      )}
    </div>
  );
});
