import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  PauseCircle,
  PlayCircle,
  ShieldAlert,
} from "lucide-react";
import {
  FREQUENCY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  cn,
  type MissionFrequency,
  type MissionPriority,
  type MissionStatus,
} from "@/sdk";

const STATUS_STYLES: Record<MissionStatus, { color: string; icon: typeof Circle }> = {
  todo: { color: "var(--os-fg-muted)", icon: Circle },
  in_progress: { color: "var(--os-info)", icon: PlayCircle },
  completed: { color: "var(--os-success)", icon: CheckCircle2 },
  waiting: { color: "var(--os-warning)", icon: PauseCircle },
  blocked: { color: "var(--os-fg-subtle)", icon: Ban },
  anomaly: { color: "var(--os-danger)", icon: AlertTriangle },
};

const PRIORITY_STYLES: Record<MissionPriority, { color: string; icon: typeof Flame }> = {
  critical: { color: "var(--os-danger)", icon: ShieldAlert },
  high: { color: "var(--os-warning)", icon: Flame },
  normal: { color: "var(--os-info)", icon: Clock },
  low: { color: "var(--os-fg-muted)", icon: Circle },
};

export function StatusBadge({ status, compact = false }: { status: MissionStatus; compact?: boolean }) {
  const { color, icon: Icon } = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-chip border px-1.5 py-0.5 text-[10px] font-medium leading-tight",
        compact && "px-1",
      )}
      style={{
        color,
        borderColor: `color-mix(in srgb, ${color} 35%, transparent)`,
        background: `color-mix(in srgb, ${color} 14%, transparent)`,
      }}
    >
      <Icon size={11} />
      {!compact && <span>{STATUS_LABELS[status]}</span>}
    </span>
  );
}

export function PriorityBadge({ priority, compact = false }: { priority: MissionPriority; compact?: boolean }) {
  const { color, icon: Icon } = PRIORITY_STYLES[priority];
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-chip px-1.5 py-0.5 text-[10px] font-semibold leading-tight"
      style={{
        color,
        background: `color-mix(in srgb, ${color} 15%, transparent)`,
      }}
      title={`Priorité ${PRIORITY_LABELS[priority]}`}
    >
      <Icon size={10} />
      {!compact && <span>{PRIORITY_LABELS[priority]}</span>}
    </span>
  );
}

export function FrequencyBadge({ frequency }: { frequency: MissionFrequency }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-chip border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium text-fg-muted">
      {FREQUENCY_LABELS[frequency]}
    </span>
  );
}
