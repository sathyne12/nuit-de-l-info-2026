import { createStore, type StoreApi } from "zustand/vanilla";
import { useStore } from "zustand";
import type { Kernel } from "@/core/kernel";
import type { JsonValue } from "@/core/types";
import { applyAction, buildAlerts, createInitialState, tick } from "./engine";
import { VITAL_NEED_IDS } from "./config";
import type { VitalNeedId, VitalNeedsAction, VitalNeedsState } from "./types";

export interface VitalNeedsRuntime extends VitalNeedsState {
  setNeed(id: VitalNeedId, value: number): void;
  dispatch(action: VitalNeedsAction): void;
  reset(): void;
  setPaused(value: boolean): void;
  setTimeScale(value: number): void;
}

const runtimes = new WeakMap<Kernel, StoreApi<VitalNeedsRuntime>>();

export function getVitalNeedsRuntime(kernel: Kernel) {
  let store = runtimes.get(kernel);
  if (store) return store;
  const stored = kernel.storage.scoped("vital-needs").get("state") as VitalNeedsState | undefined;
  const initial = stored?.needs ? { ...createInitialState(), ...stored, alerts: buildAlerts(stored) } : createInitialState();
  store = createStore<VitalNeedsRuntime>((set, _get) => ({
    ...initial,
    setNeed: (id, value) => set((state) => applyAction(state, { type: "set", needId: id, value })),
    dispatch: (action) => set((state) => applyAction(state, action)),
    reset: () => set(createInitialState()),
    setPaused: (paused) => set({ paused }),
    setTimeScale: (timeScale) => set({ timeScale }),
  }));
  const scoped = kernel.storage.scoped("vital-needs");
  let last = Date.now();
  const timer = globalThis.setInterval(() => {
    const now = Date.now();
    const state = store!.getState();
    const next = tick(state, (now - last) / 1000);
    last = now;
    if (next !== state) store!.setState(next);
  }, 1000);
  const persist = () => { const { needs, paused, timeScale, lastTick, alerts, eventLog } = store!.getState(); scoped.set("state", { needs, paused, timeScale, lastTick, alerts, eventLog } as unknown as JsonValue); };
  store.subscribe(persist);
  kernel.events.on("game:world:changed", ({ key, value }) => { if (key === "vitalNeeds.event" && typeof value === "object" && value && "type" in value) store.getState().dispatch(value as VitalNeedsAction); });
  kernel.events.on("game:custom", ({ name, data }) => { if (name === "vital-needs" && typeof data === "object" && data && "type" in data) store.getState().dispatch(data as VitalNeedsAction); });
  // Objets de l'inventaire (boire, manger, dormir…) : chaque effet fait varier la jauge visée.
  kernel.events.on("inventory:used", ({ itemId, effects }) => {
    const label = kernel.inventory.definition(itemId)?.name ?? "Objet utilisé";
    for (const effect of effects) {
      if ((VITAL_NEED_IDS as string[]).includes(effect.needId)) {
        store!.getState().dispatch({ type: "boost", needId: effect.needId as VitalNeedId, amount: effect.amount, label });
      }
    }
  });
  void timer;
  runtimes.set(kernel, store);
  return store;
}

export function useVitalNeedsRuntime(kernel: Kernel) { return useStore(getVitalNeedsRuntime(kernel), (state) => state); }
