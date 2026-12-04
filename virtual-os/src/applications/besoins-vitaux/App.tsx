import { ArrowLeft, BatteryMedium, Brain, ChevronRight, Droplets, HeartPulse, Sparkles, Thermometer, Utensils, Wind } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  VITAL_NEEDS_CONFIG,
  cn,
  statusOf,
  useVitalNeeds,
  useWindow,
  type VitalNeedConfig,
  type VitalNeedId,
  type VitalNeedSnapshot,
} from "@/sdk";

/* Hallmark · waive 26b · no control on this screen has a disabled state in its logic · nothing to style until one exists */
const FOCUS = cn("outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent");

const ICONS = { BatteryMedium, Brain, Droplets, HeartPulse, Sparkles, Thermometer, Utensils, Wind };

type Status = ReturnType<typeof statusOf>;

const STATUS_LABEL: Record<Status, string> = {
  satisfying: "Satisfaisant",
  watch: "Vigilance",
  concern: "Préoccupant",
  critical: "Critique",
};
/** Chaque état a sa couleur : vert satisfaisant, orange vigilance, rouge préoccupant ou critique. */
const STATUS_TEXT: Record<Status, string> = {
  satisfying: "text-success",
  watch: "text-warning",
  concern: "text-danger",
  critical: "text-danger",
};
const STATUS_BAR: Record<Status, string> = {
  satisfying: "bg-success",
  watch: "bg-warning",
  concern: "bg-danger",
  critical: "bg-danger",
};
const TREND_LABEL: Record<VitalNeedSnapshot["trend"], string> = {
  up: "En hausse",
  down: "En baisse",
  steady: "Stable",
};

function Meter({ value, status, className }: { value: number; status: Status; className?: string }) {
  return (
    <div className={cn("h-1 overflow-hidden rounded-full bg-control", className)}>
      <div
        className={cn("h-full origin-left rounded-full transition-transform duration-500 motion-reduce:transition-none", STATUS_BAR[status])}
        style={{ transform: `scaleX(${Math.max(0, Math.min(100, value)) / 100})` }}
      />
    </div>
  );
}

function Fact({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-fg-subtle">{label}</dt>
      <dd className={cn("mt-0.5 text-sm text-fg [overflow-wrap:anywhere]", className)}>{children}</dd>
    </div>
  );
}

/** Courbe des dernières mesures, avec le seuil de vigilance en pointillés. */
function HistoryChart({ history, threshold, status }: { history: number[]; threshold: number; status: Status }) {
  const points = history.length > 1 ? history : [history[0] ?? 0, history[0] ?? 0];
  const last = points.length - 1;
  // Échelle resserrée autour des mesures et du seuil : sur 0–100 %, une variation
  // de quelques points serait invisible.
  const low = Math.max(0, Math.floor((Math.min(...points, threshold) - 8) / 10) * 10);
  const high = Math.min(100, Math.ceil((Math.max(...points, threshold) + 4) / 10) * 10);
  const y = (value: number) => 100 - ((value - low) / (high - low || 1)) * 100;
  const line = points.map((value, index) => `${(index / last) * 100},${y(value)}`).join(" ");
  return (
    <div className="flex gap-2">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Évolution sur ${history.length} mesures, de ${Math.round(points[0]!)} % à ${Math.round(points[last]!)} %`}
        className={cn("h-28 min-w-0 flex-1 overflow-visible", STATUS_TEXT[status])}
      >
        <line x1="0" x2="100" y1="0" y2="0" className="stroke-line" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <line x1="0" x2="100" y1="100" y2="100" className="stroke-line" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <polygon points={`0,100 ${line} 100,100`} fill="currentColor" opacity="0.08" />
        <line
          x1="0"
          x2="100"
          y1={y(threshold)}
          y2={y(threshold)}
          className="stroke-fg-subtle"
          strokeWidth="1"
          strokeDasharray="4 4"
          vectorEffect="non-scaling-stroke"
        />
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div aria-hidden className="relative h-28 w-8 shrink-0 text-[11px] text-fg-subtle tabular-nums">
        <span className="absolute top-0 -translate-y-1/2">{high} %</span>
        <span className="absolute -translate-y-1/2" style={{ top: `${y(threshold)}%` }}>
          {threshold} %
        </span>
        <span className="absolute bottom-0 translate-y-1/2">{low} %</span>
      </div>
    </div>
  );
}

function NeedDetail({
  config,
  snapshot,
  showBack,
  onBack,
}: {
  config: VitalNeedConfig;
  snapshot: VitalNeedSnapshot;
  showBack: boolean;
  onBack: () => void;
}) {
  const status = statusOf(config.id, snapshot.value);
  const Icon = ICONS[config.icon as keyof typeof ICONS] ?? HeartPulse;
  return (
    <div data-no-drag className="vos-scroll @container flex min-h-0 flex-1 cursor-default flex-col overflow-auto">
      <header className="px-5 pt-4 pb-4">
        {showBack && (
          <button
            type="button"
            onClick={onBack}
            className={cn(
              FOCUS,
              "-ml-2 mb-2 inline-flex h-7 items-center gap-1 rounded-control px-2 text-xs font-medium text-fg-muted transition-colors hover:bg-hover hover:text-fg active:bg-active",
            )}
          >
            <ArrowLeft size={14} aria-hidden />
            Liste
          </button>
        )}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-lg font-semibold leading-snug text-fg">
              <Icon size={18} aria-hidden className={cn("shrink-0", STATUS_TEXT[status])} />
              {config.name}
            </h2>
            <p className="mt-1 max-w-[60ch] text-sm text-fg-muted [text-wrap:pretty]">{config.description}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className={cn("text-3xl font-semibold leading-none tabular-nums", STATUS_TEXT[status])}>
              {Math.round(snapshot.value)}
              <span className="ml-0.5 text-base font-medium text-fg-muted">%</span>
            </p>
            <p className={cn("mt-1.5 text-xs font-medium", STATUS_TEXT[status])}>{STATUS_LABEL[status]}</p>
          </div>
        </div>
        <Meter value={snapshot.value} status={status} className="mt-4" />
      </header>

      <section aria-labelledby="history-title" className="border-t border-line px-5 pt-4 pb-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="history-title" className="text-sm font-semibold text-fg">
            Évolution récente
          </h3>
          <span className="text-xs text-fg-muted tabular-nums">{snapshot.history.length} mesures</span>
        </div>
        <div className="mt-3">
          <HistoryChart history={snapshot.history} threshold={config.thresholds.watch} status={status} />
        </div>
        <p className="mt-1.5 text-xs text-fg-subtle">Pointillés : seuil de vigilance ({config.thresholds.watch} %)</p>

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 @lg:grid-cols-4">
          <Fact label="Tendance" className={snapshot.trend === "down" ? "text-warning" : undefined}>
            {TREND_LABEL[snapshot.trend]}
          </Fact>
          {snapshot.temperatureC !== undefined && (
            <Fact label="Température" className="tabular-nums">
              {snapshot.temperatureC.toFixed(1)} °C
            </Fact>
          )}
          <Fact label="Dernier événement" className="col-span-2">
            {snapshot.lastAction}
          </Fact>
        </dl>
      </section>

      <div className="grid border-t border-line @lg:grid-cols-2">
        <section aria-labelledby="factors-title" className="px-5 pt-4 pb-5">
          <h3 id="factors-title" className="text-sm font-semibold text-fg">
            Ce qui le fait baisser
          </h3>
          <ul className="mt-2 divide-y divide-line">
            {config.factors.map((item) => (
              <li key={item} className="py-2 text-sm text-fg-muted">
                {item}
              </li>
            ))}
          </ul>
        </section>
        <section
          aria-labelledby="consequences-title"
          className="border-t border-line px-5 pt-4 pb-5 @lg:border-t-0 @lg:border-l"
        >
          <h3 id="consequences-title" className="text-sm font-semibold text-fg">
            Conséquences s’il chute
          </h3>
          <ul className="mt-2 divide-y divide-line">
            {config.consequences.map((item) => (
              <li key={item} className="py-2 text-sm text-fg-muted">
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export default function VitalNeedsApp() {
  const { size } = useWindow();
  const state = useVitalNeeds();
  const [selectedId, setSelectedId] = useState<VitalNeedId | null>(null);
  const splitPane = size.width >= 640;
  // En vue partagée, le premier besoin est affiché par défaut ; en vue compacte,
  // aucune sélection = la liste (le bouton « Liste » remet la sélection à null).
  const selected = VITAL_NEEDS_CONFIG.find((item) => item.id === selectedId) ?? (splitPane ? VITAL_NEEDS_CONFIG[0] : undefined);

  const average = Math.round(
    VITAL_NEEDS_CONFIG.reduce((sum, item) => sum + state.needs[item.id].value, 0) / VITAL_NEEDS_CONFIG.length,
  );
  const needingAttention = VITAL_NEEDS_CONFIG.filter((item) => statusOf(item.id, state.needs[item.id].value) !== "satisfying").length;

  return (
    <div className="flex size-full min-h-0 flex-col overflow-hidden text-fg">
      <header className="shrink-0 border-b border-line px-4 pt-3 pb-3">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-base font-semibold">Besoins vitaux</h1>
            <p className="text-xs text-fg-muted">
              {state.paused ? "Simulation en pause" : "Surveillance continue"}
              {needingAttention > 0 && (
                <>
                  , <span className="text-warning">{needingAttention} à surveiller</span>
                </>
              )}
            </p>
          </div>
          <p className="shrink-0 text-right text-xs text-fg-muted">
            <span className={cn("text-sm font-semibold tabular-nums", average >= 80 ? "text-success" : average >= 60 ? "text-warning" : "text-danger")}>{average} %</span> état général
          </p>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {(!selected || splitPane) && (
          <section
            className={cn(
              "vos-scroll min-h-0 overflow-auto",
              splitPane ? "w-[clamp(220px,38%,320px)] shrink-0 border-r border-line" : "flex-1",
            )}
            aria-label="Besoins surveillés"
          >
            <ul className="divide-y divide-line">
              {VITAL_NEEDS_CONFIG.map((item) => {
                const snapshot = state.needs[item.id];
                const status = statusOf(item.id, snapshot.value);
                const active = splitPane && selected?.id === item.id;
                const Icon = ICONS[item.icon as keyof typeof ICONS] ?? HeartPulse;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        FOCUS,
                        "-outline-offset-2 flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-hover active:bg-active",
                        active && "bg-active shadow-[inset_2px_0_0_var(--os-accent)]",
                      )}
                    >
                      <Icon size={16} aria-hidden className={cn("shrink-0", STATUS_TEXT[status])} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="truncate text-sm font-medium text-fg">{item.name}</span>
                          <span className={cn("shrink-0 text-sm font-medium tabular-nums", STATUS_TEXT[status])}>{Math.round(snapshot.value)} %</span>
                        </span>
                        <Meter value={snapshot.value} status={status} className="mt-1.5" />
                        <span className={cn("mt-1 block text-xs", STATUS_TEXT[status])}>{STATUS_LABEL[status]}</span>
                      </span>
                      {!splitPane && <ChevronRight size={16} aria-hidden className="shrink-0 text-fg-subtle" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {selected && (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <NeedDetail
              config={selected}
              snapshot={state.needs[selected.id]}
              showBack={!splitPane}
              onBack={() => setSelectedId(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
