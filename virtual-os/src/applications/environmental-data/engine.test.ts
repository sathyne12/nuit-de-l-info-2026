import { describe, expect, it } from "vitest";
import { MAP_REFERENCE, cardinal, describeWater, outsideTemperature, soilAtDepth } from "./data";
import { buildEnvironmentalState, getEnvironmentalSeverity } from "./engine";

const base = { source: "GAME" as const, map: MAP_REFERENCE, aerial: null, observations: {} };

describe("données environnementales", () => {
  it("place le seul point d'eau de la carte : l'oasis, 23 m de rayon en (30 ; -20)", () => {
    expect(MAP_REFERENCE.waterPoints).toEqual([expect.objectContaining({ id: "OASIS_water", x: 30, z: -20, radius: 23 })]);
  });

  it("calcule la distance jusqu'à la rive et la direction depuis le joueur", () => {
    const point = describeWater(MAP_REFERENCE.waterPoints[0]!, { x: 30, z: 80 }, null);
    expect(point.distanceM).toBe(77); // 100 m jusqu'au centre, moins 23 m de rayon
    expect(point.direction).toBe("Nord"); // le nord est vers -Z
    expect(describeWater(MAP_REFERENCE.waterPoints[0]!, { x: 35, z: -20 }, null).direction).toBe("Sur place");
    expect(cardinal(10, 0)).toBe("Est");
  });

  it("suit le cycle jour/nuit : chaud l'après-midi, froid la nuit, stable en profondeur", () => {
    expect(outsideTemperature(15)).toBeCloseTo(40);
    expect(outsideTemperature(3)).toBeCloseTo(14);
    expect(Math.abs(soilAtDepth(14, 1) - soilAtDepth(2, 1))).toBeLessThan(1);
  });

  it("signale la tempête de sable du jeu et sa fin", () => {
    const state = buildEnvironmentalState({ ...base, player: null, weather: { hour: 12, phase: "Jour", mode: "auto", storm: 0.9, visibility: 45, stormIn: null, stormEndsIn: 20 } });
    expect(state.hazards[0]).toMatchObject({ kind: "sandstorm", active: true, level: "critical", eta: "Fin dans 40 min" });
    expect(getEnvironmentalSeverity(state)).toBe("critical");
  });

  it("annonce la prochaine tempête sans la déclarer active quand elle est lointaine", () => {
    const state = buildEnvironmentalState({ ...base, player: null, weather: { hour: 9, phase: "Jour", mode: "auto", storm: 0, visibility: 541, stormIn: 120, stormEndsIn: null } });
    expect(state.hazards.find((h) => h.kind === "sandstorm")).toMatchObject({ active: false, eta: "Dans 4 h 00" });
  });
});
