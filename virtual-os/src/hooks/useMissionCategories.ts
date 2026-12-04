import { useMemo } from "react";
import { getMissionCategories, getMissionCategory } from "@/config/missionCategories";
import type { MissionCategoryDefinition, MissionCategoryId, MissionCategoryStats } from "@/core/types";
import { buildActiveMissionItems, computeCategoryStats } from "./missions/engine";
import { useMissionStore } from "./missions/store";

export interface UseMissionCategoriesResult {
  /** Catégories actives triées par ordre d'affichage. */
  categories: MissionCategoryDefinition[];
  /** Statistiques par catégorie pour les missions actives. */
  categoryStats: MissionCategoryStats[];
  getCategory(categoryId: MissionCategoryId): MissionCategoryDefinition;
}

/**
 * Gère les catégories de missions centralisées dans `src/config/missionCategories.ts`
 * et calcule leurs compteurs en temps réel.
 */
export function useMissionCategories(): UseMissionCategoriesResult {
  const { state } = useMissionStore();

  const categories = useMemo(() => getMissionCategories(), []);
  const activeItems = useMemo(() => buildActiveMissionItems(state), [state]);
  const categoryStats = useMemo(() => computeCategoryStats(activeItems, categories), [activeItems, categories]);

  return {
    categories,
    categoryStats,
    getCategory: (categoryId) => getMissionCategory(categoryId, categories),
  };
}
