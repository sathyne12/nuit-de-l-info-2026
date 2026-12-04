import type { MapBounds } from "../gps/types";

export type EnvironmentalSection = "overview" | "thermal" | "water" | "hazards" | "history";
export type EnvironmentalSeverity = "information" | "watch" | "warning" | "critical";
export type WaterStatus = "available" | "low" | "exhausted" | "contaminated" | "inaccessible" | "unverified";
export type HazardKind = "storm" | "sandstorm" | "wind" | "visibility" | "heat" | "cold";

/** Mesure de température à une heure du jeu (calculée par le modèle thermique, voir model.ts). */
export interface TemperatureSample { hour: number; label: string; soil: number; outside: number; }
export interface DepthReading { label: string; depthM: number; value: number; }
export interface SoilTemperature { current: number; min: number; max: number; average: number; trend: "rising" | "falling" | "stable"; samples: TemperatureSample[]; depths: DepthReading[]; }
export interface WeatherReading { condition: string; phase: string; hour: number; outside: number; feelsLike: number; wind: number; visibilityM: number; storm: number; }

/** Point d'eau réel de la carte : position et taille lues dans la scène 3D. */
export interface MapWaterPoint { id: string; name: string; x: number; y: number; z: number; radius: number; }
/** Données de la carte envoyées par le jeu (`environment:map`). */
export interface EnvironmentalMap { name: string; bounds: MapBounds; waterPoints: MapWaterPoint[]; }

export interface WaterPoint extends MapWaterPoint {
  resourceType: string;
  surfaceM2: number;
  status: WaterStatus;
  contamination: "none" | "suspected" | "verified" | "unknown";
  accessible: boolean | null;
  note: string;
  /** Distance entre le joueur et la rive (m), null sans position du joueur. */
  distanceM: number | null;
  /** Direction depuis le joueur (« Nord-est »…). */
  direction: string | null;
  /** Heure du jeu de la dernière visite du joueur sur la rive, null s'il n'y est jamais allé. */
  lastObserved: string | null;
}
export interface Hazard { id: string; kind: HazardKind; title: string; level: EnvironmentalSeverity; intensity: string; visibilityM: number | null; eta: string | null; consequence: string; active: boolean; }
export interface EnvironmentalAlert { id: string; severity: EnvironmentalSeverity; title: string; description: string; consequence: string; active: boolean; }
export interface Forecast { label: string; text: string; level: EnvironmentalSeverity; }
export interface PlayerFix { x: number; y: number; z: number; heading: number; }

export interface EnvironmentalState {
  source: "GAME" | "DEMO";
  map: EnvironmentalMap;
  /** Vue aérienne de la carte (même image que le GPS), absente tant que le jeu ne l'a pas envoyée. */
  aerial: string | null;
  player: PlayerFix | null;
  weather: WeatherReading;
  soil: SoilTemperature;
  waterPoints: WaterPoint[];
  hazards: Hazard[];
  alerts: EnvironmentalAlert[];
  forecast: Forecast[];
}

declare module "@/core/types/bridge" {
  interface GameToOSEventMap {
    "environment:map": EnvironmentalMap;
  }
  interface OSToGameEventMap {
    "environment:request": Record<string, never>;
  }
}
