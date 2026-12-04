import { useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, History } from "lucide-react";
import {
  VERIFICATION_LABELS,
  cn,
  formatTime,
  useMissionHistory,
  useSetting,
  type MissionHistoryAction,
} from "@/sdk";
import { PriorityBadge, StatusBadge } from "./MissionBadges";

const ACTION_LABELS: Record<MissionHistoryAction, string> = {
  started: "Démarrée",
  completed: "Validée",
  blocked: "Bloquée",
  waiting: "Mise en attente",
  anomaly: "Anomalie signalée",
  resolved_anomaly: "Anomalie résolue",
  reopened: "Réouverte",
  day_changed: "Changement de jour",
};

interface MissionHistoryViewProps {
  onOpenOccurrence: (occurrenceId: string) => void;
  onResolveAnomaly: (occurrenceId: string, anomalyId: string, note?: string) => void;
}

export function MissionHistoryView({ onOpenOccurrence, onResolveAnomaly }: MissionHistoryViewProps) {
  const timeFormat = useSetting("timeFormat");
  const [subTab, setSubTab] = useState<"journal" | "health" | "anomalies">("journal");
  const [selectedDay, setSelectedDay] = useState<number | "all">("all");

  const { entries, healthBilans, allAnomalies, unresolvedAnomalies, availableDays } = useMissionHistory(
    selectedDay === "all" ? undefined : { simulationDay: selectedDay },
  );

  return (
    <div data-no-drag className="flex min-h-0 flex-1 cursor-default flex-col">
      {/* Sous-navigation Historique */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-3 py-2">
        <div className="inline-flex rounded-control border border-line bg-control p-0.5">
          <button
            type="button"
            onClick={() => setSubTab("journal")}
            className={cn(
              "inline-flex h-6.5 items-center gap-1 rounded-[calc(var(--os-radius-control)-2px)] px-2 text-[11px] font-medium",
              subTab === "journal" ? "bg-window text-fg shadow-sm" : "text-fg-muted hover:text-fg",
            )}
          >
            <History size={11} /> Journal ({entries.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("health")}
            className={cn(
              "inline-flex h-6.5 items-center gap-1 rounded-[calc(var(--os-radius-control)-2px)] px-2 text-[11px] font-medium",
              subTab === "health" ? "bg-window text-fg shadow-sm" : "text-fg-muted hover:text-fg",
            )}
          >
            <Activity size={11} /> Bilans santé ({healthBilans.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("anomalies")}
            className={cn(
              "inline-flex h-6.5 items-center gap-1 rounded-[calc(var(--os-radius-control)-2px)] px-2 text-[11px] font-medium",
              subTab === "anomalies" ? "bg-window text-fg shadow-sm" : "text-fg-muted hover:text-fg",
            )}
          >
            <AlertTriangle size={11} className={unresolvedAnomalies.length > 0 ? "text-danger" : undefined} />
            Anomalies ({unresolvedAnomalies.length}/{allAnomalies.length})
          </button>
        </div>

        {subTab === "journal" && (
          <select
            aria-label="Filtrer l'historique par jour"
            value={selectedDay === "all" ? "all" : String(selectedDay)}
            onChange={(event) => {
              const val = event.target.value;
              setSelectedDay(val === "all" ? "all" : Number(val));
            }}
            className="h-7 rounded-control border border-line bg-control px-2 text-[11px] text-fg"
          >
            <option value="all">Tous les jours</option>
            {availableDays.map((day) => (
              <option key={day} value={day}>
                Jour {day}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="vos-scroll min-h-0 flex-1 space-y-2 p-3">
        {subTab === "journal" && (
          <>
            {entries.length === 0 && (
              <p className="py-8 text-center text-xs text-fg-muted">
                Aucune activité enregistrée pour cette sélection.
              </p>
            )}
            {entries.map((entry) => (
              <article key={entry.id} className="rounded-control border border-line bg-surface-2 p-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-chip bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-fg-muted">
                      J{entry.simulationDay}
                    </span>
                    <span className="font-semibold text-fg">{ACTION_LABELS[entry.action]}</span>
                    <StatusBadge status={entry.statusAfter} />
                  </div>
                  <time className="text-[10.5px] text-fg-subtle tabular-nums">
                    {formatTime(new Date(entry.timestamp), timeFormat, true)}
                  </time>
                </div>
                <div className="mt-1 font-medium text-fg">{entry.missionTitle}</div>
                {entry.verificationResult && (
                  <div className="mt-0.5 text-[11px] text-fg-muted">
                    Résultat : {VERIFICATION_LABELS[entry.verificationResult]}
                  </div>
                )}
                {entry.anomalyTitle && (
                  <div className="mt-0.5 text-[11px] text-danger">Anomalie : {entry.anomalyTitle}</div>
                )}
                {entry.metricsNote && (
                  <div className="mt-0.5 font-mono-os text-[10.5px] text-fg-muted">
                    Relevé : {entry.metricsNote}
                  </div>
                )}
                {entry.comment && <p className="mt-1 text-[11px] text-fg-muted">« {entry.comment} »</p>}
              </article>
            ))}
          </>
        )}

        {subTab === "health" && (
          <>
            {healthBilans.length === 0 && (
              <p className="py-8 text-center text-xs text-fg-muted">
                Aucun bilan de santé validé pour le moment.
              </p>
            )}
            {healthBilans.map((entry) => (
              <article key={entry.id} className="rounded-control border border-line bg-surface-2 p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-fg">
                    Jour {entry.simulationDay} ({entry.dateKey}) — {entry.missionTitle}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10.5px] text-success">
                    <CheckCircle2 size={11} /> Validé
                  </span>
                </div>
                {entry.verificationResult && (
                  <div className="mt-1 text-[11px] text-fg-muted">
                    État constaté : {VERIFICATION_LABELS[entry.verificationResult]}
                  </div>
                )}
                {entry.metricsNote && (
                  <div className="mt-1 rounded-chip bg-surface px-2 py-1 font-mono-os text-[11px] text-fg">
                    {entry.metricsNote}
                  </div>
                )}
                {entry.comment && <p className="mt-1 text-[11px] text-fg-muted">{entry.comment}</p>}
              </article>
            ))}
          </>
        )}

        {subTab === "anomalies" && (
          <>
            {allAnomalies.length === 0 && (
              <p className="py-8 text-center text-xs text-fg-muted">Aucune anomalie enregistrée dans le camp.</p>
            )}
            {allAnomalies.map((anomaly) => (
              <article
                key={anomaly.id}
                className={cn(
                  "rounded-control border p-2.5 text-xs",
                  anomaly.resolved ? "border-line bg-surface opacity-75" : "border-danger/40 bg-surface-2",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <PriorityBadge priority={anomaly.severity} />
                    <span className="font-semibold text-fg">{anomaly.title}</span>
                  </div>
                  <span className="text-[10.5px] text-fg-subtle tabular-nums">
                    Jour {anomaly.simulationDay} · {formatTime(new Date(anomaly.reportedAt), timeFormat)}
                  </span>
                </div>
                {anomaly.description && <p className="mt-1 text-[11px] text-fg-muted">{anomaly.description}</p>}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenOccurrence(anomaly.occurrenceId)}
                    className="text-[11px] font-medium text-accent hover:underline"
                  >
                    Ouvrir la mission
                  </button>
                  {anomaly.resolved ? (
                    <span className="text-[10.5px] font-medium text-success">Résolue</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onResolveAnomaly(anomaly.occurrenceId, anomaly.id, "Résolue depuis le registre")}
                      className="rounded-chip border border-line bg-control px-2 py-0.5 text-[10.5px] font-medium hover:bg-hover"
                    >
                      Marquer résolue
                    </button>
                  )}
                </div>
              </article>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
