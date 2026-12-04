import { useMemo, useState } from "react";
import { ArrowLeft, ExternalLink, ShoppingBag, Trash2 } from "lucide-react";
import {
  Button,
  ItemIcon,
  VITAL_NEEDS_CONFIG,
  cn,
  statusOf,
  useInventory,
  useOS,
  useVitalNeeds,
  useWindow,
  type InventoryItem,
  type ItemCategory,
  type ItemEffect,
  type VitalNeedId,
} from "@/sdk";

/** Lieu exigé par une action (`ItemAction.place`), signalé par le jeu. */
const PLACE_HINTS: Record<string, string> = { water: "au bord d'un point d'eau (l'oasis)" };

/* Hallmark · waive 26b · disabled states come from the shared Button component */
const FOCUS = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const CATEGORY_LABEL: Record<ItemCategory, string> = {
  water: "Eau",
  food: "Nourriture",
  gear: "Équipement",
  hygiene: "Hygiène",
  care: "Soins",
  misc: "Divers",
};
const CATEGORY_ORDER: ItemCategory[] = ["water", "food", "gear", "hygiene", "care", "misc"];

const NEED_NAME = Object.fromEntries(VITAL_NEEDS_CONFIG.map((need) => [need.id, need.name])) as Record<string, string>;

interface Feedback {
  ok: boolean;
  text: string;
}

/** « Hydratation +30, Moral +5 » */
function describeEffects(effects: ItemEffect[]): string {
  return effects
    .map((effect) => `${NEED_NAME[effect.needId] ?? effect.needId} ${effect.amount > 0 ? "+" : "−"}${Math.abs(effect.amount)}`)
    .join(", ");
}

export default function InventaireApp() {
  const os = useOS();
  const inventory = useInventory();
  const vital = useVitalNeeds();
  const { size } = useWindow();
  const [category, setCategory] = useState<ItemCategory | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const split = size.width >= 640;

  const categories = useMemo(
    () => CATEGORY_ORDER.filter((cat) => inventory.items.some((entry) => entry.item.category === cat)),
    [inventory.items],
  );
  const visible = inventory.items.filter((entry) => category === "all" || entry.item.category === category);
  // Un objet épuisé disparaît : on garde la sélection seulement s'il reste dans le sac.
  const selected = inventory.items.find((entry) => entry.itemId === selectedId) ?? (split ? visible[0] : undefined) ?? null;

  const act = (entry: InventoryItem, actionId: string) => {
    const result = inventory.use(entry.itemId, actionId);
    if (!result.ok) {
      setFeedback({ ok: false, text: result.message });
      return;
    }
    const effects = describeEffects(result.effects);
    setFeedback({
      ok: true,
      text: effects ? `${result.message} ${effects}.` : result.message,
    });
  };

  const drop = (entry: InventoryItem) => {
    const result = inventory.remove(entry.itemId, 1, `${entry.item.name} jeté`);
    setFeedback(result.ok ? { ok: true, text: `Vous jetez : ${entry.item.name}.` } : { ok: false, text: result.message });
  };

  const showDetail = !split && selected !== null && selectedId !== null;

  return (
    <div className="flex size-full min-h-0 flex-col overflow-hidden text-fg">
      <header className="flex shrink-0 flex-wrap items-end justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h1 className="text-lg font-semibold leading-tight">Inventaire</h1>
          <p className="mt-0.5 text-sm text-fg-muted tabular-nums">
            {inventory.total === 0
              ? "Sac vide"
              : `${inventory.total} objet${inventory.total > 1 ? "s" : ""}, ${inventory.items.length} sorte${inventory.items.length > 1 ? "s" : ""}`}
          </p>
        </div>
        {categories.length > 1 && !showDetail && (
          <div role="group" aria-label="Filtrer par catégorie" className="flex flex-wrap gap-1">
            {(["all", ...categories] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={category === cat}
                onClick={() => setCategory(cat)}
                className={cn(
                  "h-7 rounded-full border px-3 text-xs transition-colors",
                  FOCUS,
                  category === cat
                    ? "border-transparent bg-accent text-accent-fg"
                    : "border-line text-fg-muted hover:bg-hover hover:text-fg",
                )}
              >
                {cat === "all" ? "Tout" : CATEGORY_LABEL[cat]}
              </button>
            ))}
          </div>
        )}
      </header>

      {inventory.items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="max-w-xs text-sm text-fg-muted">
            Votre sac est vide. Ramassez des objets dans le monde ou équipez-vous chez Decathlon.
          </p>
          <Button icon={ShoppingBag} onClick={() => os.apps.open("decathlon")}>
            Ouvrir Decathlon
          </Button>
        </div>
      ) : (
        <div className={cn("grid min-h-0 flex-1", split && "grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)]")}>
          {!showDetail && (
            <ul
              aria-label="Objets du sac"
              className="vos-scroll grid min-h-0 auto-rows-min grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2 p-4"
            >
              {visible.map((entry) => {
                const active = split && selected?.itemId === entry.itemId;
                return (
                  <li key={entry.itemId}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedId(entry.itemId)}
                      className={cn(
                        "relative flex w-full flex-col items-center gap-2 rounded-control border px-2 pb-2.5 pt-3.5 text-center transition-colors",
                        FOCUS,
                        active ? "border-accent bg-accent/10" : "border-line bg-control hover:bg-hover",
                      )}
                    >
                      {entry.item.image ? (
                        <img src={entry.item.image} alt="" className="size-11 rounded-md bg-white object-contain" loading="lazy" />
                      ) : (
                        <ItemIcon name={entry.item.icon} size={28} className="text-fg" />
                      )}
                      <span className="line-clamp-2 text-xs leading-tight">{entry.item.name}</span>
                      <span className="absolute right-1.5 top-1.5 rounded-chip bg-surface px-1.5 text-[11px] font-medium tabular-nums text-fg-muted">
                        ×{entry.quantity}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {selected && (split || showDetail) && (
            <aside aria-label={`Détail : ${selected.item.name}`} className={cn("vos-scroll min-h-0 p-5", split && "border-l border-line")}>
              {!split && (
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className={cn("mb-4 inline-flex items-center gap-1 rounded-control text-sm text-fg-muted hover:text-fg", FOCUS)}
                >
                  <ArrowLeft size={16} /> Tous les objets
                </button>
              )}
              <ItemDetail
                entry={selected}
                needs={vital.needs}
                missingFor={(actionId) => inventory.missingFor(selected.itemId, actionId)}
                nameOf={(itemId) => inventory.definition(itemId)?.name ?? itemId}
                onAct={(actionId) => act(selected, actionId)}
                onDrop={() => drop(selected)}
              />
              <p role="status" aria-live="polite" className={cn("mt-4 min-h-5 text-sm", feedback?.ok ? "text-success" : "text-danger")}>
                {feedback?.text}
              </p>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}

function ItemDetail({
  entry,
  needs,
  missingFor,
  nameOf,
  onAct,
  onDrop,
}: {
  entry: InventoryItem;
  needs: ReturnType<typeof useVitalNeeds>["needs"];
  missingFor: (actionId: string) => string[];
  nameOf: (itemId: string) => string;
  onAct: (actionId: string) => void;
  onDrop: () => void;
}) {
  const { item } = entry;
  const actions = item.actions ?? [];
  return (
    <div>
      <div className="flex items-start gap-4">
        {item.image ? (
          <img src={item.image} alt="" className="size-16 shrink-0 rounded-panel border border-line bg-white object-contain" />
        ) : (
          <span className="flex size-16 shrink-0 items-center justify-center rounded-panel border border-line bg-control">
            <ItemIcon name={item.icon} size={32} />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-base font-semibold leading-tight">{item.name}</h2>
          <p className="mt-1 text-sm text-fg-muted">
            {CATEGORY_LABEL[item.category] ?? "Divers"}, vous en avez <span className="tabular-nums text-fg">{entry.quantity}</span>
          </p>
        </div>
      </div>
      {item.description && <p className="mt-4 text-sm leading-relaxed">{item.description}</p>}

      {actions.length > 0 && (
        <section aria-label="Utiliser" className="mt-5 space-y-4 border-t border-line pt-4">
          {actions.map((action) => {
            const missing = missingFor(action.id);
            return (
              <div key={action.id}>
                <Button variant="primary" className="w-full" disabled={missing.length > 0} onClick={() => onAct(action.id)}>
                  {action.label}
                </Button>
                <ul className="mt-2 space-y-1.5">
                  {(action.effects ?? []).map((effect) => (
                    <EffectLine key={effect.needId} effect={effect} value={needs[effect.needId as VitalNeedId]?.value} />
                  ))}
                </ul>
                <p className="mt-1.5 text-xs text-fg-muted">
                  {[
                    action.consumes ? `Consomme ${action.consumes}` : "Réutilisable",
                    ...(action.uses ?? []).map((used) => `utilise ${used.quantity} × ${nameOf(used.itemId)}`),
                    ...(action.requires?.length ? [`nécessite ${action.requires.map(nameOf).join(" et ")}`] : []),
                    ...(action.place ? [PLACE_HINTS[action.place] ?? `lieu : ${action.place}`] : []),
                  ].join(", ")}
                </p>
                {missing.length > 0 && <p className="mt-1 text-xs text-warning">Il vous faut : {missing.join(", ")}.</p>}
              </div>
            );
          })}
        </section>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <Button size="sm" variant="ghost" icon={Trash2} onClick={onDrop}>
          Jeter un
        </Button>
        {item.link && (
          <a
            href={item.link}
            target="_blank"
            rel="noreferrer"
            className={cn("ml-auto inline-flex items-center gap-1 rounded-control text-xs text-fg-muted hover:text-fg", FOCUS)}
          >
            Fiche produit <ExternalLink size={12} />
          </a>
        )}
      </div>
    </div>
  );
}

/** Effet sur une jauge : « Hydratation 62 % → 92 % », barre colorée selon l'état après usage. */
function EffectLine({ effect, value }: { effect: ItemEffect; value: number | undefined }) {
  const name = NEED_NAME[effect.needId] ?? effect.needId;
  if (value === undefined) {
    return (
      <li className="text-xs text-fg-muted">
        {name} {effect.amount > 0 ? "+" : "−"}
        {Math.abs(effect.amount)}
      </li>
    );
  }
  const after = Math.max(0, Math.min(100, Math.round(value + effect.amount)));
  const status = statusOf(effect.needId as VitalNeedId, after);
  const tone = status === "satisfying" ? "bg-success" : status === "watch" ? "bg-warning" : "bg-danger";
  return (
    <li className="text-xs">
      <div className="flex justify-between gap-2">
        <span>{name}</span>
        <span className="tabular-nums text-fg-muted">
          {Math.round(value)} % <span aria-hidden="true">→</span>
          <span className="sr-only">devient</span> <span className="text-fg">{after} %</span>
        </span>
      </div>
      <div className="mt-1 h-1 overflow-hidden rounded-full bg-control">
        <div
          className={cn("h-full origin-left rounded-full transition-transform duration-500 motion-reduce:transition-none", tone)}
          style={{ transform: `scaleX(${after / 100})` }}
        />
      </div>
    </li>
  );
}
