import { collectModules } from "@/core/registry";
import type { WidgetManifest } from "@/core/types";

/** Découverte automatique des widgets : `src/widgets/<id>/manifest.ts`. */
export const widgets: WidgetManifest[] = collectModules<WidgetManifest>(
  import.meta.glob("./*/manifest.ts", { eager: true }),
);
