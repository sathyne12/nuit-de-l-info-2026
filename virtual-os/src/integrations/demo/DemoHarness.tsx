import { useEffect, useMemo, useRef, useState } from "react";
import { MemoryStorageDriver, LocalStorageDriver } from "@/core/storage";
import type { Kernel } from "@/core/kernel";
import type { GameBridge, OSToGameEventMap, TabletState } from "@/core/types";
import { TABLET_STATES } from "@/core/types";
import { GameBridgeAdapter } from "@/integrations/game/GameBridgeAdapter";
import { VirtualOS } from "@/VirtualOS";
import { MockGameBridge } from "./MockGameBridge";
import { RESOLUTION_PRESETS } from "./presets";

type HarnessMode = "demo" | "game";

interface HudMessage {
  id: string;
  title: string;
  message: string;
}

const WELCOME_FLAG = "vos-harness:welcomed";

function readParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    mode: (params.get("mode") === "game" ? "game" : "demo") as HarnessMode,
    preset: params.get("res") ?? "fit",
    ephemeral: params.get("storage") === "memory",
  };
}

/**
 * Banc de test du mode DEMO : lance l'OS sans Babylon.js, simule des résolutions,
 * l'état de la tablette et un "jeu" factice (mode GAME simulé via GameBridgeAdapter).
 */
export function DemoHarness() {
  const initial = useMemo(readParams, []);
  const [mode, setMode] = useState<HarnessMode>(initial.mode);
  const [presetId, setPresetId] = useState(initial.preset);
  const [rotated, setRotated] = useState(false);
  const [toolbarOpen, setToolbarOpen] = useState(true);
  const [hud, setHud] = useState<HudMessage[]>([]);
  const [tabletState, setTabletState] = useState<TabletState>(mode === "demo" ? "FULLSCREEN" : "CLOSED");
  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState({ width: 0, height: 0 });

  // Un bridge par mode ; changer de mode remonte l'OS (clé React).
  const bridge = useMemo<GameBridge>(() => {
    if (mode === "demo") return new MockGameBridge({ initialTabletState: "FULLSCREEN" });
    return new GameBridgeAdapter({
      initialTabletState: "CLOSED",
      playerProvider: () => ({ id: "player_game", name: "Joueur (jeu simulé)", data: { level: 3 } }),
    });
  }, [mode]);

  const storage = useMemo(
    () => (initial.ephemeral ? new MemoryStorageDriver() : new LocalStorageDriver(`vos-${mode}`)),
    [mode, initial.ephemeral],
  );

  // Écoute des messages OS → jeu (HUD, demandes d'état de la tablette).
  useEffect(() => {
    const onMessage = <K extends keyof OSToGameEventMap>(type: K, payload: OSToGameEventMap[K]) => {
      if (type === "notification:hud") {
        const data = payload as OSToGameEventMap["notification:hud"];
        setHud((current) => [...current, { id: data.id, title: data.title, message: data.message }].slice(-3));
        setTimeout(() => setHud((current) => current.filter((item) => item.id !== data.id)), 4500);
      }
    };
    if (bridge instanceof MockGameBridge) {
      const offSent = bridge.onSent((message) => onMessage(message.type, message.payload));
      const offState = bridge.on("tablet:state", ({ state }) => setTabletState(state));
      setTabletState(bridge.getTabletState());
      return () => {
        offSent();
        offState();
      };
    }
    if (bridge instanceof GameBridgeAdapter) {
      // Le "jeu" simulé : il obéit aux demandes de l'OS et anime la tablette.
      const host = bridge.host;
      const offAny = host.onAny((type, payload) => onMessage(type, payload));
      const offRequest = host.on("tablet:request", ({ state }) => animateTablet(bridge, state));
      const offState = bridge.on("tablet:state", ({ state }) => setTabletState(state));
      setTabletState(bridge.getTabletState());
      return () => {
        offAny();
        offRequest();
        offState();
      };
    }
  }, [bridge]);

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setStage({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("mode", mode);
    url.searchParams.set("res", presetId);
    window.history.replaceState(null, "", url);
  }, [mode, presetId]);

  const preset = RESOLUTION_PRESETS.find((item) => item.id === presetId) ?? RESOLUTION_PRESETS[0]!;
  const fit = preset.id === "fit";
  const width = fit ? stage.width : rotated ? preset.height : preset.width;
  const height = fit ? stage.height : rotated ? preset.width : preset.height;
  const scale = fit || !width || !height ? 1 : Math.min(1, (stage.width - 24) / width, (stage.height - 24) / height);

  const setState = (state: TabletState) => {
    if (bridge instanceof MockGameBridge) bridge.setTabletState(state);
    else if (bridge instanceof GameBridgeAdapter) animateTablet(bridge, state);
  };

  const onReady = (kernel: Kernel) => {
    if (!localStorage.getItem(`${WELCOME_FLAG}:${mode}`)) {
      localStorage.setItem(`${WELCOME_FLAG}:${mode}`, "1");
      kernel.apps.open("welcome");
    }
  };

  return (
    <div className="flex h-dvh w-dvw flex-col overflow-hidden bg-neutral-950 font-sans text-[13px] text-neutral-200">
      {toolbarOpen && (
        <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/10 bg-neutral-900 px-3 py-2">
          <strong className="text-neutral-100">Banc de test</strong>
          <label className="flex items-center gap-2">
            Mode
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value as HarnessMode)}
              className="rounded border border-white/15 bg-neutral-800 px-2 py-1"
            >
              <option value="demo">DEMO (MockGameBridge)</option>
              <option value="game">GAME simulé (GameBridgeAdapter)</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            Résolution
            <select
              value={presetId}
              onChange={(event) => setPresetId(event.target.value)}
              className="rounded border border-white/15 bg-neutral-800 px-2 py-1"
            >
              {RESOLUTION_PRESETS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" disabled={fit} onClick={() => setRotated(!rotated)} className="rounded border border-white/15 px-2 py-1 hover:bg-white/10 disabled:opacity-40">
            ⟲ Pivoter
          </button>
          <span className="text-neutral-400 tabular-nums">
            {Math.round(width)}×{Math.round(height)}
            {scale < 1 ? ` · affiché à ${Math.round(scale * 100)} %` : ""}
          </span>
          <div className="flex items-center gap-1">
            <span className="mr-1 text-neutral-400">Tablette</span>
            {TABLET_STATES.map((state) => (
              <button
                key={state}
                type="button"
                onClick={() => setState(state)}
                className={`rounded px-2 py-1 font-mono text-[11px] ${tabletState === state ? "bg-rose-600 text-white" : "border border-white/15 hover:bg-white/10"}`}
              >
                {state}
              </button>
            ))}
          </div>
          {bridge instanceof GameBridgeAdapter && (
            <button
              type="button"
              onClick={() =>
                bridge.host.emit("notification", {
                  title: "Message du jeu",
                  message: `Envoyé par le jeu simulé à ${new Date().toLocaleTimeString()}`,
                  type: "info",
                })
              }
              className="rounded border border-white/15 px-2 py-1 hover:bg-white/10"
            >
              Jeu → notification
            </button>
          )}
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!window.confirm("Effacer les données sauvegardées de ce mode et recharger ?")) return;
                Object.keys(localStorage)
                  .filter((key) => key.startsWith(`vos-${mode}:`) || key.startsWith(WELCOME_FLAG))
                  .forEach((key) => localStorage.removeItem(key));
                window.location.reload();
              }}
              className="rounded border border-white/15 px-2 py-1 hover:bg-white/10"
            >
              Réinitialiser les données
            </button>
            <button type="button" onClick={() => setToolbarOpen(false)} className="rounded px-2 py-1 hover:bg-white/10" aria-label="Masquer la barre">
              ✕
            </button>
          </div>
        </header>
      )}
      {!toolbarOpen && (
        <button
          type="button"
          onClick={() => setToolbarOpen(true)}
          className="fixed right-2 top-2 z-50 rounded bg-neutral-800/80 px-2 py-1 text-xs text-neutral-200 hover:bg-neutral-700"
        >
          Banc de test
        </button>
      )}

      <div ref={stageRef} className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        {width > 0 && height > 0 && (
          <div style={{ width: width * scale, height: height * scale }} className="relative shrink-0">
            <div
              style={{ width, height, transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: "0 0" }}
              className={fit ? "absolute inset-0" : "absolute left-0 top-0 overflow-hidden rounded-lg ring-1 ring-white/10"}
            >
              <VirtualOS key={mode} mode={mode} bridge={bridge} storage={storage} onReady={onReady} />
            </div>
          </div>
        )}

        {/* Simulation de la vue jeu quand la tablette est rangée. */}
        {tabletState === "CLOSED" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-[#3a2a3f] via-[#a0573f] to-[#d99460] text-white">
            <div className="text-lg font-semibold drop-shadow">Vue du jeu (simulée)</div>
            <p className="max-w-sm text-center text-sm text-white/80">
              La tablette est rangée : l'OS reste monté en arrière-plan (fenêtres et données conservées).
            </p>
            <button type="button" onClick={() => setState("OPENING")} className="rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-white">
              Sortir la tablette
            </button>
          </div>
        )}

        {/* HUD du jeu : notifications reçues pendant que la tablette est rangée. */}
        <div className="pointer-events-none absolute left-4 top-4 flex w-72 flex-col gap-2">
          {hud.map((item) => (
            <div key={item.id} className="rounded-md border border-white/20 bg-black/60 px-3 py-2 text-white shadow-lg backdrop-blur">
              <div className="text-[10px] uppercase tracking-wider text-rose-300">HUD · notification</div>
              <div className="text-sm font-semibold">{item.title}</div>
              {item.message && <div className="text-xs text-white/75">{item.message}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Animation factice côté "jeu" : OPENING → FULLSCREEN, CLOSING → CLOSED. */
function animateTablet(bridge: GameBridgeAdapter, state: TabletState) {
  const host = bridge.host;
  if (state === "FULLSCREEN" || state === "OPENING") {
    host.setTabletState("OPENING");
    setTimeout(() => host.setTabletState("FULLSCREEN"), 400);
  } else if (state === "CLOSED" || state === "CLOSING") {
    host.setTabletState("CLOSING");
    setTimeout(() => host.setTabletState("CLOSED"), 400);
  } else {
    host.setTabletState(state);
  }
}
