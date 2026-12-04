import type { WeatherSnapshot } from "../meteo/types";
import { ENVIRONMENTAL_THRESHOLDS as T } from "./config";
import {
  DEPTHS,
  daylight,
  describeWater,
  fallbackVisibility,
  formatGameDuration,
  formatHour,
  outsideTemperature,
  soilAtDepth,
  soilTemperature,
  thermalHistory,
} from "./data";
import type {
  EnvironmentalAlert,
  EnvironmentalMap,
  EnvironmentalSeverity,
  EnvironmentalState,
  Forecast,
  Hazard,
  PlayerFix,
  SoilTemperature,
  WeatherReading,
} from "./types";

export interface EnvironmentalInputs {
  source: "GAME" | "DEMO";
  map: EnvironmentalMap;
  weather: WeatherSnapshot;
  player: PlayerFix | null;
  aerial: string | null;
  /** Dernière visite du joueur par point d'eau (heure du jeu). */
  observations: Record<string, string>;
}

const round = (value: number) => Math.round(value * 10) / 10;

function readWeather(w: WeatherSnapshot): WeatherReading {
  const outside = round(outsideTemperature(w.hour, w.storm));
  const storming = w.storm > T.stormActive;
  return {
    hour: w.hour,
    phase: w.phase,
    storm: w.storm,
    outside,
    // Ressenti : le soleil direct ajoute quelques degrés, la poussière les retire.
    feelsLike: round(outside + 4 * daylight(w.hour) * (1 - w.storm)),
    // Le jeu ne simule pas le vent : estimation d'après l'intensité de la tempête.
    wind: Math.round(8 + w.storm * 62),
    visibilityM: Math.round(w.visibility ?? fallbackVisibility(w)),
    condition: storming ? "Tempête de sable" : w.phase === "Nuit" ? "Nuit claire, air sec" : "Ciel dégagé, air sec",
  };
}

function readSoil(w: WeatherSnapshot): SoilTemperature {
  const samples = thermalHistory(w.hour, w.storm);
  const values = samples.map((s) => s.soil);
  const current = soilTemperature(w.hour, w.storm);
  const before = soilTemperature(w.hour - 0.5, w.storm);
  return {
    current: round(current),
    min: round(Math.min(...values)),
    max: round(Math.max(...values)),
    average: round(values.reduce((a, b) => a + b, 0) / values.length),
    trend: current - before > 0.3 ? "rising" : before - current > 0.3 ? "falling" : "stable",
    samples: samples.map((s) => ({ ...s, soil: round(s.soil), outside: round(s.outside) })),
    depths: DEPTHS.map((d) => ({ ...d, value: round(soilAtDepth(w.hour, d.depthM, w.storm)) })),
  };
}

function readHazards(w: WeatherSnapshot, weather: WeatherReading, soil: SoilTemperature): Hazard[] {
  const hazards: Hazard[] = [];
  const storming = w.storm > T.stormActive;
  if (storming) {
    hazards.push({
      id: "sandstorm",
      kind: "sandstorm",
      title: "Tempête de sable en cours",
      level: w.storm > T.stormCritical ? "critical" : "warning",
      intensity: `${Math.round(w.storm * 100)} %`,
      visibilityM: weather.visibilityM,
      eta: w.stormEndsIn != null ? `Fin dans ${formatGameDuration(w.stormEndsIn)}` : w.mode === "storm" ? "Tempête maintenue (mode forcé)" : null,
      consequence: "Visibilité presque nulle : restez sur la piste ou abritez-vous.",
      active: true,
    });
  } else if (w.stormIn != null) {
    hazards.push({
      id: "sandstorm",
      kind: "sandstorm",
      title: "Prochaine tempête de sable",
      level: w.stormIn < T.stormSoonS ? "watch" : "information",
      intensity: "Prévue",
      visibilityM: null,
      eta: `Dans ${formatGameDuration(w.stormIn)}`,
      consequence: "Prévoyez un abri ou un retour vers l'oasis avant son arrivée.",
      active: w.stormIn < T.stormSoonS,
    });
  }
  if (weather.outside >= T.heatC || soil.current >= T.burningSoilC) {
    hazards.push({
      id: "heat",
      kind: "heat",
      title: "Chaleur extrême",
      level: "watch",
      intensity: `Air ${weather.outside.toFixed(0)} °C · sable ${soil.current.toFixed(0)} °C`,
      visibilityM: null,
      eta: null,
      consequence: "Déshydratation rapide : buvez régulièrement et évitez l'effort au soleil.",
      active: true,
    });
  }
  if (weather.outside <= T.coldC) {
    hazards.push({
      id: "cold",
      kind: "cold",
      title: "Nuit froide",
      level: "information",
      intensity: `Air ${weather.outside.toFixed(0)} °C`,
      visibilityM: null,
      eta: null,
      consequence: "Le désert se refroidit vite après le coucher du soleil : couvrez-vous.",
      active: true,
    });
  }
  return hazards;
}

function readForecast(w: WeatherSnapshot): Forecast[] {
  return [2, 4, 8].map((ahead) => {
    const hour = w.hour + ahead;
    const outside = outsideTemperature(hour);
    // 1 heure de jeu = 30 secondes réelles.
    const stormSoon = w.stormIn != null && w.stormIn / 30 <= ahead;
    const text = `${formatHour(hour)} · ${outside.toFixed(0)} °C${stormSoon ? " · tempête de sable prévue" : ""}`;
    const level: EnvironmentalSeverity = stormSoon ? "watch" : outside >= T.heatC ? "watch" : "information";
    return { label: `+${String(ahead).padStart(2, "0")} h`, text, level };
  });
}

export function buildEnvironmentalState(input: EnvironmentalInputs): EnvironmentalState {
  const { weather: w } = input;
  const weather = readWeather(w);
  const soil = readSoil(w);
  const hazards = readHazards(w, weather, soil);
  const waterPoints = input.map.waterPoints.map((p) => describeWater(p, input.player, input.observations[p.id] ?? null));
  const alerts: EnvironmentalAlert[] = [
    ...hazards
      .filter((h) => h.active && h.level !== "information")
      .map((h) => ({ id: `al-${h.id}`, severity: h.level, title: h.title, description: h.intensity + (h.eta ? ` · ${h.eta}` : ""), consequence: h.consequence, active: true })),
    ...waterPoints.map((p) => ({
      id: `al-water-${p.id}`,
      severity: "watch" as const,
      title: "Potabilité non vérifiée",
      description: `${p.name} : l'eau est disponible, mais aucune analyse n'a été faite.`,
      consequence: "Filtrez ou faites bouillir l'eau avant de la boire.",
      active: true,
    })),
  ];
  return { source: input.source, map: input.map, aerial: input.aerial, player: input.player, weather, soil, waterPoints, hazards, alerts, forecast: readForecast(w) };
}

export function getEnvironmentalSeverity(state: EnvironmentalState): EnvironmentalSeverity {
  if (state.hazards.some((item) => item.active && item.level === "critical")) return "critical";
  if (state.weather.visibilityM < T.criticalVisibilityM) return "critical";
  if (state.hazards.some((item) => item.active && item.level === "warning")) return "warning";
  if (state.hazards.some((item) => item.active && item.level === "watch")) return "watch";
  if (state.weather.visibilityM < T.watchVisibilityM) return "watch";
  return "information";
}

export function statusLabel(severity: EnvironmentalSeverity) {
  return { information: "Conditions normales", watch: "Vigilance", warning: "Conditions défavorables", critical: "Danger critique" }[severity];
}

export { formatHour };
