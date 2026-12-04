import type { ComponentType } from "react";
import type { IconComponent, OSMode } from "./common";
import type { WindowOptions } from "./window";

export type AppCategory =
  | "system"
  | "utilities"
  | "productivity"
  | "media"
  | "development"
  | "web"
  | (string & {});

/**
 * Permissions déclarées par une application.
 * `storage`, `notifications`, `apps` et `events` sont accordées par défaut.
 * `game` (GameBridge), `wallet` (portefeuille du joueur), `inventory` (inventaire du joueur) et `system` (écriture des paramètres
 * système, outils dev) doivent être déclarées.
 */
export type Permission = "storage" | "notifications" | "apps" | "events" | "game" | "wallet" | "inventory" | "system";

export interface AppProps<Args = unknown> {
  windowId: string;
  args: Args;
}
/**
 * Composant racine d'une application. `AppProps<never>` permet à chaque application
 * de typer ses propres arguments (`AppProps<MesArgs>`) : ils ne sont pas validés
 * à l'exécution, l'application doit les traiter comme optionnels.
 */
export type AppComponent = ComponentType<AppProps<never>>;
export type AppModuleLoader = () => Promise<{ default: AppComponent }>;

export interface WebAppOptions {
  /** Valeur de l'attribut sandbox de l'iframe. */
  sandbox?: string;
  /** Valeur de l'attribut allow (permissions policy). */
  allow?: string;
  referrerPolicy?: ReferrerPolicy;
  /** Délai (ms) avant d'afficher l'aide "le site refuse peut-être l'intégration". */
  loadTimeout?: number;
  /**
   * Source de rendu. "iframe" uniquement pour l'instant ;
   * "remote" est réservé à un futur navigateur distant (WebRTC).
   */
  source?: "iframe" | "remote";
}

interface AppManifestBase {
  /** Identifiant unique, en kebab-case. Sert aussi d'espace de stockage. */
  id: string;
  name: string;
  description?: string;
  icon: IconComponent;
  /** Couleur de la tuile d'icône (CSS). */
  color?: string;
  category?: AppCategory;
  keywords?: string[];
  version?: string;
  showOnDesktop?: boolean;
  showInStartMenu?: boolean;
  pinnedToTaskbar?: boolean;
  /** Application système masquée : accessible uniquement par programmation. */
  hidden?: boolean;
  /** Une seule fenêtre à la fois. */
  singleton?: boolean;
  /** Modes dans lesquels l'application est installée (défaut : tous). */
  modes?: OSMode[];
  permissions?: Permission[];
  window?: WindowOptions;
}

export interface NativeAppManifest extends AppManifestBase {
  type?: "native";
  /** Composant chargé immédiatement. */
  component: AppComponent;
  loader?: never;
  url?: never;
}

export interface LazyAppManifest extends AppManifestBase {
  type?: "native";
  /** Chargement différé : `() => import("./App")`. */
  loader: AppModuleLoader;
  component?: never;
  url?: never;
}

export interface WebAppManifest extends AppManifestBase {
  type: "web";
  url: string;
  web?: WebAppOptions;
  component?: never;
  loader?: never;
}

export type AppManifest = NativeAppManifest | LazyAppManifest | WebAppManifest;

/** Manifeste normalisé, stocké dans le registre. */
export interface AppDefinition {
  id: string;
  name: string;
  description: string;
  icon: IconComponent;
  color: string | null;
  category: AppCategory;
  keywords: string[];
  version: string;
  showOnDesktop: boolean;
  showInStartMenu: boolean;
  pinnedToTaskbar: boolean;
  hidden: boolean;
  singleton: boolean;
  modes: OSMode[] | null;
  permissions: Permission[];
  window: WindowOptions;
  kind: "native" | "web";
  url: string | null;
  web: WebAppOptions;
  component: AppComponent | null;
  loader: AppModuleLoader | null;
  manifest: AppManifest;
}
