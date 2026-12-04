import type { ComponentType } from "react";
import type { IconComponent, JsonValue, OSMode } from "./common";
import type { Permission } from "./app";

export type WidgetConfig = Record<string, JsonValue>;

export interface GridSize {
  columns: number;
  rows: number;
}
export interface GridPosition {
  col: number;
  row: number;
}

interface WidgetManifestBase<C extends WidgetConfig> {
  id: string;
  name: string;
  description?: string;
  icon?: IconComponent;
  defaultSize: GridSize;
  minSize?: GridSize;
  maxSize?: GridSize;
  resizable?: boolean;
  movable?: boolean;
  defaultConfig?: C;
  /** Formulaire de configuration (utilise `useWidget()`). */
  configComponent?: ComponentType;
  /** Une seule instance sur le bureau. */
  singleton?: boolean;
  modes?: OSMode[];
  permissions?: Permission[];
}

export interface EagerWidgetManifest<C extends WidgetConfig> extends WidgetManifestBase<C> {
  component: ComponentType;
  loader?: never;
}
export interface LazyWidgetManifest<C extends WidgetConfig> extends WidgetManifestBase<C> {
  loader: () => Promise<{ default: ComponentType }>;
  component?: never;
}

export type WidgetManifest<C extends WidgetConfig = WidgetConfig> = EagerWidgetManifest<C> | LazyWidgetManifest<C>;

export interface WidgetDefinition {
  id: string;
  name: string;
  description: string;
  icon: IconComponent | null;
  defaultSize: GridSize;
  minSize: GridSize;
  maxSize: GridSize;
  resizable: boolean;
  movable: boolean;
  defaultConfig: WidgetConfig;
  ConfigComponent: ComponentType | null;
  singleton: boolean;
  modes: OSMode[] | null;
  permissions: Permission[];
  component: ComponentType | null;
  loader: (() => Promise<{ default: ComponentType }>) | null;
}

export interface WidgetInstance {
  instanceId: string;
  widgetId: string;
  position: GridPosition | null;
  size: GridSize;
  config: WidgetConfig;
}
