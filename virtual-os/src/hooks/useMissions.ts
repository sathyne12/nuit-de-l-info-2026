import { useMemo } from "react";
import type { MissionAnomaly, MissionFilterOptions, MissionViewItem } from "@/core/types";
import { buildActiveMissionItems, filterMissionItems } from "./missions/engine";
import { useMissionStore } from "./missions/store";

export interface UseMissionsResult {
  /** Missions actives filtrées selon `filters`. */
  missions: MissionViewItem[];
  /** Ensemble des missions actives de la journée (y compris reportées) avant filtrage. */
  allMissions: MissionViewItem[];
  /** Anomalies non résolues sur les missions actives. */
  activeAnomalies: MissionAnomaly[];
  /** Jour courant de la simulation. */
  simulationDay: number;
  getMission(occurrenceId: string): MissionViewItem | undefined;
  getByMissionId(missionId: string): MissionViewItem | undefined;
}

/**
 * Récupère et gère toutes les missions actives (définitions centralisées + occurrences persistées).
 */
export function useMissions(filters?: MissionFilterOptions): UseMissionsResult {
  const { state } = useMissionStore();

  const allMissions = useMemo(() => buildActiveMissionItems(state), [state]);

  const missions = useMemo(
    () => (filters ? filterMissionItems(allMissions, filters) : allMissions),
    [allMissions, filters],
  );

  const activeAnomalies = useMemo(
    () => allMissions.flatMap((item) => item.occurrence.anomalies.filter((anomaly) => !anomaly.resolved)),
    [allMissions],
  );

  const byOccurrenceId = useMemo(
    () => new Map(allMissions.map((item) => [item.occurrence.occurrenceId, item])),
    [allMissions],
  );

  const byMissionId = useMemo(
    () => new Map(allMissions.map((item) => [item.definition.id, item])),
    [allMissions],
  );

  return {
    missions,
    allMissions,
    activeAnomalies,
    simulationDay: state.simulation.simulationDay,
    getMission: (occurrenceId) => byOccurrenceId.get(occurrenceId),
    getByMissionId: (missionId) => byMissionId.get(missionId),
  };
}
