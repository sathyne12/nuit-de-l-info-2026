import { AlertTriangle, ChevronRight, Clock, Play } from "lucide-react";
import { cn, type MissionCategoryStats, type MissionViewItem } from "@/sdk";
import type { MissionWidgetViewMode } from "../types";
import { FrequencyBadge, PriorityBadge, StatusBadge } from "./MissionBadges";

interface MissionListProps {
  missions: MissionViewItem[];
  categoryStats: MissionCategoryStats[];
  viewMode: MissionWidgetViewMode;
  selectedOccurrenceId: string | null;
  onSelectMission: (occurrenceId: string) => void;
  onQuickStart: (occurrenceId: string) => void;
}

export function MissionList({
  missions,
  categoryStats,
  viewMode,
  selectedOccurrenceId,
  onSelectMission,
  onQuickStart,
}: MissionListProps) {
  if (missions.length === 0) {
    return (
      <div data-no-drag className="flex flex-1 cursor-default flex-col items-center justify-center gap-1 p-6 text-center">
        <p className="text-sm font-medium text-fg">Aucune mission correspondante</p>
        <p className="text-xs text-fg-muted">
          Ajustez les filtres ou la recherche pour afficher les missions du camp.
        </p>
      </div>
    );
  }

  if (viewMode === "list") {
    return (
      <div data-no-drag className="vos-scroll min-h-0 flex-1 cursor-default space-y-1.5 p-2.5">
        {missions.map((item) => (
          <MissionRow
            key={item.occurrence.occurrenceId}
            item={item}
            selected={item.occurrence.occurrenceId === selectedOccurrenceId}
            onSelect={() => onSelectMission(item.occurrence.occurrenceId)}
            onQuickStart={() => onQuickStart(item.occurrence.occurrenceId)}
          />
        ))}
      </div>
    );
  }

  // Groupement dynamique piloté par `missionCategories.ts`
  const grouped = new Map<string, MissionViewItem[]>();
  for (const item of missions) {
    const list = grouped.get(item.definition.category) ?? [];
    list.push(item);
    grouped.set(item.definition.category, list);
  }

  return (
    <div data-no-drag className="vos-scroll min-h-0 flex-1 cursor-default space-y-3 p-2.5">
      {categoryStats.map(({ category }) => {
        const groupItems = grouped.get(category.id);
        if (!groupItems || groupItems.length === 0) return null;
        const Icon = category.icon;
        const doneCount = groupItems.filter((i) => i.occurrence.status === "completed").length;

        return (
          <section key={category.id} aria-label={category.label} className="space-y-1.5">
            <header className="flex items-center justify-between gap-2 px-1">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="inline-flex shrink-0" style={{ color: category.color }}>
                  <Icon size={13} />
                </span>
                <h3 className="truncate text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                  {category.label}
                </h3>
              </div>
              <span className="shrink-0 text-[10.5px] font-medium tabular-nums text-fg-subtle">
                {doneCount}/{groupItems.length}
              </span>
            </header>
            <div className="space-y-1.5">
              {groupItems.map((item) => (
                <MissionRow
                  key={item.occurrence.occurrenceId}
                  item={item}
                  selected={item.occurrence.occurrenceId === selectedOccurrenceId}
                  onSelect={() => onSelectMission(item.occurrence.occurrenceId)}
                  onQuickStart={() => onQuickStart(item.occurrence.occurrenceId)}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function MissionRow({
  item,
  selected,
  onSelect,
  onQuickStart,
}: {
  item: MissionViewItem;
  selected: boolean;
  onSelect: () => void;
  onQuickStart: () => void;
}) {
  const { definition: def, occurrence: occ, isCarriedOver, unresolvedAnomaliesCount } = item;
  const totalSteps = def.instructions.length;
  const doneSteps = occ.checkedSteps.length;

  return (
    <article
      className={cn(
        "group relative flex items-start gap-2 rounded-control border p-2.5 transition-colors",
        selected
          ? "border-accent bg-accent-soft"
          : occ.status === "anomaly"
            ? "border-danger/40 bg-surface-2 hover:bg-hover"
            : "border-line bg-surface-2 hover:bg-hover",
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        className="min-w-0 flex-1 text-left"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <PriorityBadge priority={def.priority} />
          <StatusBadge status={occ.status} />
          {def.frequency !== "daily" && <FrequencyBadge frequency={def.frequency} />}
          {def.required && (
            <span className="rounded-chip border border-line px-1 py-px text-[9.5px] font-medium text-fg-subtle">
              Obligatoire
            </span>
          )}
          {isCarriedOver && (
            <span className="rounded-chip bg-warning/15 px-1.5 py-px text-[9.5px] font-medium text-warning">
              Reportée J{occ.simulationDay}
            </span>
          )}
        </div>

        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <h4 className={cn("text-xs font-semibold text-fg", occ.status === "completed" && "line-through opacity-75")}>
            {def.title}
          </h4>
        </div>

        <p className="mt-0.5 line-clamp-2 text-[11px] text-fg-muted">{def.description}</p>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-fg-subtle">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock size={10} /> {def.estimatedDuration} min
          </span>
          {totalSteps > 0 && (
            <span className="tabular-nums">
              Étapes : {doneSteps}/{totalSteps}
            </span>
          )}
          {unresolvedAnomaliesCount > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-danger">
              <AlertTriangle size={10} /> {unresolvedAnomaliesCount} anomalie
              {unresolvedAnomaliesCount > 1 ? "s" : ""}
            </span>
          )}
        </div>
      </button>

      <div className="flex shrink-0 flex-col items-end gap-1">
        {occ.status === "todo" && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onQuickStart();
            }}
            title="Démarrer la mission"
            aria-label={`Démarrer ${def.title}`}
            className="inline-flex h-6 items-center gap-1 rounded-chip bg-accent px-2 text-[10.5px] font-medium text-accent-fg hover:brightness-110"
          >
            <Play size={10} />
            <span>Démarrer</span>
          </button>
        )}
        <button
          type="button"
          onClick={onSelect}
          aria-label={`Ouvrir les détails de ${def.title}`}
          className="inline-flex size-6 items-center justify-center rounded-chip text-fg-muted hover:bg-active hover:text-fg"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </article>
  );
}
