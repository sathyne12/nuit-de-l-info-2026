import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import type { JsonValue, MissionPersistedState } from "@/core/types";
import { useOS } from "@/sdk/hooks";
import type { OS } from "@/sdk/types";
import { createInitialMissionState, reconcileMissionState } from "./engine";

export const MISSION_STORAGE_SCOPE = "cahier-missions";
export const MISSION_STORAGE_KEY = "mission-engine:v1";

const localListeners = new Set<() => void>();

function notifyLocalListeners(): void {
  localListeners.forEach((listener) => listener());
}

function isValidPersistedState(value: unknown): value is MissionPersistedState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<MissionPersistedState>;
  return (
    candidate.version === 1 &&
    Boolean(candidate.simulation) &&
    typeof candidate.simulation?.simulationDay === "number" &&
    Boolean(candidate.occurrences) &&
    Array.isArray(candidate.history) &&
    Array.isArray(candidate.completedOnceIds)
  );
}

/** Lit l'état persisté depuis le stockage global du cahier (ou propre en repli). */
export function readMissionStorageRaw(os: OS): string {
  try {
    const stored = os.storage.get<JsonValue>(MISSION_STORAGE_SCOPE, MISSION_STORAGE_KEY);
    if (isValidPersistedState(stored)) return JSON.stringify(stored);
  } catch {
    const ownStored = os.storage.own().get<JsonValue>(MISSION_STORAGE_KEY);
    if (isValidPersistedState(ownStored)) return JSON.stringify(ownStored);
  }
  return "";
}

/** Écrit l'état dans le stockage partagé (ou propre en repli) et notifie les abonnés. */
export function writeMissionState(os: OS, nextState: MissionPersistedState): void {
  const payload = nextState as unknown as JsonValue;
  try {
    os.storage.set(MISSION_STORAGE_SCOPE, MISSION_STORAGE_KEY, payload);
  } catch {
    os.storage.own().set(MISSION_STORAGE_KEY, payload);
  }
  notifyLocalListeners();
  try {
    os.events.emit("missions:state-updated", {
      simulationDay: nextState.simulation.simulationDay,
      updatedAt: Date.now(),
    });
  } catch {
    // Si la permission events n'est pas accordée, les listeners locaux restent synchronisés.
  }
}

/**
 * Hook interne fournissant l'état réactif du moteur de missions, synchronisé
 * avec StorageService et réconcilié automatiquement avec `src/config/missions.ts`.
 */
export function useMissionStore(): {
  state: MissionPersistedState;
  commit: (updater: (current: MissionPersistedState) => MissionPersistedState) => MissionPersistedState;
} {
  const os = useOS();

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      localListeners.add(onStoreChange);
      let offEvent: (() => void) | undefined;
      try {
        offEvent = os.events.on("missions:state-updated", onStoreChange);
      } catch {
        offEvent = undefined;
      }
      const offOwn = os.storage.own().subscribe(MISSION_STORAGE_KEY, onStoreChange);
      return () => {
        localListeners.delete(onStoreChange);
        offEvent?.();
        offOwn();
      };
    },
    [os],
  );

  const raw = useSyncExternalStore(subscribe, () => readMissionStorageRaw(os));

  const state = useMemo<MissionPersistedState>(() => {
    if (!raw) return createInitialMissionState();
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (isValidPersistedState(parsed)) {
        return reconcileMissionState(parsed);
      }
    } catch {
      // Repli ci-dessous si JSON corrompu
    }
    return createInitialMissionState();
  }, [raw]);

  // Persiste l'état initial ou nouvellement réconcilié (ex. nouvelle mission ajoutée à missions.ts).
  useEffect(() => {
    if (!raw) {
      writeMissionState(os, state);
      return;
    }
    const serialized = JSON.stringify(state);
    if (serialized !== raw) {
      writeMissionState(os, state);
    }
  }, [os, raw, state]);

  const commit = useCallback(
    (updater: (current: MissionPersistedState) => MissionPersistedState): MissionPersistedState => {
      const currentRaw = readMissionStorageRaw(os);
      let current: MissionPersistedState;
      if (currentRaw) {
        try {
          const parsed = JSON.parse(currentRaw) as unknown;
          current = isValidPersistedState(parsed) ? reconcileMissionState(parsed) : createInitialMissionState();
        } catch {
          current = createInitialMissionState();
        }
      } else {
        current = createInitialMissionState();
      }
      const next = updater(current);
      if (next !== current) {
        writeMissionState(os, next);
      }
      return next;
    },
    [os],
  );

  return { state, commit };
}
