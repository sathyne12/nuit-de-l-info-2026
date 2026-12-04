import { ArrowLeft, Check } from "lucide-react";
import type { ReactNode } from "react";
import {
  FREQUENCY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  cn,
  formatTime,
  useSetting,
  type MissionPriority,
  type MissionStatus,
  type MissionVerificationResult,
  type MissionViewItem,
} from "@/sdk";
import type { MissionActionFeedback } from "@/sdk";

interface MissionDetailViewProps {
  item: MissionViewItem;
  showBack: boolean;
  onBack: () => void;
  onComplete: (occurrenceId: string, input?: { verificationResult?: MissionVerificationResult; doubleValidated?: boolean }) => MissionActionFeedback;
  onReopen: (occurrenceId: string) => MissionActionFeedback;
  onToggleStep: (occurrenceId: string, stepIndex: number) => void;
  onResolveAnomaly: (occurrenceId: string, anomalyId: string, resolutionNote?: string) => MissionActionFeedback;
}

/* Hallmark · waive 26b · no control on this screen has a disabled state in its logic · nothing to style until one exists */
const FOCUS = cn("outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent");

/** La couleur ne sert qu'aux états qui demandent l'attention. */
const PRIORITY_TONE: Partial<Record<MissionPriority, string>> = { critical: "text-danger", high: "text-warning" };
const STATUS_TONE: Partial<Record<MissionStatus, string>> = {
  in_progress: "text-info",
  completed: "text-success",
  waiting: "text-warning",
  anomaly: "text-danger",
};

function Fact({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-fg-subtle">{label}</dt>
      <dd className={cn("mt-0.5 text-sm text-fg [overflow-wrap:anywhere]", className)}>{children}</dd>
    </div>
  );
}

export function MissionDetailView({ item, showBack, onBack, onComplete, onReopen, onToggleStep, onResolveAnomaly }: MissionDetailViewProps) {
  const timeFormat = useSetting("timeFormat");
  const { definition: def, occurrence: occ, category } = item;
  const CategoryIcon = category.icon;
  const stepCount = def.instructions.length;

  const toggleStep = (stepIndex: number) => {
    const wasChecked = occ.checkedSteps.includes(stepIndex);
    const completesProcedure = !wasChecked && def.instructions.length > 0 && occ.checkedSteps.length === def.instructions.length - 1;
    if (wasChecked && occ.status === "completed") onReopen(occ.occurrenceId);
    onToggleStep(occ.occurrenceId, stepIndex);
    if (completesProcedure) onComplete(occ.occurrenceId, { doubleValidated: true });
  };

  return (
    <div data-no-drag className="vos-scroll @container flex min-h-0 flex-1 cursor-default flex-col overflow-auto">
      <header className="px-5 pt-4 pb-4">
        <div className="flex min-h-7 items-center gap-3">
          {showBack && (
            <button
              type="button"
              onClick={onBack}
              className={cn(
                FOCUS,
                "-ml-2 inline-flex h-7 items-center gap-1 rounded-control px-2 text-xs font-medium text-fg-muted transition-colors hover:bg-hover hover:text-fg active:bg-active",
              )}
            >
              <ArrowLeft size={14} aria-hidden />
              Liste
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
            <span aria-hidden className="inline-flex" style={{ color: category.color }}>
              <CategoryIcon size={13} />
            </span>
            {category.label}
          </span>
        </div>

        <h2 className="mt-2 text-lg font-semibold leading-snug text-fg [text-wrap:balance]">{def.title}</h2>
        <p className="mt-1 max-w-[65ch] text-sm text-fg-muted [text-wrap:pretty]">{def.description}</p>
        {def.conditions && <p className="mt-2 max-w-[65ch] text-sm text-fg">{def.conditions}</p>}

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-3 @lg:grid-cols-4">
          <Fact label="Priorité" className={cn("font-medium", PRIORITY_TONE[def.priority])}>
            {PRIORITY_LABELS[def.priority]}
          </Fact>
          <Fact label="Statut" className={STATUS_TONE[occ.status]}>
            {STATUS_LABELS[occ.status]}
          </Fact>
          <Fact label="Fréquence">{FREQUENCY_LABELS[def.frequency]}</Fact>
          <Fact label="Durée estimée" className="tabular-nums">
            {def.estimatedDuration} min
          </Fact>
          <Fact label="Cycle" className="tabular-nums">
            {occ.dateKey} (J{occ.simulationDay})
          </Fact>
          {occ.startedAt && (
            <Fact label="Début" className="tabular-nums">
              {formatTime(new Date(occ.startedAt), timeFormat)}
            </Fact>
          )}
          {occ.completedAt && (
            <Fact label="Validée" className="tabular-nums">
              {formatTime(new Date(occ.completedAt), timeFormat)}
            </Fact>
          )}
        </dl>
      </header>

      <section aria-labelledby="procedure-title" className="border-t border-line px-5 pt-4 pb-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="procedure-title" className="text-sm font-semibold text-fg">
            Procédure de contrôle
          </h3>
          <span className="text-xs text-fg-muted tabular-nums">
            {occ.checkedSteps.length}/{stepCount} étapes
          </span>
        </div>

        <ol className="mt-2 divide-y divide-line">
          {def.instructions.map((step, index) => {
            const checked = occ.checkedSteps.includes(index);
            return (
              <li key={`${def.id}-step-${index}`}>
                <button
                  type="button"
                  onClick={() => toggleStep(index)}
                  aria-pressed={checked}
                  className={cn(
                    FOCUS,
                    "group -mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-control px-2 py-2.5 text-left transition-colors hover:bg-hover active:bg-active",
                  )}
                >
                  <span className="w-5 shrink-0 pt-px text-right text-xs text-fg-subtle tabular-nums">{index + 1}</span>
                  <span
                    className={cn(
                      "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-chip border transition-colors",
                      checked ? "border-success bg-success text-white" : "border-line-strong group-hover:border-fg-muted",
                    )}
                  >
                    {checked && <Check size={11} strokeWidth={3} aria-hidden />}
                  </span>
                  <span className={cn("min-w-0 flex-1 text-sm", checked ? "text-fg-muted line-through" : "text-fg")}>{step}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {occ.anomalies.length > 0 && (
        <section aria-labelledby="anomalies-title" className="border-t border-line px-5 pt-4 pb-5">
          <h3 id="anomalies-title" className="text-sm font-semibold text-fg">
            Anomalies enregistrées <span className="font-normal text-fg-muted tabular-nums">({occ.anomalies.length})</span>
          </h3>
          <ul className="mt-2 divide-y divide-line">
            {occ.anomalies.map((anomaly) => (
              <li key={anomaly.id} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className={cn("text-sm font-medium", anomaly.resolved ? "text-fg-muted" : "text-danger")}>{anomaly.title}</p>
                  {anomaly.description && <p className="mt-0.5 text-xs text-fg-muted">{anomaly.description}</p>}
                </div>
                {anomaly.resolved ? (
                  <span className="shrink-0 text-xs text-success">Résolue</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onResolveAnomaly(occ.occurrenceId, anomaly.id, "Anomalie traitée et vérifiée")}
                    className={cn(
                      FOCUS,
                      "h-7 shrink-0 rounded-control border border-line px-2.5 text-xs font-medium transition-colors hover:bg-hover active:bg-active",
                    )}
                  >
                    Marquer résolue
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
