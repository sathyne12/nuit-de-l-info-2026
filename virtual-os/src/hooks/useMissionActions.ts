import { useCallback } from "react";
import type { MissionStatus } from "@/core/types";
import { useOS } from "@/sdk/hooks";
import {
  completeMissionOccurrence,
  reportMissionAnomaly,
  resolveMissionAnomaly,
  setMissionOccurrenceStatus,
  startMissionOccurrence,
  toggleMissionInstructionStep,
  updateMissionOccurrenceNotes,
  type CompleteMissionInput,
  type ReportAnomalyInput,
} from "./missions/engine";
import { useMissionStore } from "./missions/store";

export interface MissionActionFeedback {
  ok: boolean;
  error?: string;
}

export interface UseMissionActionsOptions {
  /** Envoie une notification OS lors d'une anomalie critique ou haute. */
  notifyOnAnomaly?: boolean;
}

export interface UseMissionActionsResult {
  startMission(occurrenceId: string): MissionActionFeedback;
  completeMission(occurrenceId: string, input?: CompleteMissionInput): MissionActionFeedback;
  setStatus(occurrenceId: string, status: Exclude<MissionStatus, "completed">, comment?: string): MissionActionFeedback;
  blockMission(occurrenceId: string, reason?: string): MissionActionFeedback;
  waitMission(occurrenceId: string, reason?: string): MissionActionFeedback;
  reopenMission(occurrenceId: string): MissionActionFeedback;
  toggleStep(occurrenceId: string, stepIndex: number): void;
  updateNotes(occurrenceId: string, patch: { comment?: string; metricsNote?: string }): void;
  reportAnomaly(occurrenceId: string, input: ReportAnomalyInput): MissionActionFeedback;
  resolveAnomaly(occurrenceId: string, anomalyId: string, resolutionNote?: string): MissionActionFeedback;
}

/**
 * Expose les actions opérationnelles sur les occurrences de missions :
 * démarrer, valider, mettre en attente, bloquer, signaler et résoudre les anomalies.
 */
export function useMissionActions(options: UseMissionActionsOptions = {}): UseMissionActionsResult {
  const os = useOS();
  const { commit } = useMissionStore();
  const notifyOnAnomaly = options.notifyOnAnomaly !== false;

  const tryEmit = useCallback((fn: () => void) => {
    try {
      fn();
    } catch {
      // Ignorer si la permission events n'est pas déclarée.
    }
  }, []);

  const notifySafe = useCallback(
    (input: Parameters<typeof os.notifications.send>[0]) => {
      try {
        os.notifications.send(input);
      } catch {
        // Ignorer si la permission notifications n'est pas déclarée.
      }
    },
    [os],
  );

  const startMission = useCallback(
    (occurrenceId: string): MissionActionFeedback => {
      let feedback: MissionActionFeedback = { ok: false };
      commit((current) => {
        const res = startMissionOccurrence(current, occurrenceId);
        feedback = res.error ? { ok: false, error: res.error } : { ok: true };
        if (res.changed && res.historyEntry) {
          const entry = res.historyEntry;
          tryEmit(() =>
            os.events.emit("missions:status-changed", {
              missionId: entry.missionId,
              occurrenceId,
              status: "in_progress",
              simulationDay: entry.simulationDay,
            }),
          );
        }
        return res.nextState;
      });
      return feedback;
    },
    [commit, os, tryEmit],
  );

  const completeMission = useCallback(
    (occurrenceId: string, input?: CompleteMissionInput): MissionActionFeedback => {
      let feedback: MissionActionFeedback = { ok: false };
      commit((current) => {
        const res = completeMissionOccurrence(current, occurrenceId, input);
        feedback = res.error ? { ok: false, error: res.error } : { ok: true };
        if (res.changed && res.historyEntry) {
          const entry = res.historyEntry;
          tryEmit(() => {
            os.events.emit("missions:status-changed", {
              missionId: entry.missionId,
              occurrenceId,
              status: "completed",
              simulationDay: entry.simulationDay,
            });
            os.events.emit("missions:completed", {
              missionId: entry.missionId,
              occurrenceId,
              simulationDay: entry.simulationDay,
            });
          });
        }
        return res.nextState;
      });
      return feedback;
    },
    [commit, os, tryEmit],
  );

  const setStatus = useCallback(
    (occurrenceId: string, status: Exclude<MissionStatus, "completed">, comment?: string): MissionActionFeedback => {
      let feedback: MissionActionFeedback = { ok: false };
      commit((current) => {
        const res = setMissionOccurrenceStatus(current, occurrenceId, status, comment);
        feedback = res.error ? { ok: false, error: res.error } : { ok: true };
        if (res.changed && res.historyEntry) {
          const entry = res.historyEntry;
          tryEmit(() =>
            os.events.emit("missions:status-changed", {
              missionId: entry.missionId,
              occurrenceId,
              status,
              simulationDay: entry.simulationDay,
            }),
          );
        }
        return res.nextState;
      });
      return feedback;
    },
    [commit, os, tryEmit],
  );

  const blockMission = useCallback(
    (occurrenceId: string, reason?: string) => setStatus(occurrenceId, "blocked", reason),
    [setStatus],
  );

  const waitMission = useCallback(
    (occurrenceId: string, reason?: string) => setStatus(occurrenceId, "waiting", reason),
    [setStatus],
  );

  const reopenMission = useCallback(
    (occurrenceId: string) => setStatus(occurrenceId, "todo"),
    [setStatus],
  );

  const toggleStep = useCallback(
    (occurrenceId: string, stepIndex: number) => {
      commit((current) => toggleMissionInstructionStep(current, occurrenceId, stepIndex).nextState);
    },
    [commit],
  );

  const updateNotes = useCallback(
    (occurrenceId: string, patch: { comment?: string; metricsNote?: string }) => {
      commit((current) => updateMissionOccurrenceNotes(current, occurrenceId, patch).nextState);
    },
    [commit],
  );

  const reportAnomaly = useCallback(
    (occurrenceId: string, input: ReportAnomalyInput): MissionActionFeedback => {
      let feedback: MissionActionFeedback = { ok: false };
      commit((current) => {
        const res = reportMissionAnomaly(current, occurrenceId, input);
        feedback = res.error ? { ok: false, error: res.error } : { ok: true };
        if (res.changed && res.anomaly && res.historyEntry) {
          const entry = res.historyEntry;
          const anom = res.anomaly;
          tryEmit(() => {
            os.events.emit("missions:status-changed", {
              missionId: entry.missionId,
              occurrenceId,
              status: "anomaly",
              simulationDay: entry.simulationDay,
            });
            os.events.emit("missions:anomaly-reported", {
              missionId: entry.missionId,
              occurrenceId,
              anomalyId: anom.id,
              severity: anom.severity,
              title: anom.title,
            });
          });
          if (notifyOnAnomaly && (anom.severity === "critical" || anom.severity === "high")) {
            notifySafe({
              title: `Anomalie signalée — ${anom.title}`,
              message: `${entry.missionTitle}${anom.description ? ` · ${anom.description}` : ""}`,
              type: anom.severity === "critical" ? "error" : "warning",
              group: "cahier-missions",
              persistent: anom.severity === "critical",
            });
          }
        }
        return res.nextState;
      });
      return feedback;
    },
    [commit, notifyOnAnomaly, notifySafe, os, tryEmit],
  );

  const resolveAnomaly = useCallback(
    (occurrenceId: string, anomalyId: string, resolutionNote?: string): MissionActionFeedback => {
      let feedback: MissionActionFeedback = { ok: false };
      commit((current) => {
        const res = resolveMissionAnomaly(current, occurrenceId, anomalyId, resolutionNote);
        feedback = res.error ? { ok: false, error: res.error } : { ok: true };
        if (res.changed && res.historyEntry) {
          const entry = res.historyEntry;
          tryEmit(() => {
            os.events.emit("missions:anomaly-resolved", {
              missionId: entry.missionId,
              occurrenceId,
              anomalyId,
            });
            os.events.emit("missions:status-changed", {
              missionId: entry.missionId,
              occurrenceId,
              status: entry.statusAfter,
              simulationDay: entry.simulationDay,
            });
          });
        }
        return res.nextState;
      });
      return feedback;
    },
    [commit, os, tryEmit],
  );

  return {
    startMission,
    completeMission,
    setStatus,
    blockMission,
    waitMission,
    reopenMission,
    toggleStep,
    updateNotes,
    reportAnomaly,
    resolveAnomaly,
  };
}
