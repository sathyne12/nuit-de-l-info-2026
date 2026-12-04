import { useMemo } from "react";
import type { MissionProgressStats } from "@/core/types";
import { buildActiveMissionItems, computeMissionProgress } from "./missions/engine";
import { useMissionStore } from "./missions/store";

/**
 * Calcule les indicateurs de progression quotidienne du Cahier des missions.
 */
export function useMissionProgress(): MissionProgressStats {
  const { state } = useMissionStore();
  const activeItems = useMemo(() => buildActiveMissionItems(state), [state]);
  return useMemo(() => computeMissionProgress(activeItems), [activeItems]);
}
