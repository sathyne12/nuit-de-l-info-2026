export type VitalNeedId =
  | "food"
  | "hydration"
  | "fatigue"
  | "oxygen"
  | "temperature"
  | "concentration"
  | "mental"
  | "hygiene";

export type VitalNeedStatus = "satisfying" | "watch" | "concern" | "critical";
export type VitalNeedAlertLevel = "information" | "watch" | "warning" | "critical";

export interface VitalNeedConfig {
  id: VitalNeedId;
  name: string;
  shortName: string;
  description: string;
  icon: string;
  initialValue: number;
  decayPerMinute: number;
  factors: string[];
  recovery: string[];
  consequences: string[];
  thresholds: { satisfying: number; watch: number; concern: number };
}

export interface VitalNeedSnapshot {
  value: number;
  history: number[];
  lastAction: string;
  temperatureC?: number;
  trend: "up" | "down" | "steady";
}

export interface VitalAlert {
  id: string;
  needId: VitalNeedId;
  level: VitalNeedAlertLevel;
  message: string;
  active: boolean;
}

export interface VitalNeedsState {
  needs: Record<VitalNeedId, VitalNeedSnapshot>;
  paused: boolean;
  timeScale: number;
  lastTick: number;
  alerts: VitalAlert[];
  eventLog: string[];
}

export type VitalNeedsAction =
  | { type: "eat"; amount?: number }
  | { type: "drink"; amount?: number }
  | { type: "rest"; amount?: number }
  | { type: "sleep"; amount?: number }
  | { type: "shower"; amount?: number }
  | { type: "work"; intensity?: number }
  | { type: "stress"; amount?: number }
  | { type: "oxygen-repair" }
  | { type: "thermal-repair" }
  | { type: "set"; needId: VitalNeedId; value: number }
  /** Variation libre d'une jauge (objets de l'inventaire) ; `label` apparaît comme dernier événement. */
  | { type: "boost"; needId: VitalNeedId; amount: number; label?: string };
