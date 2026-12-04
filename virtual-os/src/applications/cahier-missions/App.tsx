import { Check, ChevronRight } from "lucide-react";
import { useState } from "react";
import { MissionDetailView } from "../../widgets/cahier-missions/components/MissionDetailView";
import { cn, useDailyChecklist, useMissionActions, useWindow } from "@/sdk";

/* Hallmark · waive 26b · no control on this screen has a disabled state in its logic · nothing to style until one exists */
const FOCUS = cn("outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent");

export default function CahierMissionsApp() {
  const { size } = useWindow();
  const { items, dateLabel, completed, total, completionRate } = useDailyChecklist();
  const actions = useMissionActions();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const splitPane = size.width >= 760;
  // En vue partagée, la première tâche est affichée par défaut ; en vue compacte,
  // aucune sélection = la liste (le bouton « Liste » remet la sélection à null).
  const selected =
    items.find((item) => item.occurrence.occurrenceId === selectedId) ?? (splitPane ? items[0] : undefined);
  const toggleChecklistItem = (occurrenceId: string, checked: boolean) => {
    if (checked) actions.reopenMission(occurrenceId);
    else actions.completeMission(occurrenceId, { doubleValidated: true });
  };

  return (
    <div className="flex size-full min-h-0 flex-col overflow-hidden text-fg">
      <header className="shrink-0 border-b border-line px-4 pt-3 pb-3">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-base font-semibold">Checklist quotidienne</h1>
            <p className="text-xs text-fg-muted">{dateLabel}</p>
          </div>
          <p className="shrink-0 text-right text-xs text-fg-muted">
            <span className="text-sm font-semibold text-fg tabular-nums">
              {completed}/{total}
            </span>{" "}
            contrôles terminés
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Progression de la journée"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(completionRate)}
          className="mt-2.5 h-1 overflow-hidden rounded-full bg-control"
        >
          <div
            className="h-full origin-left rounded-full bg-accent transition-transform duration-300 motion-reduce:transition-none"
            style={{ transform: `scaleX(${completionRate / 100})` }}
          />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {(!selected || splitPane) && (
          <section
            className={cn(
              "vos-scroll min-h-0 overflow-auto",
              splitPane ? "w-[40%] shrink-0 border-r border-line" : "flex-1",
            )}
            aria-label="Tâches de la checklist"
          >
            <ul className="divide-y divide-line">
              {items.map((item) => {
                const checked = item.occurrence.status === "completed";
                const active = splitPane && selected?.checklistId === item.checklistId;
                return (
                  <li key={item.checklistId} className={cn("flex items-start gap-3 px-4 py-3", active && "bg-active shadow-[inset_2px_0_0_var(--os-accent)]")}>
                    <button
                      type="button"
                      aria-label={`${checked ? "Décocher" : "Cocher"} ${item.checklistLabel}`}
                      onClick={() => toggleChecklistItem(item.occurrence.occurrenceId, checked)}
                      className={cn(
                        FOCUS,
                        "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-chip border transition-colors",
                        checked
                          ? "border-accent bg-accent text-accent-fg active:opacity-80"
                          : "border-line-strong hover:border-accent active:bg-active",
                      )}
                    >
                      {checked && <Check size={13} strokeWidth={3} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.occurrence.occurrenceId)}
                      aria-current={active ? "true" : undefined}
                      className={cn(FOCUS, "group flex min-w-0 flex-1 items-start gap-2 rounded-chip text-left")}
                    >
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "block text-sm font-medium group-hover:underline group-active:opacity-70",
                            checked ? "text-fg-muted line-through" : "text-fg",
                          )}
                        >
                          {item.checklistLabel}
                        </span>
                        <span className="mt-0.5 block line-clamp-2 text-xs text-fg-muted">{item.definition.description}</span>
                        <span className="mt-1 flex justify-between gap-3 text-xs text-fg-subtle tabular-nums">
                          <span>
                            {item.definition.estimatedDuration} min, {item.definition.instructions.length} étapes
                          </span>
                          <span className={checked ? "text-success" : undefined}>{checked ? "Terminée" : "À faire"}</span>
                        </span>
                      </span>
                      {!splitPane && <ChevronRight size={16} aria-hidden className="mt-0.5 shrink-0 text-fg-subtle" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {selected && (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <MissionDetailView
              item={selected}
              showBack={!splitPane}
              onBack={() => setSelectedId(null)}
              onComplete={actions.completeMission}
              onReopen={actions.reopenMission}
              onToggleStep={actions.toggleStep}
              onResolveAnomaly={actions.resolveAnomaly}
            />
          </div>
        )}
      </div>
    </div>
  );
}
