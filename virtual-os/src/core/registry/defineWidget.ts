import type { WidgetConfig, WidgetDefinition, WidgetManifest } from "@/core/types";

/** Déclare un widget (fonction identité typée). */
export function defineWidget<C extends WidgetConfig = WidgetConfig>(manifest: WidgetManifest<C>): WidgetManifest<C> {
  return manifest;
}

export function normalizeWidget(manifest: WidgetManifest<WidgetConfig>): WidgetDefinition {
  const id = manifest.id;
  if (!manifest.component && !manifest.loader) {
    throw new Error(`[Registry] Le widget "${id}" doit fournir "component" ou "loader".`);
  }
  const min = manifest.minSize ?? { columns: 1, rows: 1 };
  const max = manifest.maxSize ?? { columns: 6, rows: 6 };
  return {
    id: manifest.id,
    name: manifest.name,
    description: manifest.description ?? "",
    icon: manifest.icon ?? null,
    defaultSize: manifest.defaultSize,
    minSize: min,
    maxSize: max,
    resizable: manifest.resizable ?? true,
    movable: manifest.movable ?? true,
    defaultConfig: manifest.defaultConfig ?? {},
    ConfigComponent: manifest.configComponent ?? null,
    singleton: manifest.singleton ?? false,
    modes: manifest.modes ?? null,
    permissions: manifest.permissions ?? [],
    component: manifest.component ?? null,
    loader: manifest.loader ?? null,
  };
}
