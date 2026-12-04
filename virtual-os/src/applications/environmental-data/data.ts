import type { WeatherSnapshot } from "../meteo/types";
import type { DepthReading, EnvironmentalMap, MapWaterPoint, TemperatureSample, WaterPoint } from "./types";

/**
 * Données de référence de la carte Desert Oasis, relevées dans game/public/maps/desert.glb.
 * En jeu, elles sont remplacées par celles que le jeu lit dans la scène (`environment:map`) ;
 * elles servent en mode démo, quand aucun jeu ne répond.
 * - terrain ENV_terrain : 400 x 400 m, de -200 à 200 en X et en Z ;
 * - OASIS_water : disque de 23 m de rayon centré en (30 ; 0,2 ; -20), le seul point d'eau de la carte.
 */
export const MAP_REFERENCE: EnvironmentalMap = {
  name: "Desert Oasis",
  bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 },
  waterPoints: [{ id: "OASIS_water", name: "Oasis", x: 30, y: 0.2, z: -20, radius: 23 }],
};

/** Ce que la carte ne dit pas (nature, accès), par identifiant de mesh. */
const WATER_DETAILS: Record<string, Pick<WaterPoint, "name" | "resourceType" | "accessible" | "note">> = {
  OASIS_water: {
    name: "Oasis — bassin central",
    resourceType: "Plan d'eau de surface",
    accessible: true,
    note: "Bassin entouré de roseaux et de palmiers, au centre de la carte. Le sentier secondaire qui quitte la piste principale y mène directement.",
  },
};

/** Heure du jeu au format « 14:05 ». */
export function formatHour(hour: number) {
  const minutes = Math.floor((((hour % 24) + 24) % 24) * 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Durée de jeu : 1 seconde réelle = 2 minutes de jeu (24 h en 12 min, voir game/world/Weather.ts). */
export function formatGameDuration(realSeconds: number) {
  const minutes = Math.max(1, Math.round((realSeconds * 2) / 5) * 5);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}

// ----- Modèle thermique -------------------------------------------------------------------
// Pas de capteurs dans la carte : les températures sont calculées à partir de l'heure du jeu
// (cycle jour/nuit) et de la tempête de sable, avec des valeurs typiques d'un désert chaud.

const wave = (hour: number, peak: number) => Math.cos((2 * Math.PI * (hour - peak)) / 24);

/** Ensoleillement 0..1, même courbe que le soleil du jeu (game/world/Weather.ts). */
export function daylight(hour: number) {
  return Math.max(0, Math.min(1, (Math.sin(((hour - 6) * Math.PI) / 12) + 0.12) / 0.62));
}

/** Air : 14 °C vers 3 h, 40 °C vers 15 h ; la poussière d'une tempête masque le soleil. */
export function outsideTemperature(hour: number, storm = 0) {
  return 27 + 13 * wave(hour, 15) - 4 * storm * daylight(hour);
}

/** Sable en surface : 10 °C la nuit, 54 °C vers 13 h 30. */
export function soilTemperature(hour: number, storm = 0) {
  return 32 + 22 * wave(hour, 13.5) - 7 * storm * daylight(hour);
}

/** En profondeur, l'écart jour/nuit s'atténue et arrive avec retard ; vers 1 m, la température est presque constante. */
export function soilAtDepth(hour: number, depthM: number, storm = 0) {
  const damping = Math.exp(-depthM / 0.15);
  const lag = (depthM / 0.15) * 3;
  return 32 + 22 * damping * wave(hour - lag, 13.5) - 7 * storm * daylight(hour) * damping;
}

export const DEPTHS: Array<Pick<DepthReading, "label" | "depthM">> = [
  { label: "Surface", depthM: 0 },
  { label: "10 cm", depthM: 0.1 },
  { label: "30 cm", depthM: 0.3 },
  { label: "1 m", depthM: 1 },
];

/** Les 8 dernières heures de jeu, à partir du même modèle. */
export function thermalHistory(hour: number, storm: number): TemperatureSample[] {
  return Array.from({ length: 9 }, (_, index) => {
    const at = hour - (8 - index);
    // La tempête n'est connue que pour l'instant présent.
    const s = index === 8 ? storm : 0;
    return { hour: at, label: formatHour(at), soil: soilTemperature(at, s), outside: outsideTemperature(at, s) };
  });
}

/** Visibilité (m) d'un brouillard exponentiel au carré : distance où il reste 5 % de contraste. */
export function visibilityFromFog(density: number) {
  return Math.sqrt(-Math.log(0.05)) / density;
}

/** Brouillard du jeu (game/config.ts et game/world/Weather.ts), quand le jeu n'envoie pas la visibilité. */
export function fallbackVisibility(weather: Pick<WeatherSnapshot, "storm">) {
  return visibilityFromFog(0.0032 + weather.storm * 0.039);
}

// ----- Points d'eau ----------------------------------------------------------------------

const DIRECTIONS = ["Nord", "Nord-est", "Est", "Sud-est", "Sud", "Sud-ouest", "Ouest", "Nord-ouest"];

/** Direction cardinale de (dx, dz) : le nord est vers -Z, comme sur la carte GPS. */
export function cardinal(dx: number, dz: number) {
  const bearing = (Math.atan2(dx, -dz) * 180) / Math.PI;
  return DIRECTIONS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8]!;
}

export function describeWater(
  point: MapWaterPoint,
  player: { x: number; z: number } | null,
  lastObserved: string | null,
): WaterPoint {
  const details = WATER_DETAILS[point.id];
  const dx = point.x - (player?.x ?? 0);
  const dz = point.z - (player?.z ?? 0);
  const fromCenter = Math.hypot(dx, dz);
  return {
    ...point,
    name: details?.name ?? point.name,
    resourceType: details?.resourceType ?? "Plan d'eau",
    accessible: details?.accessible ?? null,
    note: details?.note ?? "Point d'eau repéré sur la carte.",
    surfaceM2: Math.round(Math.PI * point.radius ** 2),
    // L'eau est visible sur place, mais sa qualité n'a jamais été analysée.
    status: "available",
    contamination: "unknown",
    distanceM: player ? Math.max(0, fromCenter - point.radius) : null,
    direction: player && fromCenter > point.radius ? cardinal(dx, dz) : player ? "Sur place" : null,
    lastObserved,
  };
}
