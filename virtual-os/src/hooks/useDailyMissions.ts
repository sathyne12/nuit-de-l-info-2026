import { useCallback, useEffect } from "react";
import { useClock } from "@/hooks/useClock";
import { useEvent, useOS } from "@/sdk/hooks";
import {
  createInitialMissionState,
  formatSimulationDayLabel,
  getSimulationIsoDate,
  setSimulationCondition,
  setSimulationDay,
  toLocalIsoDate,
} from "./missions/engine";
import { useMissionStore } from "./missions/store";

export interface UseDailyMissionsOptions {
  /** Synchronise l'avancée de journée avec `game:world:changed` si émis par le jeu. */
  syncGameBridge?: boolean;
  /** En l'absence d'horloge jeu, détecte un changement réel de date calendaire. */
  autoSyncCalendarRollover?: boolean;
}

export interface UseDailyMissionsResult {
  simulationDay: number;
  dateIso: string;
  dateLabel: string;
  timeSource: "simulation" | "game-bridge";
  activeConditions: string[];
  advanceDay(days?: number): void;
  goToDay(day: number): void;
  toggleCondition(conditionKey: string): void;
  setCondition(conditionKey: string, enabled: boolean): void;
  resetSimulation(): void;
}

/**
 * Gère le calendrier interne de la simulation, le renouvellement quotidien sans doublons,
 * la conservation des missions en cours et les déclencheurs conditionnels.
 */
export function useDailyMissions(options: UseDailyMissionsOptions = {}): UseDailyMissionsResult {
  const os = useOS();
  const { state, commit } = useMissionStore();
  const syncGameBridge = options.syncGameBridge !== false;
  const autoSyncCalendarRollover = options.autoSyncCalendarRollover !== false;
  const clockNow = useClock("minute");

  const emitDayChanged = useCallback(
    (simulationDay: number, previousDay: number) => {
      if (simulationDay === previousDay) return;
      try {
        os.events.emit("missions:day-changed", { simulationDay, previousDay });
      } catch {
        // Permission events absente.
      }
    },
    [os],
  );

  // Priorité à l'horloge / événements simulés du jeu via GameBridge.
  useEvent("game:world:changed", ({ key, value }) => {
    if (!syncGameBridge) return;
    if ((key === "simulation:day" || key === "camp:day" || key === "day") && typeof value === "number" && value >= 1) {
      commit((current) => {
        const prev = current.simulation.simulationDay;
        const next = setSimulationDay(current, value, { timeSource: "game-bridge" });
        emitDayChanged(next.simulation.simulationDay, prev);
        return next;
      });
      return;
    }

    if (key === "weather" && typeof value === "string") {
      const isStorm = value === "sandstorm" || value === "storm" || value === "storm_alert";
      commit((current) => setSimulationCondition(current, "storm_alert", isStorm));
      return;
    }

    if (key === "camp:condition" && typeof value === "string" && value.trim()) {
      commit((current) => setSimulationCondition(current, value.trim(), true));
    }
  });

  // Renouvellement automatique uniquement si le jour calendaire réel a changé
  // et que le jeu ne pilote pas déjà l'horloge simulée.
  useEffect(() => {
    if (!autoSyncCalendarRollover) return;
    if (state.simulation.timeSource === "game-bridge") return;

    const realDayKey = toLocalIsoDate(clockNow);
    if (realDayKey <= state.simulation.lastRealDayKey) return;

    const prevDate = new Date(`${state.simulation.lastRealDayKey}T00:00:00`);
    const nextDate = new Date(`${realDayKey}T00:00:00`);
    const diffDays = Math.max(1, Math.round((nextDate.getTime() - prevDate.getTime()) / 86_400_000));

    commit((current) => {
      if (current.simulation.timeSource === "game-bridge" || realDayKey <= current.simulation.lastRealDayKey) {
        return current;
      }
      const prevDay = current.simulation.simulationDay;
      const next = setSimulationDay(current, prevDay + diffDays, { lastRealDayKey: realDayKey });
      emitDayChanged(next.simulation.simulationDay, prevDay);
      return next;
    });
  }, [autoSyncCalendarRollover, clockNow, state.simulation.timeSource, state.simulation.lastRealDayKey, commit, emitDayChanged]);

  const advanceDay = useCallback(
    (days = 1) => {
      commit((current) => {
        const prev = current.simulation.simulationDay;
        const next = setSimulationDay(current, prev + Math.max(1, Math.floor(days)));
        emitDayChanged(next.simulation.simulationDay, prev);
        return next;
      });
    },
    [commit, emitDayChanged],
  );

  const goToDay = useCallback(
    (day: number) => {
      commit((current) => {
        const prev = current.simulation.simulationDay;
        const next = setSimulationDay(current, day);
        emitDayChanged(next.simulation.simulationDay, prev);
        return next;
      });
    },
    [commit, emitDayChanged],
  );

  const setCondition = useCallback(
    (conditionKey: string, enabled: boolean) => {
      commit((current) => setSimulationCondition(current, conditionKey, enabled));
    },
    [commit],
  );

  const toggleCondition = useCallback(
    (conditionKey: string) => {
      commit((current) => {
        const active = current.simulation.activeConditions.includes(conditionKey);
        return setSimulationCondition(current, conditionKey, !active);
      });
    },
    [commit],
  );

  const resetSimulation = useCallback(() => {
    commit(() => createInitialMissionState());
  }, [commit]);

  const { simulationDay, baseDateIso, timeSource, activeConditions } = state.simulation;

  return {
    simulationDay,
    dateIso: getSimulationIsoDate(baseDateIso, simulationDay),
    dateLabel: formatSimulationDayLabel(baseDateIso, simulationDay),
    timeSource,
    activeConditions,
    advanceDay,
    goToDay,
    toggleCondition,
    setCondition,
    resetSimulation,
  };
}
