export type ThemePreference = "light" | "dark" | "system";
export type AnimationPreference = "system" | "on" | "off";
export type TimeFormat = "24h" | "12h";

/**
 * Paramètres système persistés.
 * Pour ajouter un paramètre : ajouter la clé ici + sa valeur par défaut dans
 * `config/defaults.ts`, puis incrémenter la version du document si une migration est nécessaire.
 */
export interface SystemSettings {
  theme: ThemePreference;
  accentColor: string;
  wallpaper: string;
  customWallpaperUrl: string;
  animations: AnimationPreference;
  notificationSound: boolean;
  notificationVolume: number;
  doNotDisturb: boolean;
  timeFormat: TimeFormat;
}
export type SettingKey = keyof SystemSettings;
