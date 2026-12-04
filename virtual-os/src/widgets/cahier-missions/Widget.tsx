import { Check, ClipboardList } from "lucide-react";
import type { MouseEvent } from "react";
import { useDailyChecklist, useMissionActions, useOS } from "@/sdk";

export default function CahierMissionsWidget() {
  const os = useOS();
  const { items, completed, total, completionRate } = useDailyChecklist();
  const actions = useMissionActions({ notifyOnAnomaly: false });

  const toggle = (event: MouseEvent, occurrenceId: string, checked: boolean) => {
    event.stopPropagation();
    if (checked) actions.reopenMission(occurrenceId);
    else actions.completeMission(occurrenceId, { doubleValidated: true });
  };

  return (
    <div role="button" tabIndex={0} aria-label="Ouvrir la checklist quotidienne" onClick={() => os.apps.open("cahier-missions")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") os.apps.open("cahier-missions"); }} className="flex size-full min-h-0 cursor-pointer flex-col p-3 text-left text-fg transition-colors hover:bg-hover/40">
      <div className="flex items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2"><ClipboardList size={17} className="shrink-0 text-accent" /><span className="truncate text-sm font-semibold">Tâches du jour</span></div><span className="text-xs text-fg-muted">{completed}/{total}</span></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-control"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${completionRate}%` }} /></div>
      <div className="mt-3 min-h-0 flex-1 space-y-1 overflow-auto pr-1">{items.map((item) => { const checked = item.occurrence.status === "completed"; return <div key={item.checklistId} className="flex min-w-0 items-center gap-2 text-xs"><button type="button" aria-label={`${checked ? "Décocher" : "Cocher"} ${item.checklistLabel}`} onClick={(event) => toggle(event, item.occurrence.occurrenceId, checked)} className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${checked ? "border-accent bg-accent text-accent-fg" : "border-line-strong hover:border-accent"}`}>{checked && <Check size={11} />}</button><span className={`truncate ${checked ? "text-fg-muted line-through" : "text-fg"}`}>{item.checklistLabel}</span></div>; })}</div>
    </div>
  );
}
