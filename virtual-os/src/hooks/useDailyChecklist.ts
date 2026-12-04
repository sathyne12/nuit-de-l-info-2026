import { useMemo } from "react";
import { useDailyMissions } from "./useDailyMissions";
import { useMissions } from "./useMissions";
import { computeMissionProgress } from "./missions/engine";
import type { MissionViewItem } from "@/core/types";

export interface DailyChecklistItem extends MissionViewItem {
  checklistId: string;
  checklistLabel: string;
}

const CHECKLIST = [
  { id: "health", label: "Bilan de santé", missionId: "health-daily-checkup" },
  { id: "solar", label: "Entretien des panneaux solaires", missionId: "energy-solar-production" },
  { id: "wind", label: "Entretien des éoliennes", missionId: "energy-wind-maintenance" },
  { id: "robots", label: "Entretien des robots", missionId: "robots-fleet-status" },
  { id: "survival", label: "Vérification et maintenance des systèmes de survie", missionId: "survival-systems-maintenance" },
  { id: "camp", label: "Contrôle du camp", missionId: "camp-general-inspection" },
] as const;

/** Vue volontairement simple des tâches quotidiennes, sans report d'un jour sur l'autre. */
export function useDailyChecklist(): {
  items: DailyChecklistItem[];
  dateLabel: string;
  completed: number;
  total: number;
  completionRate: number;
} {
  const { dateLabel } = useDailyMissions();
  const { allMissions } = useMissions();
  const items = useMemo(() => {
    const byMissionId = new Map(allMissions.filter((item) => !item.isCarriedOver).map((item) => [item.definition.id, item]));
    return CHECKLIST.flatMap((entry) => {
      const item = byMissionId.get(entry.missionId);
      return item ? [{ ...item, checklistId: entry.id, checklistLabel: entry.label }] : [];
    });
  }, [allMissions]);
  const progress = useMemo(() => computeMissionProgress(items), [items]);

  return { items, dateLabel, completed: progress.completed, total: progress.total, completionRate: progress.completionRate };
}
