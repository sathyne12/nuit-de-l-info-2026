import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Droplets,
  Gauge,
  Globe2,
  History,
  LocateFixed,
  Map as MapIcon,
  Moon,
  Navigation,
  Radio,
  ShieldAlert,
  Sun,
  Thermometer,
  Wind,
  X,
} from "lucide-react";
import { cn, useWindow } from "@/sdk";
import { SEVERITY_BG, SEVERITY_CLASS, SEVERITY_LABEL, WATER_CLASS, WATER_LABEL } from "./config";
import { formatHour, statusLabel } from "./engine";
import { useEnvironmentalData, type EnvironmentalData } from "./hooks/useEnvironmentalData";
import type { EnvironmentalSection, EnvironmentalSeverity, WaterPoint } from "./types";

const TABS: Array<{ id: EnvironmentalSection; label: string; icon: typeof Globe2 }> = [
  { id: "overview", label: "Vue générale", icon: Gauge },
  { id: "thermal", label: "Températures & sol", icon: Thermometer },
  { id: "water", label: "Points d'eau", icon: Droplets },
  { id: "hazards", label: "Dangers", icon: ShieldAlert },
  { id: "history", label: "Historique", icon: History },
];
const FOCUS = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const distance = (m: number | null) => (m === null ? "Position inconnue" : m < 1 ? "Sur place" : m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);
const visibility = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);

function Metric({ label, value, detail, icon: Icon, tone = "text-fg" }: { label: string; value: string; detail?: string; icon: typeof Gauge; tone?: string }) {
  return (
    <div className="rounded-control border border-line bg-surface-2 p-3">
      <div className="flex items-center gap-2 text-xs text-fg-muted">
        <Icon size={14} className={tone} />
        {label}
      </div>
      <div className={cn("mt-2 text-xl font-semibold tabular-nums", tone)}>{value}</div>
      {detail && <div className="mt-1 text-[11px] text-fg-subtle">{detail}</div>}
    </div>
  );
}
function SectionTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-fg">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-fg-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
function SeverityPill({ severity }: { severity: EnvironmentalSeverity }) {
  return <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-medium", SEVERITY_BG[severity], SEVERITY_CLASS[severity])}>{SEVERITY_LABEL[severity]}</span>;
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-fg-subtle">{label}</div>
      <div className="mt-1 text-fg">{value}</div>
    </div>
  );
}
function Sparkline({ values, label }: { values: number[]; label: string }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const points = values.map((value, i) => `${(i / Math.max(1, values.length - 1)) * 100},${100 - 9 - ((value - min) / Math.max(1, max - min)) * 82}`).join(" ");
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-28 w-full" role="img" aria-label={label}>
      <line x1="0" x2="100" y1="9" y2="9" className="stroke-line" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <line x1="0" x2="100" y1="91" y2="91" className="stroke-line" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <polyline points={points} fill="none" stroke="var(--os-accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Overview({ data, onNavigate }: { data: EnvironmentalData; onNavigate: (section: EnvironmentalSection) => void }) {
  const activeAlerts = data.alerts.filter((a) => a.active);
  const activeHazards = data.hazards.filter((h) => h.active);
  const nearest = [...data.waterPoints].sort((a, b) => (a.distanceM ?? Infinity) - (b.distanceM ?? Infinity))[0];
  const w = data.weather;
  return (
    <div className="space-y-4">
      <div className={cn("rounded-control border p-4", SEVERITY_BG[data.severity])}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={cn("rounded-full border p-2", SEVERITY_CLASS[data.severity])}>
              <Radio size={19} />
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-fg-muted">Situation environnementale</div>
              <div className={cn("mt-1 text-lg font-semibold", SEVERITY_CLASS[data.severity])}>{statusLabel(data.severity)}</div>
            </div>
          </div>
          <div className="text-right text-xs text-fg-muted">
            <div>
              Carte : <span className="font-medium text-fg">{data.map.name}</span>
            </div>
            <div className="mt-1">
              Heure du jeu <span className="font-mono text-accent">{formatHour(w.hour)}</span> · {w.phase}
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 @lg:grid-cols-4">
        <Metric label="Extérieur" value={`${w.outside.toFixed(1)} °C`} detail={w.condition} icon={Thermometer} tone="text-accent" />
        <Metric label="Sable en surface" value={`${data.soil.current.toFixed(1)} °C`} detail="modèle thermique" icon={Gauge} />
        <Metric label="Point d'eau le plus proche" value={nearest ? distance(nearest.distanceM) : "Aucun"} detail={nearest ? `${nearest.name}${nearest.direction && nearest.distanceM ? ` · ${nearest.direction}` : ""}` : undefined} icon={Droplets} tone="text-cyan-300" />
        <Metric label="Alertes actives" value={`${activeAlerts.length}`} detail={`${activeHazards.length} danger${activeHazards.length > 1 ? "s" : ""} suivi${activeHazards.length > 1 ? "s" : ""}`} icon={AlertTriangle} tone={activeAlerts.length ? "text-warning" : "text-success"} />
      </div>
      <div className="grid gap-4 @lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-control border border-line bg-surface-1 p-4">
          <SectionTitle title="Conditions actuelles" subtitle="Météo du jeu, brouillard de la scène et modèle thermique" />
          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
            <Info label="Météo" value={w.condition} />
            <Info label="Ressenti" value={`${w.feelsLike.toFixed(1)} °C`} />
            <Info label="Vent (estimé)" value={`${w.wind} km/h`} />
            <Info label="Visibilité" value={visibility(w.visibilityM)} />
          </div>
          <button type="button" className={cn(FOCUS, "mt-4 inline-flex items-center gap-2 text-xs font-medium text-accent hover:underline")} onClick={() => onNavigate("thermal")}>
            Consulter les mesures détaillées <ArrowUp size={13} className="rotate-45" />
          </button>
        </section>
        <section className="rounded-control border border-line bg-surface-1 p-4">
          <SectionTitle title="Sortie" subtitle="Évaluation opérationnelle" />
          <div className="mt-4 flex items-center gap-3">
            <div className={cn("size-3 rounded-full", data.severity === "information" ? "bg-success" : data.severity === "watch" ? "bg-warning" : "bg-danger")} />
            <div>
              <div className="font-medium text-fg">{data.severity === "information" ? "Sortie envisageable" : data.severity === "watch" ? "Sortie sous vigilance" : "Sortie déconseillée"}</div>
              <div className="mt-1 text-xs text-fg-muted">{activeHazards[0]?.consequence ?? "Aucune contrainte détectée"}</div>
            </div>
          </div>
          <div className="mt-5 border-t border-line pt-3 text-xs text-fg-subtle">
            {data.source === "GAME" ? "Données reçues du jeu en direct." : "Mode démo : carte de référence et heure locale, sans tempête."}
          </div>
        </section>
      </div>
      <section className="rounded-control border border-line bg-surface-1 p-4">
        <SectionTitle
          title="Alertes importantes"
          subtitle="Calculées à partir de la météo et des points d'eau de la carte"
          action={
            <button type="button" className={cn(FOCUS, "text-xs text-accent hover:underline")} onClick={() => onNavigate("hazards")}>
              Voir les dangers
            </button>
          }
        />
        <div className="mt-3 grid gap-2 @lg:grid-cols-2">
          {activeAlerts.map((alert) => (
            <div key={alert.id} className={cn("rounded-control border p-3", SEVERITY_BG[alert.severity])}>
              <div className="flex items-start gap-2">
                <AlertTriangle size={16} className={cn("mt-0.5 shrink-0", SEVERITY_CLASS[alert.severity])} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm text-fg">{alert.title}</strong>
                    <SeverityPill severity={alert.severity} />
                  </div>
                  <p className="mt-1 text-xs text-fg-muted">{alert.description}</p>
                  <p className="mt-2 text-xs text-fg-subtle">Conséquence : {alert.consequence}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Thermal({ data }: { data: EnvironmentalData }) {
  const s = data.soil;
  return (
    <div className="space-y-4">
      <SectionTitle title="Températures & caractéristiques du sol" subtitle="Modèle thermique d'un désert chaud, calculé à partir de l'heure du jeu et de la tempête" />
      <div className="grid grid-cols-2 gap-2 @lg:grid-cols-4">
        <Metric label="Sable · actuel" value={`${s.current.toFixed(1)} °C`} detail={s.trend === "rising" ? "En hausse" : s.trend === "falling" ? "En baisse" : "Stable"} icon={Thermometer} tone="text-accent" />
        <Metric label="Minimum" value={`${s.min.toFixed(1)} °C`} detail="8 dernières heures" icon={ArrowDown} />
        <Metric label="Maximum" value={`${s.max.toFixed(1)} °C`} detail="8 dernières heures" icon={ArrowUp} tone="text-warning" />
        <Metric label="Air" value={`${data.weather.outside.toFixed(1)} °C`} detail={data.weather.phase} icon={data.weather.phase === "Nuit" ? Moon : Sun} />
      </div>
      <section className="rounded-control border border-line bg-surface-1 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-fg">Évolution thermique du sable</h3>
            <p className="mt-0.5 text-xs text-fg-muted">Une valeur par heure de jeu</p>
          </div>
          <span className="text-xs text-accent">{s.trend === "rising" ? "↗ Réchauffement" : s.trend === "falling" ? "↘ Refroidissement" : "→ Stable"}</span>
        </div>
        <div className="mt-4">
          <Sparkline values={s.samples.map((x) => x.soil)} label="Évolution de la température du sable" />
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-fg-subtle">
          <span>{s.samples[0]?.label}</span>
          <span>{s.samples[4]?.label}</span>
          <span>Maintenant</span>
        </div>
      </section>
      <section className="rounded-control border border-line bg-surface-1 p-4">
        <SectionTitle title="Température selon la profondeur" subtitle="L'écart jour/nuit s'atténue en profondeur ; vers 1 m, la température reste presque constante" />
        <div className="mt-3 grid gap-2 @lg:grid-cols-4">
          {s.depths.map((depth) => (
            <div key={depth.label} className="border-l-2 border-accent/50 pl-3">
              <div className="text-xs text-fg-muted">{depth.label}</div>
              <div className="mt-1 text-sm font-medium text-fg tabular-nums">{depth.value.toFixed(1)} °C</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/** Mini-carte : vue aérienne du jeu (comme le GPS), points d'eau à leur vraie position et taille, joueur. */
function MiniMap({ data, selected }: { data: EnvironmentalData; selected: WaterPoint | undefined }) {
  const [zoomed, setZoomed] = useState(true);
  const b = data.map.bounds;
  const w = b.maxX - b.minX;
  const h = b.maxZ - b.minZ;
  const focus = zoomed && selected ? selected : null;
  const size = focus ? Math.max(focus.radius * 5, 110) : Math.max(w, h);
  const view = focus ? { x: focus.x - size / 2, y: focus.z - size / 2, w: size, h: size } : { x: b.minX, y: b.minZ, w, h };
  const unit = view.w / 100;
  const p = data.player;
  const scale = view.w > 200 ? 100 : 25;
  return (
    <div className="relative min-h-[310px] overflow-hidden rounded-control border border-line bg-[#d9c39a]">
      <svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} className="absolute inset-0 size-full" role="img" aria-label="Mini-carte : points d'eau et position du joueur">
        {data.aerial ? (
          // La caméra aérienne du jeu (game/world/GpsMap.ts) produit une image tournée de 180° (sud en haut) : on la redresse.
          <image href={data.aerial} x={b.minX} y={b.minZ} width={w} height={h} preserveAspectRatio="none" transform={`rotate(180 ${b.minX + w / 2} ${b.minZ + h / 2})`} />
        ) : (
          <rect x={b.minX} y={b.minZ} width={w} height={h} fill="#d9c39a" />
        )}
        <rect x={b.minX} y={b.minZ} width={w} height={h} fill="none" stroke="#38bcfa" strokeDasharray="5 3" vectorEffect="non-scaling-stroke" />
        {p && selected && selected.distanceM !== null && selected.distanceM > 1 && (
          <line x1={p.x} y1={p.z} x2={selected.x} y2={selected.z} stroke="#0e7490" strokeWidth={1.5} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
        )}
        {data.waterPoints.map((point) => (
          <g key={point.id}>
            <circle cx={point.x} cy={point.z} r={point.radius} fill="#22d3ee" fillOpacity={data.aerial ? 0.12 : 0.45} stroke={point.id === selected?.id ? "#ffffff" : "#0e7490"} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            <text x={point.x} y={point.z - point.radius - unit * 2} textAnchor="middle" fontSize={unit * 3.4} fontWeight={600} fill="#083344" stroke="#ffffffcc" strokeWidth={unit * 0.8} paintOrder="stroke">
              {point.name}
            </text>
          </g>
        ))}
        {p && (
          <g transform={`translate(${p.x} ${p.z}) scale(${unit / 3})`} aria-label="Votre position">
            <circle r="11" fill="#087965" fillOpacity=".25" />
            <path d="M0 -9 L6.5 7 L0 4 L-6.5 7 Z" transform={`rotate(${p.heading})`} fill="#0b7665" stroke="white" strokeWidth="1.7" strokeLinejoin="round" />
          </g>
        )}
      </svg>
      <div className="absolute left-2 top-2 rounded bg-black/55 px-2 py-1 text-[10px] font-medium text-white">↑ N</div>
      <div className="absolute right-2 top-2 flex gap-1">
        <button type="button" onClick={() => setZoomed(false)} aria-pressed={!zoomed} className={cn(FOCUS, "flex items-center gap-1 rounded bg-black/55 px-2 py-1 text-[10px] text-white hover:bg-black/70", !zoomed && "ring-1 ring-white/70")}>
          <MapIcon size={12} /> Carte entière
        </button>
        <button type="button" onClick={() => setZoomed(true)} aria-pressed={zoomed} className={cn(FOCUS, "flex items-center gap-1 rounded bg-black/55 px-2 py-1 text-[10px] text-white hover:bg-black/70", zoomed && "ring-1 ring-white/70")}>
          <LocateFixed size={12} /> Point d'eau
        </button>
      </div>
      <div className="absolute bottom-2 left-2 flex items-center gap-2 rounded bg-black/55 px-2 py-1 text-[10px] text-white">
        <span className="inline-block h-1 border-x border-b border-white" style={{ width: `${(scale / view.w) * 100}%`, minWidth: 24 }} />
        {scale} m
      </div>
      {!data.aerial && (
        <div className="absolute bottom-2 right-2 rounded bg-black/55 px-2 py-1 text-[10px] text-white">{data.source === "GAME" ? "Chargement de la vue aérienne…" : "Vue aérienne disponible en jeu"}</div>
      )}
    </div>
  );
}

function Water({ data }: { data: EnvironmentalData }) {
  const [selectedId, setSelectedId] = useState(data.waterPoints[0]?.id);
  const selected = data.waterPoints.find((x) => x.id === selectedId) ?? data.waterPoints[0];
  return (
    <div className="flex min-h-0 flex-col gap-4">
      <SectionTitle title="Points d'eau de la carte" subtitle={`${data.waterPoints.length} point${data.waterPoints.length > 1 ? "s" : ""} d'eau sur ${data.map.name} · qualité non présumée`} />
      <div className="grid min-h-0 gap-4 @lg:grid-cols-[1fr_280px]">
        <MiniMap data={data} selected={selected} />
        <div className="rounded-control border border-line bg-surface-1 p-4">{selected ? <WaterDetails point={selected} /> : <div className="text-sm text-fg-muted">Aucun point d'eau sur cette carte.</div>}</div>
      </div>
      {data.waterPoints.length > 1 && (
        <div className="grid gap-2 @lg:grid-cols-2">
          {data.waterPoints.map((point) => (
            <button key={point.id} type="button" onClick={() => setSelectedId(point.id)} className={cn(FOCUS, "flex items-center gap-3 rounded-control border border-line bg-surface-1 p-3 text-left hover:bg-hover", point.id === selected?.id && "border-accent/50 bg-active")}>
              <Droplets size={16} className={WATER_CLASS[point.status]} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-fg">{point.name}</span>
                <span className="text-xs text-fg-muted">
                  {distance(point.distanceM)} · <span className={WATER_CLASS[point.status]}>{WATER_LABEL[point.status]}</span>
                </span>
              </span>
              <Navigation size={14} className="text-fg-subtle" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function WaterDetails({ point }: { point: WaterPoint }) {
  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-fg-subtle">Fiche ressource</div>
          <h3 className="mt-1 text-base font-semibold text-fg">{point.name}</h3>
        </div>
        <Droplets size={19} className={WATER_CLASS[point.status]} />
      </div>
      <div className="mt-4 space-y-3">
        <Info label="État" value={WATER_LABEL[point.status]} />
        <Info label="Distance (depuis vous)" value={point.distanceM === null ? "Position inconnue" : `${distance(point.distanceM)}${point.direction && point.distanceM >= 1 ? ` · ${point.direction}` : ""}`} />
        <Info label="Type" value={point.resourceType} />
        <Info label="Surface" value={`${point.surfaceM2.toLocaleString("fr-FR")} m² · ${Math.round(point.radius * 2)} m de diamètre`} />
        <Info label="Position" value={`X ${Math.round(point.x)} · Z ${Math.round(point.z)}`} />
        <Info label="Dernière observation" value={point.lastObserved ? `Visité vers ${point.lastObserved}` : "Jamais visité"} />
        <Info label="Accessibilité" value={point.accessible === null ? "Non vérifiée" : point.accessible ? "Accessible à pied" : "Inaccessible"} />
      </div>
      <div className="mt-4 rounded border border-warning/25 bg-warning/5 p-2.5 text-xs text-fg-muted">
        <strong className="text-warning">Qualité : </strong>
        {point.contamination === "none" ? "aucun signal de contamination" : point.contamination === "unknown" ? "non analysée" : "signal à analyser"}. Ne pas considérer comme potable sans
        filtrage.
      </div>
      <p className="mt-3 text-xs leading-relaxed text-fg-subtle">{point.note}</p>
    </div>
  );
}

function Hazards({ data }: { data: EnvironmentalData }) {
  return (
    <div className="space-y-4">
      <SectionTitle title="Dangers environnementaux" subtitle="Tempêtes de sable du jeu, chaleur et froid" />
      {data.hazards.length === 0 && <div className="rounded-control border border-line bg-surface-1 p-4 text-sm text-fg-muted">Aucun danger détecté. {data.source === "DEMO" ? "En mode démo, les tempêtes du jeu ne sont pas simulées." : ""}</div>}
      <div className="grid gap-3 @lg:grid-cols-2">
        {data.hazards.map((hazard) => (
          <article key={hazard.id} className={cn("rounded-control border p-4", SEVERITY_BG[hazard.level])}>
            <div className="flex items-start gap-3">
              <div className={cn("rounded-control border border-current/20 p-2", SEVERITY_CLASS[hazard.level])}>
                {hazard.kind === "sandstorm" ? <Wind size={19} /> : hazard.kind === "cold" ? <Moon size={19} /> : <Sun size={19} />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-fg">{hazard.title}</h3>
                  <SeverityPill severity={hazard.level} />
                </div>
                <p className="mt-1 text-xs text-fg-muted">{hazard.intensity}</p>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <Info label="Visibilité" value={hazard.visibilityM === null ? "—" : visibility(hazard.visibilityM)} />
                  <Info label="Échéance" value={hazard.eta ?? "—"} />
                </div>
                <div className="mt-4 border-t border-current/10 pt-3 text-xs text-fg-muted">
                  Conséquence : <span className="text-fg">{hazard.consequence}</span>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function HistoryView({ data }: { data: EnvironmentalData }) {
  const visited = data.waterPoints.filter((p) => p.lastObserved);
  return (
    <div className="space-y-4">
      <SectionTitle title="Historique & prévisions" subtitle="Calculés par le modèle thermique à partir de l'heure du jeu" />
      <div className="grid gap-4 @lg:grid-cols-2">
        <section className="rounded-control border border-line bg-surface-1 p-4">
          <h3 className="text-sm font-semibold text-fg">Historique des températures</h3>
          <p className="mt-1 text-xs text-fg-muted">Air · 8 dernières heures de jeu</p>
          <div className="mt-4">
            <Sparkline values={data.soil.samples.map((x) => x.outside)} label="Historique de la température de l'air" />
          </div>
          <div className="mt-3 divide-y divide-line">
            {data.soil.samples
              .slice(-4)
              .reverse()
              .map((sample) => (
                <div key={sample.label} className="flex justify-between py-2 text-xs">
                  <span className="text-fg-muted">{sample.label}</span>
                  <span className="font-mono text-fg">
                    air {sample.outside.toFixed(1)} °C · sable {sample.soil.toFixed(1)} °C
                  </span>
                </div>
              ))}
          </div>
        </section>
        <section className="rounded-control border border-line bg-surface-1 p-4">
          <h3 className="text-sm font-semibold text-fg">Prévisions</h3>
          <p className="mt-1 text-xs text-fg-muted">Projection calculée · jamais une mesure réelle</p>
          <div className="mt-4 space-y-2">
            {data.forecast.map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded border border-line bg-surface-2 p-3">
                <span className="w-10 font-mono text-xs text-accent">{item.label}</span>
                <span className="flex-1 text-xs text-fg-muted">{item.text}</span>
                <span className={SEVERITY_CLASS[item.level]}>●</span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="rounded-control border border-line bg-surface-1 p-4">
        <h3 className="text-sm font-semibold text-fg">Journal des observations</h3>
        <div className="mt-2 space-y-1.5 text-xs text-fg-muted">
          {visited.length === 0 ? <p>Aucune observation : approchez-vous d'un point d'eau pour l'enregistrer.</p> : visited.map((p) => <p key={p.id}>Visite de {p.name} vers {p.lastObserved}.</p>)}
        </div>
      </section>
    </div>
  );
}

export default function EnvironmentalDataApp() {
  const { size } = useWindow();
  const data = useEnvironmentalData();
  const [section, setSection] = useState<EnvironmentalSection>("overview");
  const [mobileMenu, setMobileMenu] = useState(false);
  const content =
    section === "overview" ? <Overview data={data} onNavigate={setSection} /> : section === "thermal" ? <Thermal data={data} /> : section === "water" ? <Water data={data} /> : section === "hazards" ? <Hazards data={data} /> : <HistoryView data={data} />;
  return (
    <div className="flex size-full min-h-0 flex-col overflow-hidden text-fg">
      <header className="shrink-0 border-b border-line px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="rounded-control border border-accent/30 bg-accent/10 p-2 text-accent">
            <Globe2 size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold">Données environnementales</h1>
            <p className="text-xs text-fg-muted">Surveillance extérieure · {data.map.name}</p>
          </div>
          <span className="hidden items-center gap-1.5 font-mono text-[10px] text-fg-muted @md:flex">
            <span className={cn("size-1.5 rounded-full", data.source === "GAME" ? "animate-pulse bg-success" : "bg-warning")} />
            {data.source === "GAME" ? "JEU · LIVE" : "DÉMO"}
          </span>
          <button type="button" className={cn(FOCUS, "rounded-control border border-line p-2 @md:hidden")} onClick={() => setMobileMenu((open) => !open)} aria-label="Ouvrir les sections">
            {mobileMenu ? <X size={16} /> : <Navigation size={16} />}
          </button>
        </div>
        <nav className={cn("mt-3 gap-1 overflow-x-auto", mobileMenu ? "flex flex-col @md:flex-row" : "hidden @md:flex")} aria-label="Sections environnementales">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSection(id);
                setMobileMenu(false);
              }}
              className={cn(FOCUS, "flex shrink-0 items-center gap-2 rounded-control px-3 py-2 text-xs transition-colors", section === id ? "bg-active font-medium text-accent shadow-[inset_0_-2px_0_var(--os-accent)]" : "text-fg-muted hover:bg-hover hover:text-fg")}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </nav>
      </header>
      <main data-no-drag className="vos-scroll min-h-0 flex-1 overflow-auto p-4 @lg:p-5">
        {size.width < 1 ? null : content}
      </main>
    </div>
  );
}
