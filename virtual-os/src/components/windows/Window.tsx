import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { INSTANT, SPRINGS } from "@/components/animations/presets";
import type { Point, Rect, SnapZone, WindowState } from "@/core/types";
import { detectSnapZone, fitToArea, getDisplayRect, getSnapRect } from "@/core/window-manager";
import { useElementSize } from "@/hooks/useElementSize";
import { useShell } from "@/layouts/ShellContext";
import { WindowContext, useKernel, type WindowContextValue } from "@/sdk/context";
import { cn } from "@/utils/cn";
import { clamp } from "@/utils/math";
import { AppHost } from "./AppHost";
import { TitleBar } from "./TitleBar";

type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const DRAG_THRESHOLD = 4;

/**
 * Cadre de fenêtre : position, taille, animations, déplacement, redimensionnement, ancrage.
 * Toute la logique d'état passe par le WindowManager ; pendant un geste, la géométrie
 * est pilotée directement par des MotionValues (aucun rendu React par frame).
 */
export const Window = memo(function Window({ id }: { id: string }) {
  const kernel = useKernel();
  const wm = kernel.windows;
  const { toLocal, reducedMotion } = useShell();
  const titleId = useId();

  const liveWin = useStore(wm.store, (state) => state.windows[id]);
  const lastWin = useRef<WindowState | undefined>(liveWin);
  if (liveWin) lastWin.current = liveWin;
  const win = lastWin.current;

  const focused = useStore(wm.store, (state) => state.focusedId === id);
  const displayCtx = useStore(
    wm.store,
    useShallow((state) => ({ workArea: state.workArea, viewport: state.viewport, compact: state.compact })),
  );
  const zIndex = useStore(wm.store, () => wm.getStackOrder().indexOf(id) + 1);
  const hidden = useStore(wm.store, () => wm.isHidden(id));
  const blockedByModal = useStore(wm.store, (state) => Object.values(state.windows).some((other) => other.modalOf === id));

  const target: Rect = win ? getDisplayRect(win, displayCtx) : { x: 0, y: 0, width: 0, height: 0 };
  const x = useMotionValue(target.x);
  const y = useMotionValue(target.y);
  const width = useMotionValue(target.width);
  const height = useMotionValue(target.height);
  const interacting = useRef(false);
  const sectionRef = useRef<HTMLElement>(null);
  const [contentRef, contentSize] = useElementSize<HTMLDivElement>();

  // Anime vers la géométrie cible ; interrompt naturellement l'animation en cours.
  useEffect(() => {
    if (interacting.current) return;
    const transition = reducedMotion ? INSTANT : SPRINGS.window;
    const controls = [
      animate(x, target.x, transition),
      animate(y, target.y, transition),
      animate(width, target.width, transition),
      animate(height, target.height, transition),
    ];
    return () => controls.forEach((control) => control.stop());
  }, [target.x, target.y, target.width, target.height, reducedMotion, x, y, width, height]);

  // Donne le focus clavier à la fenêtre active.
  useEffect(() => {
    const element = sectionRef.current;
    if (focused && element && !element.contains(element.ownerDocument.activeElement)) {
      element.focus({ preventScroll: true });
    }
  }, [focused]);

  const currentRect = (): Rect => ({ x: x.get(), y: y.get(), width: width.get(), height: height.get() });

  const setInteracting = (value: boolean) => {
    interacting.current = value;
    kernel.shell.setState(value ? { interacting: true } : { interacting: false, snapPreview: null });
  };

  /** Ajoute les écouteurs de geste sur l'élément capturant le pointeur. */
  const trackPointer = (
    event: ReactPointerEvent<HTMLElement>,
    onMove: (point: Point, raw: PointerEvent) => void,
    onEnd: (cancelled: boolean) => void,
  ) => {
    const element = event.currentTarget;
    const pointerId = event.pointerId;
    element.setPointerCapture?.(pointerId);
    const move = (ev: PointerEvent) => {
      if (ev.pointerId === pointerId) onMove(toLocal(ev.clientX, ev.clientY), ev);
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", end);
      element.removeEventListener("pointercancel", end);
      if (element.hasPointerCapture?.(pointerId)) element.releasePointerCapture(pointerId);
      onEnd(ev.type === "pointercancel");
    };
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", end);
    element.addEventListener("pointercancel", end);
  };

  const beginDrag = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const current = wm.get(id);
      if (!current || event.button !== 0 || wm.state.compact || current.mode === "fullscreen") return;
      if ((event.target as HTMLElement).closest("[data-no-drag], button, input, textarea, select, a")) return;
      let origin = toLocal(event.clientX, event.clientY);
      let start = currentRect();
      let moved = false;
      let zone: SnapZone | "maximize" | null = null;
      const workArea = wm.state.workArea;

      trackPointer(
        event,
        (point) => {
          let dx = point.x - origin.x;
          let dy = point.y - origin.y;
          if (!moved) {
            if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
            moved = true;
            setInteracting(true);
            const win = wm.get(id);
            if (win && (win.mode === "maximized" || win.snap)) {
              // On "décroche" la fenêtre : elle reprend sa taille normale sous le curseur.
              const restored = fitToArea(win.bounds, workArea);
              const ratio = (origin.x - start.x) / Math.max(1, start.width);
              start = {
                x: point.x - restored.width * ratio,
                y: start.y,
                width: restored.width,
                height: restored.height,
              };
              origin = point;
              dx = 0;
              dy = 0;
              const transition = reducedMotion ? INSTANT : SPRINGS.snappy;
              animate(width, start.width, transition);
              animate(height, start.height, transition);
            }
          }
          x.set(start.x + dx);
          y.set(clamp(start.y + dy, workArea.y, workArea.y + workArea.height - 36));
          const win = wm.get(id);
          const detected = win?.resizable ? detectSnapZone(point, workArea) : null;
          const next = detected === "maximize" && !win?.maximizable ? null : detected;
          if (next !== zone) {
            zone = next;
            kernel.shell.setState({
              snapPreview: zone ? (zone === "maximize" ? workArea : getSnapRect(zone, workArea)) : null,
            });
          }
        },
        (cancelled) => {
          if (!moved) return;
          setInteracting(false);
          const win = wm.get(id);
          if (!win) return;
          wm.setBounds(id, { x: x.get(), y: y.get(), width: win.bounds.width, height: win.bounds.height });
          const finalZone: SnapZone | "maximize" | null = cancelled ? null : zone;
          if (finalZone === "maximize") wm.maximize(id);
          else if (finalZone) wm.snap(id, finalZone);
        },
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, wm, toLocal, reducedMotion],
  );

  const beginResize = (direction: ResizeDirection) => (event: ReactPointerEvent<HTMLElement>) => {
    const win = wm.get(id);
    if (!win || event.button !== 0) return;
    event.stopPropagation();
    const origin = toLocal(event.clientX, event.clientY);
    const start = currentRect();
    const { workArea } = wm.state;
    const maxW = win.maxSize?.width ?? Number.POSITIVE_INFINITY;
    const maxH = win.maxSize?.height ?? Number.POSITIVE_INFINITY;
    setInteracting(true);
    trackPointer(
      event,
      (point) => {
        const dx = point.x - origin.x;
        const dy = point.y - origin.y;
        let { x: nx, y: ny, width: nw, height: nh } = start;
        if (direction.includes("e")) nw = clamp(start.width + dx, win.minSize.width, maxW);
        if (direction.includes("s")) nh = clamp(start.height + dy, win.minSize.height, Math.min(maxH, workArea.y + workArea.height - start.y));
        if (direction.includes("w")) {
          nw = clamp(start.width - dx, win.minSize.width, maxW);
          nx = start.x + start.width - nw;
        }
        if (direction.includes("n")) {
          const bottom = start.y + start.height;
          nh = clamp(start.height - dy, win.minSize.height, Math.min(maxH, bottom - workArea.y));
          ny = bottom - nh;
        }
        x.set(nx);
        y.set(ny);
        width.set(nw);
        height.set(nh);
      },
      () => {
        setInteracting(false);
        wm.setBounds(id, currentRect());
      },
    );
  };

  const windowContext = useMemo<WindowContextValue>(
    () => ({ windowId: id, contentSize, beginDrag }),
    [id, contentSize, beginDrag],
  );

  if (!win) return null;
  const maximizedLike = win.mode === "maximized" || win.mode === "fullscreen" || displayCtx.compact;
  const canResize = win.resizable && !maximizedLike;

  return (
    <motion.section
      ref={sectionRef}
      role="dialog"
      aria-labelledby={titleId}
      aria-modal={win.modalOf ? true : undefined}
      tabIndex={-1}
      data-window-id={id}
      data-focused={focused}
      className={cn(
        "@container pointer-events-auto absolute left-0 top-0 flex flex-col overflow-hidden bg-window text-fg focus-visible:outline-none",
        maximizedLike ? "rounded-none" : "rounded-window",
        focused ? "shadow-window-active" : "shadow-window",
      )}
      style={{ x, y, width, height, zIndex, transformOrigin: "50% 100%" }}
      initial={reducedMotion ? false : { opacity: 0, scale: 0.94 }}
      animate={
        hidden
          ? { opacity: 0, scale: 0.88, pointerEvents: "none", transitionEnd: { visibility: "hidden" } }
          : { opacity: 1, scale: 1, visibility: "visible", pointerEvents: "auto" }
      }
      exit={{ opacity: 0, scale: 0.94, transition: reducedMotion ? INSTANT : { duration: 0.14 } }}
      transition={reducedMotion ? INSTANT : SPRINGS.window}
      onPointerDownCapture={() => {
        if (!focused) wm.focus(id);
      }}
    >
      {win.frame !== "none" && (
        <TitleBar win={win} titleId={titleId} focused={focused} compact={displayCtx.compact} onBeginDrag={beginDrag} />
      )}
      {win.frame === "none" && (
        <h2 id={titleId} className="sr-only">
          {win.title}
        </h2>
      )}
      <div ref={contentRef} className="vos-window-content relative min-h-0 flex-1 overflow-hidden">
        <WindowContext.Provider value={windowContext}>
          <AppHost appId={win.ownerId} windowId={id} args={win.args} />
        </WindowContext.Provider>
        {blockedByModal && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-black/25"
            onPointerDown={(event) => {
              event.stopPropagation();
              wm.focus(id);
            }}
          />
        )}
      </div>
      {canResize && <ResizeHandles onBegin={beginResize} />}
    </motion.section>
  );
});

const HANDLES: Array<{ dir: ResizeDirection; className: string; cursor: string }> = [
  { dir: "n", className: "inset-x-2 top-0 h-1.5", cursor: "ns-resize" },
  { dir: "s", className: "inset-x-2 bottom-0 h-1.5", cursor: "ns-resize" },
  { dir: "e", className: "inset-y-2 right-0 w-1.5", cursor: "ew-resize" },
  { dir: "w", className: "inset-y-2 left-0 w-1.5", cursor: "ew-resize" },
  { dir: "ne", className: "right-0 top-0 size-3", cursor: "nesw-resize" },
  { dir: "nw", className: "left-0 top-0 size-3", cursor: "nwse-resize" },
  { dir: "se", className: "bottom-0 right-0 size-4", cursor: "nwse-resize" },
  { dir: "sw", className: "bottom-0 left-0 size-3", cursor: "nesw-resize" },
];

function ResizeHandles({ onBegin }: { onBegin: (dir: ResizeDirection) => (event: ReactPointerEvent<HTMLElement>) => void }) {
  return (
    <>
      {HANDLES.map(({ dir, className, cursor }) => (
        <div
          key={dir}
          aria-hidden="true"
          className={cn("absolute z-10", className)}
          style={{ cursor, touchAction: "none" }}
          onPointerDown={onBegin(dir)}
        />
      ))}
    </>
  );
}
