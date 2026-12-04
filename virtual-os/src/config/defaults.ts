import type { SystemSettings, WidgetInstance } from "@/core/types";

/** Valeurs par défaut des paramètres système. */
export const DEFAULT_SETTINGS: SystemSettings = {
  theme: "dark",
  accentColor: "#e11d48",
  wallpaper: "dunes",
  customWallpaperUrl: "",
  animations: "system",
  notificationSound: true,
  notificationVolume: 0.4,
  doNotDisturb: false,
  timeFormat: "24h",
};

/** Widgets présents sur un bureau neuf. */
export const DEFAULT_WIDGETS: Array<Pick<WidgetInstance, "widgetId"> & Partial<WidgetInstance>> = [
  { widgetId: "clock" },
  { widgetId: "cahier-missions" },
  { widgetId: "besoins-vitaux", size: { columns: 3, rows: 7 } },
];

/** Clés des documents système persistés. */
export const STORAGE_KEYS = {
  settings: "system:settings",
  desktop: "system:desktop",
  windows: "system:windows",
  notifications: "system:notifications",
  wallet: "system:wallet",
  inventory: "system:inventory",
} as const;

export const NOTIFICATION_DEFAULT_DURATION = 5000;
export const NOTIFICATION_HISTORY_LIMIT = 100;
