import { getMissionCategories, getMissionCategory } from "@/config/missionCategories";
import { getNormalizedMissions } from "@/config/missions";
import type {
  MissionAnomaly,
  MissionCategoryDefinition,
  MissionCategoryStats,
  MissionDefinition,
  MissionFilterOptions,
  MissionHistoryAction,
  MissionHistoryEntry,
  MissionOccurrence,
  MissionPersistedState,
  MissionPriority,
  MissionProgressStats,
  MissionStatus,
  MissionVerificationResult,
  MissionViewItem,
} from "@/core/types";

export const PRIORITY_WEIGHT: Record<MissionPriority, number> = {
  critical: 0,
  high: 1,
  normal: 2,
  low: 3,
};

export const PRIORITY_LABELS: Record<MissionPriority, string> = {
  critical: "Critique",
  high: "Haute",
  normal: "Normale",
  low: "Faible",
};

export const STATUS_LABELS: Record<MissionStatus, string> = {
  todo: "À effectuer",
  in_progress: "En cours",
  completed: "Terminée",
  waiting: "En attente",
  blocked: "Bloquée",
  anomaly: "Anomalie détectée",
};

export const FREQUENCY_LABELS: Record<MissionDefinition["frequency"], string> = {
  daily: "Quotidienne",
  weekly: "Hebdomadaire",
  monthly: "Mensuelle",
  once: "Ponctuelle",
  conditional: "Selon condition",
};

export const VERIFICATION_LABELS: Record<Exclude<MissionVerificationResult, null>, string> = {
  nominal: "Conforme / Nominal",
  warning: "Sous surveillance",
  critical: "Non conforme",
};

const HISTORY_LIMIT = 500;

/** Formate une date locale au format YYYY-MM-DD sans dépendre du fuseau UTC. */
export function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Calcule la date ISO simulée correspondant à `simulationDay` (Jour 1 = `baseDateIso`). */
export function getSimulationIsoDate(baseDateIso: string, simulationDay: number): string {
  const parts = baseDateIso.split("-").map(Number);
  const year = parts[0] || 2026;
  const month = (parts[1] || 1) - 1;
  const day = parts[2] || 1;
  const date = new Date(year, month, day + Math.max(0, simulationDay - 1));
  return toLocalIsoDate(date);
}

/** Formate un libellé lisible de journée de camp (ex: `Jour 1 · 03/12/2026`). */
export function formatSimulationDayLabel(baseDateIso: string, simulationDay: number): string {
  const iso = getSimulationIsoDate(baseDateIso, simulationDay);
  const [y, m, d] = iso.split("-");
  return `Jour ${simulationDay} · ${d}/${m}/${y}`;
}

function makeUid(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function getCycleWindow(def: MissionDefinition, simulationDay: number): { occurrenceId: string; active: boolean } {
  switch (def.frequency) {
    case "daily":
      return { occurrenceId: `occ_${def.id}_d${simulationDay}`, active: true };
    case "weekly": {
      const weekIndex = Math.floor((simulationDay - 1) / 7) + 1;
      const dayInWeek = ((simulationDay - 1) % 7) + 1;
      const targetDay = Math.max(1, Math.min(7, def.weeklyDay ?? 1));
      return {
        occurrenceId: `occ_${def.id}_w${weekIndex}`,
        active: dayInWeek >= targetDay,
      };
    }
    case "monthly": {
      const monthIndex = Math.floor((simulationDay - 1) / 30) + 1;
      const dayInMonth = ((simulationDay - 1) % 30) + 1;
      const targetDay = Math.max(1, Math.min(30, def.monthlyDay ?? 1));
      return {
        occurrenceId: `occ_${def.id}_m${monthIndex}`,
        active: dayInMonth >= targetDay,
      };
    }
    case "once":
      return { occurrenceId: `occ_${def.id}_once`, active: true };
    case "conditional":
      return { occurrenceId: `occ_${def.id}_d${simulationDay}`, active: false };
  }
}

function shouldExistForDay(
  def: MissionDefinition,
  state: MissionPersistedState,
): { occurrenceId: string; shouldCreate: boolean; isCurrentCycle: boolean } {
  if (def.frequency === "once") {
    const occurrenceId = `occ_${def.id}_once`;
    const completed = state.completedOnceIds.includes(def.id);
    return {
      occurrenceId,
      shouldCreate: def.enabled && !completed,
      isCurrentCycle: !completed || Boolean(state.occurrences[occurrenceId]?.simulationDay === state.simulation.simulationDay),
    };
  }
  if (def.frequency === "conditional") {
    const occurrenceId = `occ_${def.id}_d${state.simulation.simulationDay}`;
    const triggered = def.conditionTrigger
      ? state.simulation.activeConditions.includes(def.conditionTrigger)
      : state.simulation.activeConditions.length > 0;
    const existing = state.occurrences[occurrenceId];
    return {
      occurrenceId,
      shouldCreate: def.enabled && triggered,
      isCurrentCycle: Boolean(existing) || triggered,
    };
  }
  const { occurrenceId, active } = getCycleWindow(def, state.simulation.simulationDay);
  const existing = state.occurrences[occurrenceId];
  return {
    occurrenceId,
    shouldCreate: def.enabled && active,
    isCurrentCycle: active || Boolean(existing),
  };
}

/** Crée un état initial propre avec les occurrences du Jour 1. */
export function createInitialMissionState(
  definitions?: readonly MissionDefinition[],
  now: Date = new Date(),
): MissionPersistedState {
  const todayIso = toLocalIsoDate(now);
  const base: MissionPersistedState = {
    version: 1,
    simulation: {
      simulationDay: 1,
      baseDateIso: todayIso,
      lastRealDayKey: todayIso,
      timeSource: "simulation",
      activeConditions: [],
    },
    occurrences: {},
    history: [],
    completedOnceIds: [],
  };
  return reconcileMissionState(base, definitions, now.getTime());
}

/**
 * Réconcilie les définitions de configuration avec les occurrences persistées :
 * - détecte toute nouvelle mission ajoutée à `missions.ts`,
 * - évite les doublons,
 * - préserve l'historique des missions désactivées ou modifiées.
 */
export function reconcileMissionState(
  state: MissionPersistedState,
  definitions?: readonly MissionDefinition[],
  nowMs: number = Date.now(),
): MissionPersistedState {
  const normalized = getNormalizedMissions(definitions);
  const nextOccurrences: Record<string, MissionOccurrence> = { ...state.occurrences };
  const dateKey = getSimulationIsoDate(state.simulation.baseDateIso, state.simulation.simulationDay);
  let changed = false;

  for (const def of normalized) {
    const { occurrenceId, shouldCreate } = shouldExistForDay(def, state);
    const existing = nextOccurrences[occurrenceId];

    if (!existing) {
      if (!shouldCreate) continue;
      nextOccurrences[occurrenceId] = {
        occurrenceId,
        missionId: def.id,
        simulationDay: state.simulation.simulationDay,
        dateKey,
        status: "todo",
        checkedSteps: [],
        startedAt: null,
        completedAt: null,
        updatedAt: nowMs,
        verificationResult: null,
        comment: "",
        doubleValidated: false,
        anomalies: [],
        metricsNote: "",
        snapshotTitle: def.title,
        snapshotCategory: def.category,
        snapshotPriority: def.priority,
      };
      changed = true;
      continue;
    }

    // Met à jour l'instantané sur les occurrences non terminées si la définition a évolué.
    if (
      existing.status !== "completed" &&
      (existing.snapshotTitle !== def.title ||
        existing.snapshotCategory !== def.category ||
        existing.snapshotPriority !== def.priority)
    ) {
      nextOccurrences[occurrenceId] = {
        ...existing,
        snapshotTitle: def.title,
        snapshotCategory: def.category,
        snapshotPriority: def.priority,
      };
      changed = true;
    }
  }

  if (!changed) return state;
  return {
    ...state,
    occurrences: nextOccurrences,
  };
}

/**
 * Construit la liste des missions actives pour la journée de simulation courante,
 * incluant les missions reportées non terminées des jours précédents.
 */
export function buildActiveMissionItems(
  state: MissionPersistedState,
  definitions?: readonly MissionDefinition[],
  categories?: readonly MissionCategoryDefinition[],
): MissionViewItem[] {
  const normalized = getNormalizedMissions(definitions);
  const defMap = new Map(normalized.map((d) => [d.id, d]));
  const catList = getMissionCategories(categories);
  const currentCycleIds = new Set<string>();
  const items: MissionViewItem[] = [];

  for (const def of normalized) {
    const { occurrenceId, isCurrentCycle } = shouldExistForDay(def, state);
    const occ = state.occurrences[occurrenceId];
    if (!occ || !isCurrentCycle) continue;
    // Une mission désactivée n'apparaît plus si elle n'était pas commencée ni en anomalie.
    if (!def.enabled && occ.status === "todo") continue;

    currentCycleIds.add(occurrenceId);
    const unresolved = occ.anomalies.filter((a) => !a.resolved).length;
    items.push({
      definition: def,
      occurrence: occ,
      category: getMissionCategory(def.category, catList),
      isCarriedOver: occ.simulationDay < state.simulation.simulationDay && occ.status !== "completed",
      unresolvedAnomaliesCount: unresolved,
    });
  }

  // Conserve les occurrences en cours / bloquées / en attente / en anomalie des jours précédents.
  for (const occ of Object.values(state.occurrences)) {
    if (currentCycleIds.has(occ.occurrenceId)) continue;
    if (occ.simulationDay >= state.simulation.simulationDay) continue;
    const hasUnresolvedAnomaly = occ.anomalies.some((a) => !a.resolved);
    const mustKeepVisible =
      occ.status === "in_progress" ||
      occ.status === "blocked" ||
      occ.status === "waiting" ||
      occ.status === "anomaly" ||
      hasUnresolvedAnomaly;
    if (!mustKeepVisible) continue;

    const existingDef = defMap.get(occ.missionId);
    const fallbackDef: MissionDefinition = existingDef ?? {
      id: occ.missionId,
      title: occ.snapshotTitle,
      description: "Mission archivée ou retirée de la configuration.",
      category: occ.snapshotCategory,
      priority: occ.snapshotPriority,
      frequency: "daily",
      estimatedDuration: 10,
      instructions: [],
      required: false,
      enabled: false,
      order: 999,
    };

    items.push({
      definition: fallbackDef,
      occurrence: occ,
      category: getMissionCategory(fallbackDef.category, catList),
      isCarriedOver: true,
      unresolvedAnomaliesCount: occ.anomalies.filter((a) => !a.resolved).length,
    });
  }

  return items.sort((a, b) => {
    if (a.definition.order !== b.definition.order) return a.definition.order - b.definition.order;
    return PRIORITY_WEIGHT[a.definition.priority] - PRIORITY_WEIGHT[b.definition.priority];
  });
}

export function filterMissionItems(
  items: readonly MissionViewItem[],
  filters: MissionFilterOptions = {},
): MissionViewItem[] {
  const query = filters.search?.trim().toLowerCase() ?? "";
  const includeCompleted = filters.includeCompleted !== false;

  return items.filter((item) => {
    if (!includeCompleted && item.occurrence.status === "completed") return false;
    if (filters.category && filters.category !== "all" && item.definition.category !== filters.category) return false;
    if (filters.priority && filters.priority !== "all" && item.definition.priority !== filters.priority) return false;
    if (filters.status && filters.status !== "all" && item.occurrence.status !== filters.status) return false;
    if (query) {
      const haystack = [
        item.definition.title,
        item.definition.description,
        item.definition.id,
        item.category.label,
        ...(item.definition.tags ?? []),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function computeMissionProgress(items: readonly MissionViewItem[]): MissionProgressStats {
  const total = items.length;
  let completed = 0;
  let inProgress = 0;
  let todo = 0;
  let waiting = 0;
  let blocked = 0;
  let criticalTotal = 0;
  let criticalRemaining = 0;
  let anomaliesCount = 0;
  let unresolvedAnomaliesCount = 0;
  let estimatedMinutesRemaining = 0;
  let requiredTotal = 0;
  let requiredCompleted = 0;

  for (const item of items) {
    const status = item.occurrence.status;
    if (status === "completed") completed += 1;
    else if (status === "in_progress") inProgress += 1;
    else if (status === "waiting") waiting += 1;
    else if (status === "blocked") blocked += 1;
    else if (status === "todo") todo += 1;

    if (status === "anomaly") anomaliesCount += 1;
    unresolvedAnomaliesCount += item.unresolvedAnomaliesCount;

    if (item.definition.priority === "critical") {
      criticalTotal += 1;
      if (status !== "completed") criticalRemaining += 1;
    }

    if (item.definition.required) {
      requiredTotal += 1;
      if (status === "completed") requiredCompleted += 1;
    }

    if (status !== "completed") {
      estimatedMinutesRemaining += item.definition.estimatedDuration;
    }
  }

  const remaining = Math.max(0, total - completed);
  const completionRate = total === 0 ? 100 : Math.round((completed / total) * 100);

  return {
    total,
    completed,
    remaining,
    inProgress,
    todo,
    waiting,
    blocked,
    criticalTotal,
    criticalRemaining,
    anomaliesCount,
    unresolvedAnomaliesCount,
    completionRate,
    estimatedMinutesRemaining,
    requiredTotal,
    requiredCompleted,
  };
}

export function computeCategoryStats(
  items: readonly MissionViewItem[],
  categories?: readonly MissionCategoryDefinition[],
): MissionCategoryStats[] {
  const configured = getMissionCategories(categories);
  const byId = new Map<string, MissionCategoryStats>();

  for (const cat of configured) {
    byId.set(cat.id, {
      category: cat,
      total: 0,
      completed: 0,
      inProgress: 0,
      anomalies: 0,
      criticalRemaining: 0,
    });
  }

  for (const item of items) {
    let entry = byId.get(item.definition.category);
    if (!entry) {
      entry = {
        category: item.category,
        total: 0,
        completed: 0,
        inProgress: 0,
        anomalies: 0,
        criticalRemaining: 0,
      };
      byId.set(item.definition.category, entry);
    }
    entry.total += 1;
    if (item.occurrence.status === "completed") entry.completed += 1;
    if (item.occurrence.status === "in_progress") entry.inProgress += 1;
    if (item.occurrence.status === "anomaly" || item.unresolvedAnomaliesCount > 0) entry.anomalies += 1;
    if (item.definition.priority === "critical" && item.occurrence.status !== "completed") {
      entry.criticalRemaining += 1;
    }
  }

  return [...byId.values()].sort((a, b) => a.category.order - b.category.order);
}

// -----------------------------------------------------------------------------
// Transitions d'exécution (pures et immuables)
// -----------------------------------------------------------------------------

export interface MissionMutationResult {
  nextState: MissionPersistedState;
  changed: boolean;
  error?: string;
  historyEntry?: MissionHistoryEntry;
  anomaly?: MissionAnomaly;
}

function appendHistory(history: readonly MissionHistoryEntry[], entry: MissionHistoryEntry): MissionHistoryEntry[] {
  return [entry, ...history].slice(0, HISTORY_LIMIT);
}

function createHistoryEntry(
  occ: MissionOccurrence,
  def: MissionDefinition | undefined,
  action: MissionHistoryAction,
  statusAfter: MissionStatus,
  nowMs: number,
  extra?: Partial<Pick<MissionHistoryEntry, "comment" | "anomalyTitle" | "metricsNote" | "verificationResult">>,
): MissionHistoryEntry {
  return {
    id: makeUid("hist"),
    occurrenceId: occ.occurrenceId,
    missionId: occ.missionId,
    missionTitle: def?.title ?? occ.snapshotTitle,
    category: def?.category ?? occ.snapshotCategory,
    priority: def?.priority ?? occ.snapshotPriority,
    simulationDay: occ.simulationDay,
    dateKey: occ.dateKey,
    action,
    statusAfter,
    timestamp: nowMs,
    verificationResult: extra?.verificationResult ?? occ.verificationResult,
    comment: extra?.comment,
    anomalyTitle: extra?.anomalyTitle,
    metricsNote: extra?.metricsNote,
    isHealthCheck: def?.isHealthCheck,
  };
}

export function startMissionOccurrence(
  state: MissionPersistedState,
  occurrenceId: string,
  definitions?: readonly MissionDefinition[],
  nowMs: number = Date.now(),
): MissionMutationResult {
  const occ = state.occurrences[occurrenceId];
  if (!occ) return { nextState: state, changed: false, error: "Occurrence introuvable." };
  if (occ.status === "in_progress") return { nextState: state, changed: false };

  const def = getNormalizedMissions(definitions).find((d) => d.id === occ.missionId);
  const updated: MissionOccurrence = {
    ...occ,
    status: "in_progress",
    startedAt: occ.startedAt ?? nowMs,
    updatedAt: nowMs,
  };
  const historyEntry = createHistoryEntry(updated, def, "started", "in_progress", nowMs);

  return {
    changed: true,
    historyEntry,
    nextState: {
      ...state,
      occurrences: { ...state.occurrences, [occurrenceId]: updated },
      history: appendHistory(state.history, historyEntry),
    },
  };
}

export interface CompleteMissionInput {
  verificationResult?: MissionVerificationResult;
  comment?: string;
  doubleValidated?: boolean;
  metricsNote?: string;
}

export function completeMissionOccurrence(
  state: MissionPersistedState,
  occurrenceId: string,
  input: CompleteMissionInput = {},
  definitions?: readonly MissionDefinition[],
  nowMs: number = Date.now(),
): MissionMutationResult {
  const occ = state.occurrences[occurrenceId];
  if (!occ) return { nextState: state, changed: false, error: "Occurrence introuvable." };

  const def = getNormalizedMissions(definitions).find((d) => d.id === occ.missionId);
  const doubleValidated = input.doubleValidated ?? occ.doubleValidated;
  if (def?.requiresDoubleValidation && !doubleValidated) {
    return {
      nextState: state,
      changed: false,
      error: "Une confirmation supplémentaire est requise pour valider cette mission critique.",
    };
  }

  const verificationResult = input.verificationResult ?? occ.verificationResult ?? "nominal";
  const comment = input.comment !== undefined ? input.comment.trim() : occ.comment;
  const metricsNote = input.metricsNote !== undefined ? input.metricsNote.trim() : occ.metricsNote;
  const allStepIndices = def ? def.instructions.map((_, index) => index) : occ.checkedSteps;

  const updated: MissionOccurrence = {
    ...occ,
    status: "completed",
    startedAt: occ.startedAt ?? nowMs,
    completedAt: nowMs,
    updatedAt: nowMs,
    checkedSteps: allStepIndices,
    verificationResult,
    comment,
    metricsNote,
    doubleValidated,
  };

  const completedOnceIds =
    def?.frequency === "once" && !state.completedOnceIds.includes(def.id)
      ? [...state.completedOnceIds, def.id]
      : state.completedOnceIds;

  const historyEntry = createHistoryEntry(updated, def, "completed", "completed", nowMs, {
    comment: comment || undefined,
    metricsNote: metricsNote || undefined,
    verificationResult,
  });

  return {
    changed: true,
    historyEntry,
    nextState: {
      ...state,
      completedOnceIds,
      occurrences: { ...state.occurrences, [occurrenceId]: updated },
      history: appendHistory(state.history, historyEntry),
    },
  };
}

export function setMissionOccurrenceStatus(
  state: MissionPersistedState,
  occurrenceId: string,
  status: Exclude<MissionStatus, "completed">,
  comment?: string,
  definitions?: readonly MissionDefinition[],
  nowMs: number = Date.now(),
): MissionMutationResult {
  const occ = state.occurrences[occurrenceId];
  if (!occ) return { nextState: state, changed: false, error: "Occurrence introuvable." };

  const def = getNormalizedMissions(definitions).find((d) => d.id === occ.missionId);
  const trimmedComment = comment !== undefined ? comment.trim() : occ.comment;

  const updated: MissionOccurrence = {
    ...occ,
    status,
    startedAt: status === "in_progress" ? (occ.startedAt ?? nowMs) : occ.startedAt,
    completedAt: null,
    updatedAt: nowMs,
    comment: trimmedComment,
  };

  const action: MissionHistoryAction =
    status === "blocked"
      ? "blocked"
      : status === "waiting"
        ? "waiting"
        : status === "anomaly"
          ? "anomaly"
          : status === "todo"
            ? "reopened"
            : "started";

  const historyEntry = createHistoryEntry(updated, def, action, status, nowMs, {
    comment: trimmedComment || undefined,
  });

  return {
    changed: true,
    historyEntry,
    nextState: {
      ...state,
      occurrences: { ...state.occurrences, [occurrenceId]: updated },
      history: appendHistory(state.history, historyEntry),
    },
  };
}

export function toggleMissionInstructionStep(
  state: MissionPersistedState,
  occurrenceId: string,
  stepIndex: number,
  nowMs: number = Date.now(),
): MissionMutationResult {
  const occ = state.occurrences[occurrenceId];
  if (!occ) return { nextState: state, changed: false };

  const exists = occ.checkedSteps.includes(stepIndex);
  const checkedSteps = exists
    ? occ.checkedSteps.filter((idx) => idx !== stepIndex)
    : [...occ.checkedSteps, stepIndex].sort((a, b) => a - b);

  const nextStatus: MissionStatus =
    occ.status === "todo" && !exists ? "in_progress" : occ.status;

  const updated: MissionOccurrence = {
    ...occ,
    status: nextStatus,
    startedAt: nextStatus === "in_progress" ? (occ.startedAt ?? nowMs) : occ.startedAt,
    checkedSteps,
    updatedAt: nowMs,
  };

  return {
    changed: true,
    nextState: {
      ...state,
      occurrences: { ...state.occurrences, [occurrenceId]: updated },
    },
  };
}

export function updateMissionOccurrenceNotes(
  state: MissionPersistedState,
  occurrenceId: string,
  patch: { comment?: string; metricsNote?: string },
  nowMs: number = Date.now(),
): MissionMutationResult {
  const occ = state.occurrences[occurrenceId];
  if (!occ) return { nextState: state, changed: false };

  const updated: MissionOccurrence = {
    ...occ,
    comment: patch.comment !== undefined ? patch.comment : occ.comment,
    metricsNote: patch.metricsNote !== undefined ? patch.metricsNote : occ.metricsNote,
    updatedAt: nowMs,
  };

  return {
    changed: true,
    nextState: {
      ...state,
      occurrences: { ...state.occurrences, [occurrenceId]: updated },
    },
  };
}

export interface ReportAnomalyInput {
  title: string;
  description: string;
  severity: MissionPriority;
}

export function reportMissionAnomaly(
  state: MissionPersistedState,
  occurrenceId: string,
  input: ReportAnomalyInput,
  definitions?: readonly MissionDefinition[],
  nowMs: number = Date.now(),
): MissionMutationResult {
  const occ = state.occurrences[occurrenceId];
  if (!occ) return { nextState: state, changed: false, error: "Occurrence introuvable." };

  const title = input.title.trim();
  const description = input.description.trim();
  if (!title) return { nextState: state, changed: false, error: "Le titre de l'anomalie est requis." };

  const def = getNormalizedMissions(definitions).find((d) => d.id === occ.missionId);
  const anomaly: MissionAnomaly = {
    id: makeUid("anom"),
    missionId: occ.missionId,
    occurrenceId,
    title,
    description,
    severity: input.severity,
    reportedAt: nowMs,
    simulationDay: state.simulation.simulationDay,
    resolved: false,
    resolvedAt: null,
  };

  const updated: MissionOccurrence = {
    ...occ,
    status: "anomaly",
    startedAt: occ.startedAt ?? nowMs,
    completedAt: null,
    updatedAt: nowMs,
    verificationResult: input.severity === "critical" ? "critical" : "warning",
    anomalies: [anomaly, ...occ.anomalies],
  };

  const historyEntry = createHistoryEntry(updated, def, "anomaly", "anomaly", nowMs, {
    anomalyTitle: title,
    comment: description || undefined,
    verificationResult: updated.verificationResult,
  });

  return {
    changed: true,
    anomaly,
    historyEntry,
    nextState: {
      ...state,
      occurrences: { ...state.occurrences, [occurrenceId]: updated },
      history: appendHistory(state.history, historyEntry),
    },
  };
}

export function resolveMissionAnomaly(
  state: MissionPersistedState,
  occurrenceId: string,
  anomalyId: string,
  resolutionNote = "",
  definitions?: readonly MissionDefinition[],
  nowMs: number = Date.now(),
): MissionMutationResult {
  const occ = state.occurrences[occurrenceId];
  if (!occ) return { nextState: state, changed: false, error: "Occurrence introuvable." };

  const target = occ.anomalies.find((a) => a.id === anomalyId);
  if (!target || target.resolved) return { nextState: state, changed: false };

  const nextAnomalies = occ.anomalies.map((a) =>
    a.id === anomalyId
      ? { ...a, resolved: true, resolvedAt: nowMs, resolutionNote: resolutionNote.trim() || undefined }
      : a,
  );
  const stillHasUnresolved = nextAnomalies.some((a) => !a.resolved);
  const nextStatus: MissionStatus = stillHasUnresolved ? "anomaly" : "in_progress";
  const def = getNormalizedMissions(definitions).find((d) => d.id === occ.missionId);

  const updated: MissionOccurrence = {
    ...occ,
    status: nextStatus,
    anomalies: nextAnomalies,
    updatedAt: nowMs,
  };

  const historyEntry = createHistoryEntry(updated, def, "resolved_anomaly", nextStatus, nowMs, {
    anomalyTitle: target.title,
    comment: resolutionNote.trim() || undefined,
  });

  return {
    changed: true,
    historyEntry,
    nextState: {
      ...state,
      occurrences: { ...state.occurrences, [occurrenceId]: updated },
      history: appendHistory(state.history, historyEntry),
    },
  };
}

/** Passe la simulation à un jour donné (>= 1) et génère les nouvelles occurrences sans doublons. */
export function setSimulationDay(
  state: MissionPersistedState,
  targetDay: number,
  options: {
    timeSource?: "simulation" | "game-bridge";
    lastRealDayKey?: string;
    definitions?: readonly MissionDefinition[];
    nowMs?: number;
  } = {},
): MissionPersistedState {
  const nextDay = Math.max(1, Math.floor(targetDay));
  const nowMs = options.nowMs ?? Date.now();
  const nextRealKey = options.lastRealDayKey ?? state.simulation.lastRealDayKey;
  const nextSource = options.timeSource ?? state.simulation.timeSource;

  if (
    nextDay === state.simulation.simulationDay &&
    nextRealKey === state.simulation.lastRealDayKey &&
    nextSource === state.simulation.timeSource
  ) {
    return state;
  }

  const nextState: MissionPersistedState = {
    ...state,
    simulation: {
      ...state.simulation,
      simulationDay: nextDay,
      lastRealDayKey: nextRealKey,
      timeSource: nextSource,
    },
  };

  return reconcileMissionState(nextState, options.definitions, nowMs);
}

/** Active ou désactive une condition du camp et réconcilie les missions conditionnelles. */
export function setSimulationCondition(
  state: MissionPersistedState,
  conditionKey: string,
  enabled: boolean,
  definitions?: readonly MissionDefinition[],
  nowMs: number = Date.now(),
): MissionPersistedState {
  const current = state.simulation.activeConditions;
  const has = current.includes(conditionKey);
  if (has === enabled) return state;

  const activeConditions = enabled
    ? [...current, conditionKey]
    : current.filter((key) => key !== conditionKey);

  const nextState: MissionPersistedState = {
    ...state,
    simulation: {
      ...state.simulation,
      activeConditions,
    },
  };

  return reconcileMissionState(nextState, definitions, nowMs);
}
