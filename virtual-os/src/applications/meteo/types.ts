export type WeatherMode = "auto" | "clear" | "storm";
/** Une heure de prévision : `storm` = part de l'heure sous la tempête de sable (0 à 1). */
export interface WeatherForecastSlot {
  hour: number;
  storm: number;
}

export interface WeatherSnapshot {
  hour: number;
  phase: string;
  mode: WeatherMode;
  storm: number;
  /** Visibilité (m) calculée à partir du brouillard de la scène. */
  visibility?: number;
  /** Mode automatique : secondes réelles avant la prochaine tempête (null si une tempête est en cours ou si le mode est forcé). */
  stormIn?: number | null;
  /** Mode automatique : secondes réelles avant la fin de la tempête en cours. */
  stormEndsIn?: number | null;
  /** Prévisions des prochaines heures, calculées à partir du cycle météo du jeu. */
  forecast?: WeatherForecastSlot[];
}

declare module "@/core/types/bridge" {
  interface GameToOSEventMap {
    "weather:updated": WeatherSnapshot;
  }
  interface OSToGameEventMap {
    "weather:request": Record<string, never>;
    "weather:set": { mode?: WeatherMode; hour?: number; nextStorm?: boolean };
  }
}
