import { Eye, EyeOff, Layers, List, Search, X } from "lucide-react";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  cn,
  type MissionCategoryId,
  type MissionCategoryStats,
  type MissionPriority,
  type MissionStatus,
} from "@/sdk";
import type { MissionWidgetViewMode } from "../types";

interface MissionFiltersBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedCategory: MissionCategoryId | "all";
  onCategoryChange: (cat: MissionCategoryId | "all") => void;
  selectedPriority: MissionPriority | "all";
  onPriorityChange: (priority: MissionPriority | "all") => void;
  selectedStatus: MissionStatus | "all";
  onStatusChange: (status: MissionStatus | "all") => void;
  showCompleted: boolean;
  onToggleShowCompleted: () => void;
  viewMode: MissionWidgetViewMode;
  onViewModeChange: (mode: MissionWidgetViewMode) => void;
  categoryStats: MissionCategoryStats[];
}

const PRIORITIES: MissionPriority[] = ["critical", "high", "normal", "low"];
const STATUSES: MissionStatus[] = ["todo", "in_progress", "anomaly", "waiting", "blocked", "completed"];

export function MissionFiltersBar({
  search,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedPriority,
  onPriorityChange,
  selectedStatus,
  onStatusChange,
  showCompleted,
  onToggleShowCompleted,
  viewMode,
  onViewModeChange,
  categoryStats,
}: MissionFiltersBarProps) {
  return (
    <div data-no-drag className="shrink-0 cursor-default border-b border-line bg-surface/60 px-3 py-2">
      {/* Ligne 1 : Recherche + Vue + Filtres */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="relative min-w-[140px] flex-1">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-subtle" />
          <input
            type="search"
            aria-label="Rechercher une mission"
            placeholder="Rechercher une mission…"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            className="h-7 w-full rounded-control border border-line bg-control pl-7 pr-7 text-xs text-fg focus:border-accent"
          />
          {search && (
            <button
              type="button"
              aria-label="Effacer la recherche"
              onClick={() => onSearchChange("")}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-chip p-0.5 text-fg-subtle hover:bg-hover hover:text-fg"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <select
          aria-label="Filtrer par priorité"
          value={selectedPriority}
          onChange={(event) => onPriorityChange(event.target.value as MissionPriority | "all")}
          className="h-7 rounded-control border border-line bg-control px-2 text-[11px] text-fg focus:border-accent"
        >
          <option value="all">Priorité : Toutes</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrer par statut"
          value={selectedStatus}
          onChange={(event) => onStatusChange(event.target.value as MissionStatus | "all")}
          className="h-7 rounded-control border border-line bg-control px-2 text-[11px] text-fg focus:border-accent"
        >
          <option value="all">Statut : Tous</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onToggleShowCompleted}
          title={showCompleted ? "Masquer les missions terminées" : "Afficher les missions terminées"}
          aria-label={showCompleted ? "Masquer les missions terminées" : "Afficher les missions terminées"}
          aria-pressed={showCompleted}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-control border border-line px-2 text-[11px] transition-colors",
            showCompleted ? "bg-control text-fg hover:bg-hover" : "bg-accent-soft text-accent",
          )}
        >
          {showCompleted ? <Eye size={12} /> : <EyeOff size={12} />}
        </button>

        <div className="inline-flex rounded-control border border-line bg-control p-0.5">
          <button
            type="button"
            title="Vue par catégorie"
            aria-label="Vue par catégorie"
            aria-pressed={viewMode === "grouped"}
            onClick={() => onViewModeChange("grouped")}
            className={cn(
              "flex size-6 items-center justify-center rounded-[calc(var(--os-radius-control)-2px)]",
              viewMode === "grouped" ? "bg-window text-fg shadow-sm" : "text-fg-muted hover:text-fg",
            )}
          >
            <Layers size={12} />
          </button>
          <button
            type="button"
            title="Vue liste globale"
            aria-label="Vue liste globale"
            aria-pressed={viewMode === "list"}
            onClick={() => onViewModeChange("list")}
            className={cn(
              "flex size-6 items-center justify-center rounded-[calc(var(--os-radius-control)-2px)]",
              viewMode === "list" ? "bg-window text-fg shadow-sm" : "text-fg-muted hover:text-fg",
            )}
          >
            <List size={12} />
          </button>
        </div>
      </div>

      {/* Ligne 2 : Puces de catégories générées dynamiquement */}
      <div className="vos-scroll mt-2 flex items-center gap-1 pb-0.5">
        <button
          type="button"
          onClick={() => onCategoryChange("all")}
          className={cn(
            "shrink-0 rounded-chip border px-2 py-0.5 text-[11px] font-medium transition-colors",
            selectedCategory === "all"
              ? "border-transparent bg-accent text-accent-fg"
              : "border-line bg-control text-fg-muted hover:bg-hover hover:text-fg",
          )}
        >
          Toutes
        </button>
        {categoryStats.map(({ category, total, completed, anomalies }) => {
          if (total === 0) return null;
          const Icon = category.icon;
          const active = selectedCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onCategoryChange(active ? "all" : category.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-chip border px-2 py-0.5 text-[11px] font-medium transition-colors",
                active
                  ? "border-transparent bg-accent text-accent-fg"
                  : "border-line bg-control text-fg-muted hover:bg-hover hover:text-fg",
              )}
            >
              <span className="inline-flex shrink-0" style={active ? undefined : { color: category.color }}>
                <Icon size={11} />
              </span>
              <span>{category.label}</span>
              <span className={cn("tabular-nums text-[10px]", active ? "opacity-85" : "text-fg-subtle")}>
                {completed}/{total}
              </span>
              {anomalies > 0 && (
                <span className="size-1.5 rounded-full bg-danger" title={`${anomalies} anomalie(s)`} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
