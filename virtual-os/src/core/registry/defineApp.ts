import type { AppDefinition, AppManifest } from "@/core/types";

/**
 * Déclare une application. Fonction identité typée : le manifeste reste
 * une simple donnée, normalisée par le registre au moment de l'enregistrement.
 */
export function defineApp<const M extends AppManifest>(manifest: M): M {
  return manifest;
}

const APP_ID = /^[a-z0-9][a-z0-9-]*$/;

export function normalizeApp(manifest: AppManifest): AppDefinition {
  const id = manifest.id;
  if (!APP_ID.test(id)) {
    throw new Error(`[Registry] Id d'application invalide "${id}" (kebab-case attendu).`);
  }
  const isWeb = manifest.type === "web";
  if (!isWeb && !manifest.component && !manifest.loader) {
    throw new Error(`[Registry] L'application "${id}" doit fournir "component" ou "loader".`);
  }
  if (isWeb && !manifest.url) {
    throw new Error(`[Registry] L'application web "${id}" doit fournir une "url".`);
  }
  const hidden = manifest.hidden ?? false;
  return {
    id: manifest.id,
    name: manifest.name,
    description: manifest.description ?? "",
    icon: manifest.icon,
    color: manifest.color ?? null,
    category: manifest.category ?? (isWeb ? "web" : "utilities"),
    keywords: manifest.keywords ?? [],
    version: manifest.version ?? "1.0.0",
    hidden,
    showOnDesktop: !hidden && (manifest.showOnDesktop ?? false),
    showInStartMenu: !hidden && (manifest.showInStartMenu ?? true),
    pinnedToTaskbar: !hidden && (manifest.pinnedToTaskbar ?? false),
    singleton: manifest.singleton ?? false,
    modes: manifest.modes ?? null,
    permissions: manifest.permissions ?? [],
    window: manifest.window ?? {},
    kind: isWeb ? "web" : "native",
    url: isWeb ? manifest.url : null,
    web: isWeb ? (manifest.web ?? {}) : {},
    component: isWeb ? null : (manifest.component ?? null),
    loader: isWeb ? null : (manifest.loader ?? null),
    manifest,
  };
}
