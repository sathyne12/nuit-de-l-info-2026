import { VITAL_NEEDS_CONFIG, vitalNeedConfig } from "./config";
import type { VitalNeedId, VitalNeedStatus, VitalNeedsAction, VitalNeedsState } from "./types";

export function clamp(value: number) { return Math.max(0, Math.min(100, Math.round(value * 10) / 10)); }
export function statusOf(id: VitalNeedId, value: number): VitalNeedStatus {
  const t = vitalNeedConfig(id).thresholds;
  if (value >= t.satisfying) return "satisfying";
  if (value >= t.watch) return "watch";
  if (value >= t.concern) return "concern";
  return "critical";
}

function change(state: VitalNeedsState, id: VitalNeedId, delta: number, action: string) {
  const previous = state.needs[id].value;
  const value = clamp(previous + delta);
  state.needs[id] = { ...state.needs[id], value, lastAction: action, trend: value > previous ? "up" : value < previous ? "down" : "steady", history: [...state.needs[id].history.slice(-39), value] };
}

export function createInitialState(): VitalNeedsState {
  const needs = Object.fromEntries(VITAL_NEEDS_CONFIG.map((config) => [config.id, { value: config.initialValue, history: [config.initialValue], lastAction: "Initialisation du camp", trend: "steady", ...(config.id === "temperature" ? { temperatureC: 36.8 } : {}) }])) as VitalNeedsState["needs"];
  return { needs, paused: false, timeScale: 1, lastTick: Date.now(), alerts: [], eventLog: ["Surveillance des constantes activée"] };
}

function cloneState(previous: VitalNeedsState): VitalNeedsState {
  return { ...previous, needs: structuredClone(previous.needs), alerts: structuredClone(previous.alerts), eventLog: [...previous.eventLog] };
}

export function tick(previous: VitalNeedsState, elapsedSeconds: number): VitalNeedsState {
  if (previous.paused || elapsedSeconds <= 0) return previous;
  const state = cloneState(previous);
  const minutes = elapsedSeconds / 60 * state.timeScale;
  for (const config of VITAL_NEEDS_CONFIG) change(state, config.id, -config.decayPerMinute * minutes, "Évolution naturelle");
  const hydrationPenalty = Math.max(0, (60 - state.needs.hydration.value) / 100) * minutes * 0.12;
  const fatiguePenalty = Math.max(0, (55 - state.needs.fatigue.value) / 100) * minutes * 0.1;
  const mentalPenalty = Math.max(0, (60 - state.needs.mental.value) / 100) * minutes * 0.08;
  change(state, "concentration", -(hydrationPenalty + fatiguePenalty + mentalPenalty), "Influences croisées");
  const thermalDistance = Math.abs((state.needs.temperature.temperatureC ?? 36.8) - 36.8);
  change(state, "temperature", -Math.max(0, thermalDistance - 0.5) * minutes * 0.2, "Régulation thermique");
  state.lastTick = Date.now();
  state.alerts = buildAlerts(state);
  return state;
}

export function applyAction(previous: VitalNeedsState, action: VitalNeedsAction): VitalNeedsState {
  const state = cloneState(previous);
  switch (action.type) {
    case "eat": change(state, "food", action.amount ?? 22, "Repas consommé"); break;
    case "drink": change(state, "hydration", action.amount ?? 25, "Eau consommée"); break;
    case "rest": change(state, "fatigue", action.amount ?? 15, "Repos"); change(state, "concentration", 8, "Repos"); change(state, "mental", 4, "Repos"); break;
    case "sleep": change(state, "fatigue", action.amount ?? 45, "Sommeil"); change(state, "concentration", 18, "Sommeil"); change(state, "mental", 10, "Sommeil"); break;
    case "shower": change(state, "hygiene", action.amount ?? 35, "Opération d’hygiène"); break;
    case "work": { const intensity = action.intensity ?? 1; change(state, "fatigue", -10 * intensity, "Travail"); change(state, "concentration", -5 * intensity, "Travail"); change(state, "food", -3 * intensity, "Travail"); change(state, "hydration", -4 * intensity, "Travail"); break; }
    case "stress": change(state, "mental", -(action.amount ?? 18), "Événement stressant"); change(state, "concentration", -8, "Événement stressant"); break;
    case "oxygen-repair": change(state, "oxygen", 30, "Système d’oxygénation réparé"); break;
    case "thermal-repair": state.needs.temperature.temperatureC = 36.8; change(state, "temperature", 30, "Régulation thermique réparée"); break;
    case "set": change(state, action.needId, action.value - state.needs[action.needId].value, "Réglage DEMO"); break;
    case "boost": if (state.needs[action.needId]) change(state, action.needId, action.amount, action.label ?? "Objet utilisé"); break;
  }
  state.eventLog = [...state.eventLog.slice(-19), state.needs["food"].lastAction];
  state.alerts = buildAlerts(state);
  return state;
}

export function buildAlerts(state: VitalNeedsState) {
  return VITAL_NEEDS_CONFIG.map((config) => { const status = statusOf(config.id, state.needs[config.id].value); const level: "critical" | "warning" | "watch" | "information" = status === "critical" ? "critical" : status === "concern" ? "warning" : status === "watch" ? "watch" : "information"; return { id: `vital-${config.id}`, needId: config.id, level, active: status !== "satisfying", message: `${config.name} : ${status === "critical" ? "niveau critique" : status === "concern" ? "surveillance renforcée" : status === "watch" ? "vigilance" : "niveau satisfaisant"}` }; });
}
