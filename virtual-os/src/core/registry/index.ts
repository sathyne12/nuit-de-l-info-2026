import type { AppDefinition, AppManifest, WidgetDefinition, WidgetManifest } from "@/core/types";
import { normalizeApp } from "./defineApp";
import { normalizeWidget } from "./defineWidget";
import { Registry } from "./Registry";

export { defineApp, normalizeApp } from "./defineApp";
export { defineWidget, normalizeWidget } from "./defineWidget";
export { Registry, isAvailableIn } from "./Registry";

export type AppRegistry = Registry<AppManifest, AppDefinition>;
export type WidgetRegistry = Registry<WidgetManifest, WidgetDefinition>;

export const createAppRegistry = (): AppRegistry => new Registry("AppRegistry", normalizeApp);
export const createWidgetRegistry = (): WidgetRegistry => new Registry("WidgetRegistry", normalizeWidget);

/** Extrait les exports par défaut d'un résultat d'`import.meta.glob(..., { eager: true })`. */
export function collectModules<T>(modules: Record<string, unknown>): T[] {
  return Object.entries(modules)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, mod]) => {
      const value = (mod as { default?: T }).default;
      if (!value) console.warn(`[Registry] ${path} n'a pas d'export par défaut.`);
      return value;
    })
    .filter((value): value is T => Boolean(value));
}
