import { BatteryMedium, Brain, Droplets, HeartPulse, Sparkles, Thermometer, Utensils, Wind } from "lucide-react";
import { statusOf, type VitalNeedConfig, type VitalNeedSnapshot } from "@/sdk";

const icons = { BatteryMedium, Brain, Droplets, HeartPulse, Sparkles, Thermometer, Utensils, Wind };
const colors = { satisfying: "#34d399", watch: "#facc15", concern: "#fb923c", critical: "#fb7185" };

export function VitalNeedBar({ config, snapshot, compact = false }: { config: VitalNeedConfig; snapshot: VitalNeedSnapshot; compact?: boolean }) {
  const Icon = icons[config.icon as keyof typeof icons] ?? HeartPulse;
  const status = statusOf(config.id, snapshot.value);
  return <div className={`group ${compact ? "space-y-1" : "space-y-2"}`}>
    <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-fg-muted"><Icon size={compact ? 13 : 15} style={{ color: colors[status] }} /><span className="min-w-0 flex-1 truncate">{compact ? config.shortName : config.name}</span><span className="font-mono text-fg tabular-nums">{Math.round(snapshot.value)}%</span><span className="size-1.5 rounded-full" style={{ backgroundColor: colors[status] }} aria-label={status} /></div>
    <div className="h-2 overflow-hidden rounded-full bg-control/80"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${snapshot.value}%`, background: `linear-gradient(90deg, ${colors[status]}99, ${colors[status]})` }} /></div>
  </div>;
}
