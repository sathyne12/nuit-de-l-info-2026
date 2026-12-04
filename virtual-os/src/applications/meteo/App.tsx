import { useEffect, useState } from "react";
import { CloudSun, Moon, Sun, Wind, Zap, type LucideIcon } from "lucide-react";
import { Card, cn, useOS } from "@/sdk";
import { formatGameDuration, formatHour, outsideTemperature } from "../environmental-data/data";
import type { WeatherForecastSlot, WeatherMode, WeatherSnapshot } from "./types";

const STORMY = 0.15;
const isNight = (hour: number) => hour < 5 || hour >= 20;

function slotIcon(slot: WeatherForecastSlot): LucideIcon {
  if (slot.storm > 0) return Wind;
  return isNight(slot.hour) ? Moon : Sun;
}

/** Résumé de la prochaine tempête, d'après le cycle du jeu (1 h de jeu = 30 s réelles). */
function stormOutlook(w: WeatherSnapshot) {
  if (w.mode === "storm") return "Tempête maintenue par le menu triche.";
  if (w.mode === "clear") return "Ciel dégagé maintenu par le menu triche.";
  if (w.stormEndsIn != null)
    return `Tempête en cours, fin vers ${formatHour(w.hour + w.stormEndsIn / 30)} (dans ${formatGameDuration(w.stormEndsIn)}).`;
  if (w.stormIn != null) {
    const start = w.hour + w.stormIn / 30;
    return `Prochaine tempête de sable vers ${formatHour(start)} (dans ${formatGameDuration(w.stormIn)}), jusqu'à ${formatHour(start + 43 / 30)} environ.`;
  }
  return "Aucune tempête prévue.";
}

const MODES: { value: WeatherMode; label: string; hint: string; icon: LucideIcon }[] = [
  { value: "auto", label: "Automatique", hint: "Suit les prévisions", icon: CloudSun },
  { value: "clear", label: "Ciel clair", hint: "Plus aucune tempête", icon: Sun },
  { value: "storm", label: "Tempête de sable", hint: "Tout de suite et en continu", icon: Wind },
];

const HOURS: [string, number][] = [
  ["Aube", 6],
  ["Midi", 12],
  ["Crépuscule", 18],
  ["Nuit", 0],
];

export default function WeatherApp() {
  const { game } = useOS();
  const [weather, setWeather] = useState<WeatherSnapshot>();
  useEffect(() => {
    const unsubscribe = game.on("weather:updated", setWeather);
    game.send("weather:request", {});
    return unsubscribe;
  }, [game]);

  if (!weather)
    return (
      <p className="p-5" role="status">
        En attente de la météo du jeu…
      </p>
    );

  const storming = weather.storm > STORMY;
  const Icon = storming ? Wind : isNight(weather.hour) ? Moon : CloudSun;
  const forecast = weather.forecast ?? [];
  const set = (settings: { mode?: WeatherMode; hour?: number; nextStorm?: boolean }) => game.send("weather:set", settings);

  return (
    <section className="vos-scroll h-full p-4" aria-label="Météo de l’oasis">
      <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-4 rounded-panel border border-line bg-surface p-4">
            <Icon size={36} aria-hidden="true" />
            <div>
              <p className="text-xs text-fg-muted">{weather.phase} à l’oasis</p>
              <p className="text-2xl font-semibold tabular-nums">{formatHour(weather.hour)}</p>
            </div>
            <div className="ml-auto text-right text-sm">
              <p className="font-medium">{storming ? `Tempête de sable · ${Math.round(weather.storm * 100)} %` : "Temps clair"}</p>
              <p className="text-fg-muted tabular-nums">
                {outsideTemperature(weather.hour, weather.storm).toFixed(0)} °C
                {weather.visibility != null && ` · visibilité ${Math.round(weather.visibility)} m`}
              </p>
            </div>
          </div>

          <Card title="Prévisions · 12 prochaines heures">
            <p className="mb-3 text-sm text-fg">{stormOutlook(weather)}</p>
            <ol className="grid grid-cols-6 gap-1.5 @3xl:grid-cols-12" aria-label="Prévisions heure par heure">
              {forecast.map((slot) => {
                const SlotIcon = slotIcon(slot);
                const temp = outsideTemperature(slot.hour, slot.storm);
                return (
                  <li
                    key={slot.hour}
                    className={cn(
                      "flex min-w-0 flex-col items-center gap-1 rounded-control border px-1 py-2 text-xs",
                      slot.storm > 0 ? "border-warning/40 bg-warning/10" : "border-line bg-control",
                    )}
                    aria-label={`${formatHour(slot.hour)} : ${temp.toFixed(0)} °C, ${slot.storm > 0 ? `tempête ${Math.round(slot.storm * 100)} % de l'heure` : "temps clair"}`}
                  >
                    <span className="tabular-nums text-fg-muted">{String(slot.hour).padStart(2, "0")} h</span>
                    <SlotIcon size={18} aria-hidden="true" />
                    <span className="font-medium tabular-nums">{temp.toFixed(0)}°</span>
                    <span className="h-1 w-full overflow-hidden rounded-full bg-line" aria-hidden="true">
                      <span className="block h-full bg-warning" style={{ width: `${slot.storm * 100}%` }} />
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-2 text-xs text-fg-muted">
              Barre orange : part de l’heure passée sous la tempête. Calculé à partir du cycle météo du jeu.
            </p>
          </Card>
        </div>

        <aside className="space-y-4 rounded-panel border border-dashed border-line-strong bg-surface p-4" aria-label="Menu triche météo">
          <div className="flex items-center gap-2">
            <Zap size={16} aria-hidden="true" />
            <h3 className="text-sm font-semibold">Menu triche</h3>
          </div>

          <div role="radiogroup" aria-label="Forcer la météo" className="flex flex-col gap-1.5">
            {MODES.map(({ value, label, hint, icon: ModeIcon }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={weather.mode === value}
                onClick={() => set({ mode: value })}
                className={cn(
                  "flex items-center gap-3 rounded-control border px-3 py-2 text-left text-sm transition-colors",
                  weather.mode === value
                    ? "border-accent bg-accent/10 text-fg"
                    : "border-line bg-control text-fg-muted hover:bg-hover hover:text-fg",
                )}
              >
                <ModeIcon size={18} aria-hidden="true" />
                <span>
                  <span className="block font-medium text-fg">{label}</span>
                  <span className="block text-xs">{hint}</span>
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={weather.mode !== "auto" || weather.stormEndsIn != null}
            onClick={() => set({ nextStorm: true })}
            className="w-full rounded-control border border-line bg-control px-3 py-2 text-sm hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            Déclencher la prochaine tempête
          </button>

          <div>
            <p className="mb-1.5 text-xs text-fg-muted">Changer l’heure</p>
            <div className="grid grid-cols-2 gap-1.5" aria-label="Heure du monde">
              {HOURS.map(([label, hour]) => (
                <button
                  key={hour}
                  type="button"
                  className="rounded-control border border-line bg-control px-3 py-2 text-sm hover:bg-hover"
                  onClick={() => set({ hour })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
