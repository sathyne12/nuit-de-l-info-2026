import { AlertTriangle, Calendar, ClipboardList, History, SlidersHorizontal } from "lucide-react";
import { cn, type MissionAnomaly, type MissionProgressStats } from "@/sdk";

export type ActiveTab = "missions" | "history" | "simulation";

interface MissionDashboardHeaderProps {
  dateLabel: string;
  timeSource: "simulation" | "game-bridge";
  progress: MissionProgressStats;
  activeAnomalies: MissionAnomaly[];
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onInspectAnomaly: (occurrenceId: string) => void;
  compact: boolean;
  showSimulationTab: boolean;
}

export function MissionDashboardHeader({
  dateLabel,
  timeSource,
  progress,
  activeAnomalies,
  activeTab,
  onTabChange,
  onInspectAnomaly,
  compact,
  showSimulationTab,
}: MissionDashboardHeaderProps) {
  return (
    <header className="shrink-0 border-b border-line bg-surface">
      {/* Barre supérieure : zone de déplacement du widget (laisser pr-8 pour le bouton d'options OS) */}
      <div className="flex items-center justify-between gap-2 px-3 pb-2 pt-2.5 pr-8">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent"
            aria-hidden="true"
          >
            <ClipboardList size={15} />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-xs font-bold uppercase tracking-wider text-fg">
              Cahier des missions
            </h2>
            <div className="flex items-center gap-1.5 text-[10.5px] text-fg-muted">
              <Calendar size={10} className="shrink-0" />
              <span className="truncate tabular-nums">{dateLabel}</span>
              <span className="rounded-chip bg-surface-2 px-1 py-px text-[9px] uppercase tracking-wide text-fg-subtle">
                {timeSource === "game-bridge" ? "Jeu" : "Sim"}
              </span>
            </div>
          </div>
        </div>

        {/* Onglets de navigation */}
        <nav data-no-drag aria-label="Navigation du cahier" className="flex shrink-0 items-center gap-1">
          <TabButton
            active={activeTab === "missions"}
            onClick={() => onTabChange("missions")}
            icon={ClipboardList}
            label="Missions"
            compact={compact}
          />
          <TabButton
            active={activeTab === "history"}
            onClick={() => onTabChange("history")}
            icon={History}
            label="Historique"
            badge={activeAnomalies.length > 0 ? activeAnomalies.length : undefined}
            compact={compact}
          />
          {showSimulationTab && (
            <TabButton
              active={activeTab === "simulation"}
              onClick={() => onTabChange("simulation")}
              icon={SlidersHorizontal}
              label="Sim"
              compact={compact}
            />
          )}
        </nav>
      </div>

      {/* Tableau de bord KPI + Barre de progression */}
      <div data-no-drag className="cursor-default px-3 pb-2.5">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-fg-muted">
            Progression quotidienne :{" "}
            <strong className="tabular-nums text-fg">{progress.completionRate} %</strong>
            <span className="ml-1.5 text-fg-subtle tabular-nums">
              ({progress.completed}/{progress.total})
            </span>
          </span>
          <span className="text-[10.5px] text-fg-subtle tabular-nums">
            ~{progress.estimatedMinutesRemaining} min restantes
          </span>
        </div>

        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-valuenow={progress.completionRate}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progression quotidienne des missions"
        >
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{
              width: `${progress.completionRate}%`,
              background: progress.unresolvedAnomaliesCount > 0 ? "var(--os-warning)" : "var(--os-accent)",
            }}
          />
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1.5 @[420px]:grid-cols-6">
          <KpiCell label="Total" value={progress.total} />
          <KpiCell label="Terminées" value={progress.completed} tone="success" />
          <KpiCell label="Restantes" value={progress.remaining} />
          <KpiCell label="En cours" value={progress.inProgress} tone="info" />
          <KpiCell label="Critiques" value={progress.criticalRemaining} sub={`/${progress.criticalTotal}`} tone={progress.criticalRemaining > 0 ? "danger" : "neutral"} />
          <KpiCell
            label="Anomalies"
            value={progress.unresolvedAnomaliesCount}
            tone={progress.unresolvedAnomaliesCount > 0 ? "danger" : "neutral"}
          />
        </div>
      </div>

      {/* Bandeau d'alerte en cas d'anomalie active */}
      {activeAnomalies.length > 0 && (
        <div
          data-no-drag
          role="alert"
          className="flex cursor-default items-center justify-between gap-2 border-t px-3 py-1.5 text-xs"
          style={{
            borderColor: "color-mix(in srgb, var(--os-danger) 35%, transparent)",
            background: "color-mix(in srgb, var(--os-danger) 14%, transparent)",
            color: "var(--os-fg)",
          }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <AlertTriangle size={14} className="shrink-0 text-danger" />
            <span className="truncate font-medium">
              {activeAnomalies.length} anomalie{activeAnomalies.length > 1 ? "s" : ""} active
              {activeAnomalies.length > 1 ? "s" : ""} : {activeAnomalies[0]!.title}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onInspectAnomaly(activeAnomalies[0]!.occurrenceId)}
            className="shrink-0 rounded-chip border border-line-strong bg-window px-2 py-0.5 text-[11px] font-medium hover:bg-hover"
          >
            Inspecter
          </button>
        </div>
      )}
    </header>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
  badge,
  compact,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof ClipboardList;
  label: string;
  badge?: number;
  compact: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "relative inline-flex h-7 items-center gap-1 rounded-control px-2 text-[11px] font-medium transition-colors",
        active ? "bg-accent text-accent-fg" : "bg-control text-fg-muted hover:bg-hover hover:text-fg",
      )}
    >
      <Icon size={13} />
      {!compact && <span>{label}</span>}
      {badge !== undefined && badge > 0 && (
        <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[9px] font-bold text-white">
          {badge}
        </span>
      )}
    </button>
  );
}

function KpiCell({
  label,
  value,
  sub,
  tone = "neutral",
}: {
  label: string;
  value: number;
  sub?: string;
  tone?: "neutral" | "success" | "info" | "danger";
}) {
  const toneClass =
    tone === "success"
      ? "text-success"
      : tone === "info"
        ? "text-info"
        : tone === "danger"
          ? "text-danger"
          : "text-fg";

  return (
    <div className="rounded-control border border-line bg-surface-2 px-2 py-1">
      <div className="truncate text-[9.5px] uppercase tracking-wide text-fg-subtle">{label}</div>
      <div className={cn("text-xs font-semibold tabular-nums leading-tight", toneClass)}>
        {value}
        {sub && <span className="text-[10px] font-normal text-fg-subtle">{sub}</span>}
      </div>
    </div>
  );
}
