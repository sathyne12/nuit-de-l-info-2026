import { collectModules } from "@/core/registry";
import type { AppManifest } from "@/core/types";

/**
 * Découverte automatique : chaque dossier `src/applications/<id>/manifest.ts`
 * est enregistré. Ajouter une application ne nécessite aucune autre modification.
 * Les manifestes sont chargés immédiatement ; les composants peuvent être différés (`loader`).
 */
export const applications: AppManifest[] = collectModules<AppManifest>(
  import.meta.glob("./*/manifest.ts", { eager: true }),
);
