import { useMemo } from "react";
import type { MissionAnomaly, MissionHistoryEntry, MissionOccurrence } from "@/core/types";
import { useMissionStore } from "./missions/store";

export interface UseMissionHistoryFilters {
  simulationDay?: number;
  missionId?: string;
  onlyHealthChecks?: boolean;
}

export interface UseMissionHistoryResult {
  /** Entrées du journal d'activité (du plus récent au plus ancien). */
  entries: MissionHistoryEntry[];
  /** Historique dédié des bilans et contrôles de santé du scientifique. */
  healthBilans: MissionHistoryEntry[];
  /** Ensemble des anomalies signalées (toutes journées confondues). */
  allAnomalies: MissionAnomaly[];
  /** Anomalies encore ouvertes. */
  unresolvedAnomalies: MissionAnomaly[];
  /** Occurrences archivées des journées précédentes. */
  archivedOccurrences: MissionOccurrence[];
  /** Liste triée (décroissante) des jours disponibles dans l'historique. */
  availableDays: number[];
}

/**
 * Consulte l'historique des missions, des bilans de santé et des anomalies du camp.
 */
export function useMissionHistory(filters?: UseMissionHistoryFilters): UseMissionHistoryResult {
  const { state } = useMissionStore();

  const entries = useMemo(() => {
    return state.history.filter((entry) => {
      if (filters?.simulationDay !== undefined && entry.simulationDay !== filters.simulationDay) return false;
      if (filters?.missionId && entry.missionId !== filters.missionId) return false;
      if (filters?.onlyHealthChecks && !entry.isHealthCheck) return false;
      return true;
    });
  }, [state.history, filters?.simulationDay, filters?.missionId, filters?.onlyHealthChecks]);

  const healthBilans = useMemo(
    () => state.history.filter((entry) => entry.isHealthCheck && entry.action === "completed"),
    [state.history],
  );

  const allAnomalies = useMemo(() => {
    const list = Object.values(state.occurrences).flatMap((occ) => occ.anomalies);
    return list.sort((a, b) => b.reportedAt - a.reportedAt);
  }, [state.occurrences]);

  const unresolvedAnomalies = useMemo(
    () => allAnomalies.filter((anomaly) => !anomaly.resolved),
    [allAnomalies],
  );

  const archivedOccurrences = useMemo(() => {
    return Object.values(state.occurrences)
      .filter((occ) => occ.simulationDay < state.simulation.simulationDay)
      .sort((a, b) => b.simulationDay - a.simulationDay || b.updatedAt - a.updatedAt);
  }, [state.occurrences, state.simulation.simulationDay]);

  const availableDays = useMemo(() => {
    const days = new Set<number>();
    days.add(state.simulation.simulationDay);
    state.history.forEach((entry) => days.add(entry.simulationDay));
    Object.values(state.occurrences).forEach((occ) => days.add(occ.simulationDay));
    return [...days].sort((a, b) => b - a);
  }, [state.history, state.occurrences, state.simulation.simulationDay]);

  return {
    entries,
    healthBilans,
    allAnomalies,
    unresolvedAnomalies,
    archivedOccurrences,
    availableDays,
  };
}
