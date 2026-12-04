import { FlaskConical } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { MISSION_CATEGORIES, getMissionCategories } from "@/config/missionCategories";
import { MISSIONS, getNormalizedMissions } from "@/config/missions";
import type { MissionCategoryDefinition, MissionDefinition } from "@/core/types";
import {
  buildActiveMissionItems,
  completeMissionOccurrence,
  computeCategoryStats,
  computeMissionProgress,
  createInitialMissionState,
  filterMissionItems,
  reconcileMissionState,
  reportMissionAnomaly,
  resolveMissionAnomaly,
  setMissionOccurrenceStatus,
  setSimulationCondition,
  setSimulationDay,
  startMissionOccurrence,
  toggleMissionInstructionStep,
} from "./engine";

describe("mission engine", () => {
  it("charge toutes les catégories et missions configurées sans doublons", () => {
    const categories = getMissionCategories();
    const missions = getNormalizedMissions();
    expect(categories.length).toBe(MISSION_CATEGORIES.length);
    expect(missions.length).toBe(MISSIONS.length);

    const ids = new Set(missions.map((m) => m.id));
    expect(ids.size).toBe(missions.length);
  });

  it("gère les identifiants dupliqués et configurations incomplètes sans erreur", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const faulty = [
      { id: "dup-1", title: "Première", description: "Desc", category: "health", priority: "high", frequency: "daily", estimatedDuration: 10, instructions: ["Étape 1"], required: true, enabled: true, order: 1 },
      { id: "dup-1", title: "Doublon", description: "Desc", category: "health", priority: "low", frequency: "daily", estimatedDuration: 5, instructions: [], required: false, enabled: true, order: 2 },
      { id: "incomplete", title: "", category: "unknown-cat", priority: undefined, frequency: undefined, estimatedDuration: -3, instructions: ["", "Valide"], required: false, enabled: true, order: 3 } as unknown as MissionDefinition,
    ] as MissionDefinition[];

    const normalized = getNormalizedMissions(faulty);
    expect(normalized).toHaveLength(2);
    expect(normalized[0]!.title).toBe("Première");
    expect(normalized[1]!.id).toBe("incomplete");
    expect(normalized[1]!.priority).toBe("normal");
    expect(normalized[1]!.estimatedDuration).toBe(10);
    expect(normalized[1]!.instructions).toEqual(["Valide"]);
    warn.mockRestore();
  });

  it("détecte automatiquement une nouvelle mission et une nouvelle catégorie ajoutées à chaud", () => {
    const baseState = createInitialMissionState(MISSIONS, new Date(2026, 11, 3));
    const customCategory: MissionCategoryDefinition = {
      id: "geology",
      label: "Géologie",
      description: "Forages et carottes",
      icon: FlaskConical,
      color: "var(--os-info)",
      order: 8,
    };
    const newMission: MissionDefinition = {
      id: "geology-core-check",
      title: "Analyse des carottes de forage",
      description: "Vérifier les échantillons du secteur nord.",
      category: "geology",
      priority: "high",
      frequency: "daily",
      estimatedDuration: 12,
      instructions: ["Prélever l'échantillon", "Consigner la densité"],
      required: true,
      enabled: true,
      order: 99,
    };

    const reconciled = reconcileMissionState(baseState, [...MISSIONS, newMission]);
    const items = buildActiveMissionItems(reconciled, [...MISSIONS, newMission], [...MISSION_CATEGORIES, customCategory]);
    const added = items.find((item) => item.definition.id === "geology-core-check");
    expect(added).toBeDefined();
    expect(added?.category.label).toBe("Géologie");

    const catStats = computeCategoryStats(items, [...MISSION_CATEGORIES, customCategory]);
    expect(catStats.find((c) => c.category.id === "geology")?.total).toBe(1);
  });

  it("gère les statuts, étapes, double validation et progression", () => {
    let state = createInitialMissionState(MISSIONS, new Date(2026, 11, 3));
    let items = buildActiveMissionItems(state);
    const survivalO2 = items.find((i) => i.definition.id === "survival-oxygen-air")!;
    const occId = survivalO2.occurrence.occurrenceId;

    state = startMissionOccurrence(state, occId).nextState;
    state = toggleMissionInstructionStep(state, occId, 0).nextState;
    expect(state.occurrences[occId]!.status).toBe("in_progress");
    expect(state.occurrences[occId]!.checkedSteps).toEqual([0]);

    // Refus sans double validation
    const rejected = completeMissionOccurrence(state, occId, { verificationResult: "nominal", doubleValidated: false });
    expect(rejected.changed).toBe(false);
    expect(rejected.error).toBeTruthy();

    // Accepté avec double validation
    const accepted = completeMissionOccurrence(state, occId, {
      verificationResult: "nominal",
      comment: "Pression O2 nominale",
      doubleValidated: true,
    });
    expect(accepted.changed).toBe(true);
    state = accepted.nextState;
    expect(state.occurrences[occId]!.status).toBe("completed");
    expect(state.history[0]!.action).toBe("completed");

    items = buildActiveMissionItems(state);
    const progress = computeMissionProgress(items);
    expect(progress.completed).toBe(1);
    expect(progress.remaining).toBe(progress.total - 1);
    expect(progress.completionRate).toBe(Math.round((1 / progress.total) * 100));
  });

  it("gère signalement et résolution d'anomalies ainsi que statuts bloqués/attente", () => {
    let state = createInitialMissionState(MISSIONS, new Date(2026, 11, 3));
    const items = buildActiveMissionItems(state);
    const solar = items.find((i) => i.definition.id === "energy-solar-production")!;
    const occId = solar.occurrence.occurrenceId;

    state = setMissionOccurrenceStatus(state, occId, "waiting", "Attente fin de rafale").nextState;
    expect(state.occurrences[occId]!.status).toBe("waiting");

    state = setMissionOccurrenceStatus(state, occId, "blocked", "Câble sectionné").nextState;
    expect(state.occurrences[occId]!.status).toBe("blocked");

    const anomRes = reportMissionAnomaly(state, occId, {
      title: "Baisse de rendement panneau B2",
      description: "Chute de 35 % détectée lors de l'inspection.",
      severity: "critical",
    });
    expect(anomRes.changed).toBe(true);
    state = anomRes.nextState;
    expect(state.occurrences[occId]!.status).toBe("anomaly");

    const resolvedRes = resolveMissionAnomaly(state, occId, anomRes.anomaly!.id, "Connecteur remplacé");
    state = resolvedRes.nextState;
    expect(state.occurrences[occId]!.anomalies[0]!.resolved).toBe(true);
    expect(state.occurrences[occId]!.status).toBe("in_progress");
  });

  it("renouvelle les missions quotidiennes sans doublons, préserve l'en-cours et gère les fréquences", () => {
    let state = createInitialMissionState(MISSIONS, new Date(2026, 11, 3));
    const day1Items = buildActiveMissionItems(state);
    const health = day1Items.find((i) => i.definition.id === "health-daily-checkup")!;
    const onceMission = day1Items.find((i) => i.definition.frequency === "once")!;

    // Mission laissée en cours au Jour 1
    state = startMissionOccurrence(state, health.occurrence.occurrenceId).nextState;
    // Mission ponctuelle terminée au Jour 1
    state = completeMissionOccurrence(state, onceMission.occurrence.occurrenceId, { verificationResult: "nominal" }).nextState;

    // Passage au Jour 2
    state = setSimulationDay(state, 2);
    // Double appel idempotent : aucun doublon créé
    const stateBefore = state;
    state = reconcileMissionState(state);
    expect(state).toBe(stateBefore);

    const day2Items = buildActiveMissionItems(state);
    // La nouvelle occurrence quotidienne Jour 2 existe
    expect(day2Items.some((i) => i.definition.id === "health-daily-checkup" && i.occurrence.simulationDay === 2)).toBe(true);
    // L'occurrence Jour 1 en cours est conservée comme reportée
    const carried = day2Items.find((i) => i.occurrence.occurrenceId === health.occurrence.occurrenceId);
    expect(carried?.isCarriedOver).toBe(true);
    expect(carried?.occurrence.status).toBe("in_progress");
    // La mission ponctuelle complétée n'est pas régénérée au Jour 2
    expect(day2Items.some((i) => i.definition.id === onceMission.definition.id)).toBe(false);

    // Condition tempête active la mission conditionnelle
    state = setSimulationCondition(state, "storm_alert", true);
    const stormItems = buildActiveMissionItems(state);
    expect(stormItems.some((i) => i.definition.id === "survival-storm-protocol")).toBe(true);
  });

  it("conserve l'historique si une mission est désactivée", () => {
    let state = createInitialMissionState(MISSIONS, new Date(2026, 11, 3));
    const item = buildActiveMissionItems(state).find((i) => i.definition.id === "camp-stocks-resources")!;
    state = completeMissionOccurrence(state, item.occurrence.occurrenceId, { verificationResult: "nominal" }).nextState;

    const modifiedMissions = MISSIONS.map((m) =>
      m.id === "camp-stocks-resources" ? { ...m, enabled: false } : m,
    );
    state = setSimulationDay(state, 2, { definitions: modifiedMissions });
    const day2Items = buildActiveMissionItems(state, modifiedMissions);

    expect(day2Items.some((i) => i.definition.id === "camp-stocks-resources")).toBe(false);
    expect(state.history.some((h) => h.missionId === "camp-stocks-resources" && h.action === "completed")).toBe(true);
  });

  it("filtre par catégorie, priorité, statut et recherche textuelle", () => {
    const state = createInitialMissionState(MISSIONS, new Date(2026, 11, 3));
    const items = buildActiveMissionItems(state);

    const filtered = filterMissionItems(items, {
      category: "survival",
      priority: "critical",
      search: "oxygène",
    });
    expect(filtered.map((i) => i.definition.id)).toEqual(["survival-oxygen-air"]);
  });
});
