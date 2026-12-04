import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { MotionConfig, useReducedMotion } from "motion/react";
import { useStore } from "zustand";
import { applications } from "@/applications";
import { DEFAULT_IDENTITY, type OSIdentity } from "@/config/identity";
import { createKernel, closeOverlays, type Kernel } from "@/core/kernel";
import type { StorageDriver } from "@/core/storage";
import type { AppManifest, GameBridge, OSMode, Point, WidgetManifest } from "@/core/types";
import { BootScreen } from "@/desktop/BootScreen";
import { Shell } from "@/layouts/Shell";
import { ShellContext, type ShellContextValue } from "@/layouts/ShellContext";
import { useShortcuts } from "@/layouts/useShortcuts";
import { KernelContext, OSContext } from "@/sdk/context";
import { createOSApi } from "@/sdk/createOSApi";
import { readableForeground } from "@/themes/accents";
import { widgets as builtinWidgets } from "@/widgets";
import "@/themes/index.css";

export interface VirtualOSProps {
  /** "demo" : navigateur autonome avec outils de test ; "game" : intégration au jeu. */
  mode: OSMode;
  /** Implémentation du GameBridge (MockGameBridge en démo, GameBridgeAdapter en jeu). */
  bridge: GameBridge;
  /** Pilote de stockage (défaut : localStorage). */
  storage?: StorageDriver;
  /** Surcharge de l'identité (nom, logo…). */
  identity?: Partial<OSIdentity>;
  /** Applications installées (défaut : applications découvertes dans src/applications). */
  apps?: AppManifest[];
  /** Widgets disponibles (défaut : widgets découverts dans src/widgets). */
  widgets?: WidgetManifest[];
  /** Noyau pré-créé (avancé) : permet de piloter l'OS depuis l'extérieur. */
  kernel?: Kernel;
  presentingBoot?: boolean;
  onReady?: (kernel: Kernel) => void;
  className?: string;
  style?: CSSProperties;
}

const MIN_BOOT_MS = 650;

/**
 * Point d'entrée de l'OS. Se monte dans n'importe quel conteneur (page, overlay
 * au-dessus d'un canvas, HtmlMesh Babylon.js) et s'adapte à ses dimensions réelles.
 *
 * Les props `mode`, `bridge`, `storage`, `apps` et `widgets` sont lues au montage :
 * changer de configuration nécessite de remonter le composant (prop `key`).
 */
export function VirtualOS(props: VirtualOSProps) {
  const { onReady, className, style } = props;
  const identity = useMemo<OSIdentity>(() => ({ ...DEFAULT_IDENTITY, ...props.identity }), [props.identity]);
  const [kernel] = useState(
    () =>
      props.kernel ??
      createKernel({
        mode: props.mode,
        bridge: props.bridge,
        storage: props.storage,
        apps: props.apps ?? applications,
        widgets: props.widgets ?? builtinWidgets,
        info: { name: identity.name, version: identity.version },
      }),
  );
  const systemOS = useMemo(() => createOSApi(kernel), [kernel]);
  const rootRef = useRef<HTMLDivElement>(null);
  const [booted, setBooted] = useState(false);
  const status = useStore(kernel.status, (state) => state.status);
  const error = useStore(kernel.status, (state) => state.error);

  // Démarrage / arrêt du noyau (réversible : compatible StrictMode).
  useEffect(() => {
    const started = performance.now();
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    kernel
      .start()
      .then(() => {
        if (cancelled) return;
        onReady?.(kernel);
        const wait = identity.bootScreen ? Math.max(0, MIN_BOOT_MS - (performance.now() - started)) : 0;
        timer = setTimeout(() => setBooted(true), wait);
      })
      .catch((err) => console.error("[VirtualOS] Échec du démarrage", err));
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      kernel.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kernel]);

  // Dimensions réelles du conteneur (jamais window.innerWidth).
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => {
      const width = root.clientWidth;
      const height = root.clientHeight;
      if (!width || !height) return;
      const rect = root.getBoundingClientRect();
      const scale = root.offsetWidth ? rect.width / root.offsetWidth : 1;
      kernel.setViewport(width, height, scale || 1);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [kernel]);

  useShortcuts(kernel, rootRef);

  const settings = useStore(kernel.settings.store);
  const viewport = useStore(kernel.display.store, (state) => state.viewport);
  const tabletState = useStore(kernel.display.store, (state) => state.tabletState);
  const interacting = useStore(kernel.shell, (state) => state.interacting);
  const systemReduced = useReducedMotion() ?? false;
  const prefersDark = usePrefersDark();
  const reducedMotion = settings.animations === "off" || (settings.animations === "system" && systemReduced);
  const theme = settings.theme === "system" ? (prefersDark ? "dark" : "light") : settings.theme;

  const toLocal = useCallback((clientX: number, clientY: number): Point => {
    const root = rootRef.current;
    if (!root) return { x: clientX, y: clientY };
    const rect = root.getBoundingClientRect();
    const scaleX = root.offsetWidth ? rect.width / root.offsetWidth : 1;
    const scaleY = root.offsetHeight ? rect.height / root.offsetHeight : 1;
    return { x: (clientX - rect.left) / (scaleX || 1), y: (clientY - rect.top) / (scaleY || 1) };
  }, []);

  const shellValue = useMemo<ShellContextValue>(
    () => ({ rootRef, identity, toLocal, reducedMotion }),
    [identity, toLocal, reducedMotion],
  );

  const rootStyle = {
    ...style,
    "--os-accent": settings.accentColor,
    "--os-accent-fg": readableForeground(settings.accentColor),
    "--os-ui-scale": viewport.layout.uiScale,
  } as CSSProperties;

  const ready = status === "ready";

  return (
    <div
      ref={rootRef}
      className={["vos-root", className].filter(Boolean).join(" ")}
      style={rootStyle}
      data-theme={theme}
      data-mode={kernel.mode}
      data-breakpoint={viewport.layout.breakpoint}
      data-tablet-state={tabletState}
      data-motion={reducedMotion ? "off" : "on"}
      data-interacting={interacting}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDownCapture={(event) => {
        const target = event.target as HTMLElement;
        const shell = kernel.shell.getState();
        if ((shell.startMenuOpen || shell.notificationCenterOpen) && !target.closest("[data-shell-panel], [data-shell-toggle], [role=menu]")) {
          closeOverlays(kernel.shell);
        }
      }}
    >
      <KernelContext.Provider value={kernel}>
        <OSContext.Provider value={systemOS}>
          <ShellContext.Provider value={shellValue}>
            <MotionConfig reducedMotion={reducedMotion ? "always" : "never"}>
              {ready && <Shell />}
              <BootScreen visible={!booted || Boolean(props.presentingBoot)} />
              {status === "error" && (
                <div role="alert" className="absolute inset-0 z-[70] flex items-center justify-center bg-os-bg p-6 text-center text-sm text-danger">
                  Échec du démarrage : {error}
                </div>
              )}
            </MotionConfig>
          </ShellContext.Provider>
        </OSContext.Provider>
      </KernelContext.Provider>
    </div>
  );
}

function usePrefersDark(): boolean {
  const query = useMemo(
    () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null),
    [],
  );
  const [dark, setDark] = useState(query?.matches ?? true);
  useEffect(() => {
    if (!query) return;
    const onChange = (event: MediaQueryListEvent) => setDark(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [query]);
  return dark;
}
