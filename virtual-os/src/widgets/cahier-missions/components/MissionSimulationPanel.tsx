import { CalendarPlus, CloudLightning, FlaskConical, RotateCcw } from "lucide-react";
import { Button, Switch, useDailyMissions } from "@/sdk";

export function MissionSimulationPanel() {
  const {
    simulationDay,
    dateLabel,
    timeSource,
    activeConditions,
    advanceDay,
    toggleCondition,
    resetSimulation,
  } = useDailyMissions();

  const stormActive = activeConditions.includes("storm_alert");

  return (
    <div data-no-drag className="vos-scroll min-h-0 flex-1 cursor-default space-y-3 p-3">
      <div className="rounded-panel border border-line bg-surface-2 p-3 text-xs">
        <div className="flex items-center gap-2 font-semibold text-fg">
          <FlaskConical size={14} className="text-accent" />
          <span>Calendrier interne & simulation (données de démonstration)</span>
        </div>
        <p className="mt-1 text-[11px] text-fg-muted">
          Le renouvellement quotidien utilise l'horloge interne de la simulation (ou l'événement{" "}
          <code className="font-mono-os">world:changed</code> du GameBridge s'il est émis par le jeu).
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-surface p-2.5">
          <div>
            <div className="text-[10.5px] uppercase tracking-wide text-fg-subtle">Journée active</div>
            <div className="text-sm font-semibold tabular-nums text-fg">{dateLabel}</div>
            <div className="text-[10.5px] text-fg-muted">
              Cycle J{simulationDay} · Source : {timeSource === "game-bridge" ? "Horloge du jeu" : "Simulation locale"}
            </div>
          </div>
          <Button size="sm" variant="primary" icon={CalendarPlus} onClick={() => advanceDay(1)}>
            Jour suivant (+1)
          </Button>
        </div>
      </div>

      <div className="rounded-panel border border-line bg-surface-2 p-3 text-xs">
        <div className="mb-2 flex items-center gap-2 font-semibold text-fg">
          <CloudLightning size={14} className="text-warning" />
          <span>Conditions opérationnelles du camp</span>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-control border border-line bg-surface p-2.5">
          <div>
            <div className="font-medium text-fg">Alerte extérieure / Tempête (storm_alert)</div>
            <div className="text-[11px] text-fg-muted">
              Active automatiquement la mission conditionnelle de confinement et de mise en sécurité.
            </div>
          </div>
          <Switch
            label="Alerte tempête"
            checked={stormActive}
            onChange={() => toggleCondition("storm_alert")}
          />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-panel border border-line bg-surface p-3 text-xs">
        <span className="text-fg-muted">Réinitialiser l'ensemble des occurrences et de l'historique :</span>
        <Button size="sm" variant="danger" icon={RotateCcw} onClick={resetSimulation}>
          Réinitialiser
        </Button>
      </div>
    </div>
  );
}
