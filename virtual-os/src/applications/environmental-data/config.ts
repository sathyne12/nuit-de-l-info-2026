import type { EnvironmentalSeverity, WaterStatus } from "./types";

/**
 * Seuils à l'échelle de la carte : par temps clair, le brouillard du jeu limite déjà la vue à ~540 m,
 * et une tempête de sable la fait tomber à ~40 m.
 */
export const ENVIRONMENTAL_THRESHOLDS = {
  watchVisibilityM: 300,
  criticalVisibilityM: 100,
  /** Tempête considérée comme active au-delà de cette intensité (0..1). */
  stormActive: 0.15,
  stormCritical: 0.6,
  heatC: 36,
  burningSoilC: 48,
  coldC: 17,
  /** Distance à la rive en dessous de laquelle le joueur « observe » le point d'eau. */
  observationRangeM: 8,
  /** Prochaine tempête annoncée en vigilance quand elle arrive dans moins de ce délai (secondes réelles). */
  stormSoonS: 45,
} as const;
export const SEVERITY_LABEL: Record<EnvironmentalSeverity, string> = { information: "Information", watch: "Vigilance", warning: "Avertissement", critical: "Critique" };
export const SEVERITY_CLASS: Record<EnvironmentalSeverity, string> = { information: "text-accent", watch: "text-warning", warning: "text-orange-300", critical: "text-danger" };
export const SEVERITY_BG: Record<EnvironmentalSeverity, string> = { information: "bg-accent/10 border-accent/30", watch: "bg-warning/10 border-warning/30", warning: "bg-orange-400/10 border-orange-400/30", critical: "bg-danger/10 border-danger/35" };
export const WATER_LABEL: Record<WaterStatus, string> = { available: "Disponible", low: "Réserve faible", exhausted: "Épuisé", contaminated: "Contaminé", inaccessible: "Inaccessible", unverified: "Non vérifié" };
export const WATER_CLASS: Record<WaterStatus, string> = { available: "text-success", low: "text-warning", exhausted: "text-danger", contaminated: "text-danger", inaccessible: "text-fg-muted", unverified: "text-warning" };
