import type { ComponentType } from "react";
import type { IconComponent } from "@/sdk";

/**
 * Catégorie de paramètres. Pour en ajouter une, créer un fichier dans `./sections/`
 * exportant par défaut `defineSettingsSection({...})` : elle est découverte automatiquement.
 */
export interface SettingsSection {
  id: string;
  label: string;
  description?: string;
  icon: IconComponent;
  /** Ordre d'affichage (croissant). */
  order: number;
  component: ComponentType;
}

export function defineSettingsSection(section: SettingsSection): SettingsSection {
  return section;
}
