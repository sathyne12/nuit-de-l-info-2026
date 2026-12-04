import { Activity, Bot, Compass, FlaskConical, ShieldAlert, Sun, Wrench } from "lucide-react";
import type { MissionCategoryDefinition, MissionCategoryId } from "@/core/types";

/**
 * Configuration centralisée des catégories du Cahier des missions.
 * Pour ajouter une catégorie, il suffit d'ajouter un objet dans ce tableau.
 */
export const MISSION_CATEGORIES: readonly MissionCategoryDefinition[] = [
  {
    id: "survival",
    label: "Systèmes de survie",
    description: "Oxygène, qualité de l'air, eau, régulation thermique, étanchéité et sécurité vitale.",
    icon: ShieldAlert,
    color: "var(--os-danger)",
    order: 1,
    enabled: true,
  },
  {
    id: "health",
    label: "Santé du scientifique",
    description: "Bilan quotidien, constantes vitales, oxygénation, fréquence cardiaque et fatigue.",
    icon: Activity,
    color: "var(--os-accent)",
    order: 2,
    enabled: true,
  },
  {
    id: "energy",
    label: "Panneaux solaires & Énergie",
    description: "Production photovoltaïque, propreté des panneaux, connexions électriques et réserves.",
    icon: Sun,
    color: "var(--os-warning)",
    order: 3,
    enabled: true,
  },
  {
    id: "robots",
    label: "Entretien des robots",
    description: "État général, batteries, disponibilité opérationnelle, capteurs et maintenance.",
    icon: Bot,
    color: "var(--os-info)",
    order: 4,
    enabled: true,
  },
  {
    id: "camp",
    label: "Contrôle général du camp",
    description: "Inspection des installations, systèmes informatiques, stocks et état opérationnel.",
    icon: Compass,
    color: "var(--os-success)",
    order: 5,
    enabled: true,
  },
  {
    id: "science",
    label: "Activités scientifiques",
    description: "Équipements de laboratoire, étalonnage des instruments et sauvegarde des relevés.",
    icon: FlaskConical,
    color: "var(--os-accent)",
    order: 6,
    enabled: true,
  },
  {
    id: "maintenance",
    label: "Maintenance générale",
    description: "Audits périodiques, mise en service et entretien préventif des infrastructures.",
    icon: Wrench,
    color: "var(--os-fg-muted)",
    order: 7,
    enabled: true,
  },
];

/** Catégorie de repli si une mission référence un identifiant inconnu. */
export const FALLBACK_MISSION_CATEGORY: MissionCategoryDefinition = {
  id: "maintenance",
  label: "Autres missions",
  description: "Missions hors catégorie standard.",
  icon: Wrench,
  color: "var(--os-fg-muted)",
  order: 999,
  enabled: true,
};

/** Retourne les catégories actives triées par ordre d'affichage. */
export function getMissionCategories(
  categories: readonly MissionCategoryDefinition[] = MISSION_CATEGORIES,
): MissionCategoryDefinition[] {
  const seen = new Set<string>();
  return categories
    .filter((cat) => {
      if (!cat?.id || seen.has(cat.id) || cat.enabled === false) return false;
      seen.add(cat.id);
      return true;
    })
    .sort((a, b) => a.order - b.order);
}

/** Recherche une catégorie par identifiant avec repli sécurisé. */
export function getMissionCategory(
  categoryId: MissionCategoryId,
  categories: readonly MissionCategoryDefinition[] = MISSION_CATEGORIES,
): MissionCategoryDefinition {
  return categories.find((cat) => cat.id === categoryId) ?? { ...FALLBACK_MISSION_CATEGORY, id: categoryId };
}
