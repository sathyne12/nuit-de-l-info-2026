import { useEffect, useMemo, useState } from "react";
import { useAppStorage, useOS } from "@/sdk";
import type { WeatherSnapshot } from "../../meteo/types";
import { ENVIRONMENTAL_THRESHOLDS } from "../config";
import { MAP_REFERENCE, formatHour } from "../data";
import { buildEnvironmentalState, getEnvironmentalSeverity } from "../engine";
import type { EnvironmentalMap, PlayerFix } from "../types";

type Player = Awaited<ReturnType<ReturnType<typeof useOS>["game"]["getPlayer"]>>;

/** Position et cap du joueur, au même format que l'application GPS. */
function readFix(player: Player): PlayerFix | null {
  // Sous terre (labyrinthe de la grotte) : pas de signal GPS, donc pas de position.
  if (player?.data.gps === false) return null;
  const p = player?.data.position, r = player?.data.orientation;
  if (!p || typeof p !== "object" || Array.isArray(p) || typeof p.x !== "number" || typeof p.y !== "number" || typeof p.z !== "number") return null;
  const yaw = r && typeof r === "object" && !Array.isArray(r) && typeof r.yaw === "number" ? r.yaw : 0;
  return { x: p.x, y: p.y, z: p.z, heading: (360 - ((yaw * 180) / Math.PI) % 360) % 360 };
}

/** Sans jeu (mode démo) : l'heure locale tient lieu d'heure du jeu, sans tempête. */
function demoWeather(): WeatherSnapshot {
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;
  const phase = hour < 5 || hour >= 20 ? "Nuit" : hour < 7 ? "Aube" : hour < 18 ? "Jour" : "Crépuscule";
  return { hour, phase, mode: "clear", storm: 0, stormIn: null, stormEndsIn: null };
}

/**
 * Données environnementales calculées à partir du jeu : points d'eau de la carte, météo (heure,
 * tempête, brouillard), position du joueur et vue aérienne. En mode démo, la carte de référence
 * (relevée dans desert.glb) et l'heure locale prennent le relais.
 */
export function useEnvironmentalData() {
  const { game } = useOS();
  const [map, setMap] = useState<EnvironmentalMap | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [aerial, setAerial] = useState<string | null>(null);
  const [player, setPlayer] = useState<PlayerFix | null>(null);
  const [fallback, setFallback] = useState(demoWeather);
  const [observations, setObservations] = useAppStorage<Record<string, string>>("observations", {});

  useEffect(() => {
    let active = true;
    const off = [
      game.on("environment:map", (m) => setMap(m)),
      game.on("weather:updated", (w) => setWeather(w)),
      game.on("gps:map", (m) => setAerial(m.image)),
      game.on("player:updated", (p) => setPlayer(readFix(p))),
    ];
    void game.getPlayer().then((p) => active && setPlayer(readFix(p)));
    game.send("environment:request", {});
    game.send("weather:request", {});
    game.send("gps:request", {});
    const timer = window.setInterval(() => setFallback(demoWeather()), 30_000);
    return () => {
      active = false;
      off.forEach((fn) => fn());
      window.clearInterval(timer);
    };
  }, [game]);

  const source = map || weather ? "GAME" : "DEMO";
  const current = weather ?? fallback;
  const activeMap = map ?? MAP_REFERENCE;

  // Le joueur au bord d'un point d'eau l'« observe » : l'heure du jeu est enregistrée (arrondie à 10 min).
  useEffect(() => {
    if (!player) return;
    const label = formatHour(Math.floor(current.hour * 6) / 6);
    const reached = activeMap.waterPoints.filter(
      (p) => Math.hypot(p.x - player.x, p.z - player.z) - p.radius <= ENVIRONMENTAL_THRESHOLDS.observationRangeM && observations[p.id] !== label,
    );
    if (reached.length) setObservations({ ...observations, ...Object.fromEntries(reached.map((p) => [p.id, label])) });
  }, [player, current.hour, activeMap, observations, setObservations]);

  return useMemo(() => {
    const state = buildEnvironmentalState({ source, map: activeMap, weather: current, player, aerial, observations });
    return { ...state, severity: getEnvironmentalSeverity(state) };
  }, [source, activeMap, current, player, aerial, observations]);
}

export type EnvironmentalData = ReturnType<typeof useEnvironmentalData>;
