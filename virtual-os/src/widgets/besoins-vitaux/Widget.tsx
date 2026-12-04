import { Activity, ExternalLink, ShieldAlert } from "lucide-react";
import { useOS } from "@/sdk";
import { VITAL_NEEDS_CONFIG, useVitalNeeds } from "@/sdk";
import { VitalNeedBar } from "./VitalNeedBar";

export default function VitalNeedsWidget() {
  const os = useOS();
  const state = useVitalNeeds();
  const average = Math.round(VITAL_NEEDS_CONFIG.reduce((sum, item) => sum + state.needs[item.id].value, 0) / VITAL_NEEDS_CONFIG.length);
  const activeAlerts = state.alerts.filter((alert) => alert.active);
  return <button type="button" className="flex size-full min-h-0 cursor-pointer flex-col overflow-hidden p-3 text-left text-fg transition-colors hover:bg-hover/40" onClick={() => os.apps.open("besoins-vitaux")}>
    <div className="flex items-center gap-2"><Activity size={18} className="text-accent" /><span className="text-sm font-semibold tracking-wide">BESOINS VITAUX</span><span className="ml-auto flex items-center gap-1 text-[10px] font-mono text-fg-muted"><span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />LIVE</span></div>
    <div className="mt-1 flex items-center justify-between text-[11px] text-fg-muted"><span>État scientifique</span><span className={average < 40 ? "text-rose-400" : average < 65 ? "text-amber-300" : "text-emerald-300"}>{average}% · {activeAlerts.length ? `${activeAlerts.length} alerte${activeAlerts.length > 1 ? "s" : ""}` : "stable"}</span></div>
    <div className="mt-3 min-h-0 flex-1 space-y-3 overflow-auto pr-1">{VITAL_NEEDS_CONFIG.map((config) => <VitalNeedBar key={config.id} config={config} snapshot={state.needs[config.id]} compact />)}</div>
    <div className="mt-3 flex items-center justify-between border-t border-line pt-2 text-[10px] uppercase tracking-wider text-fg-subtle"><span>{state.paused ? "Simulation en pause" : "Surveillance active"}</span>{activeAlerts.length ? <ShieldAlert size={14} className="text-amber-300" /> : <ExternalLink size={13} />}</div>
  </button>;
}
