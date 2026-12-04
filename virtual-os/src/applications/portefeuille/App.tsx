import { useMemo, useState } from "react";
import {
  SegmentedControl,
  cn,
  formatTime,
  useOS,
  useSetting,
  useWallet,
  type WalletTransaction,
} from "@/sdk";

type Filter = "all" | "in" | "out";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "Tout" },
  { value: "in", label: "Entrées" },
  { value: "out", label: "Sorties" },
];

const DAY = 86_400_000;

function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function dayLabel(dayStart: number, today: number): string {
  if (dayStart === today) return "Aujourd’hui";
  if (dayStart === today - DAY) return "Hier";
  const label = new Date(dayStart).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Montant signé : « +100 € », « −40 € ». */
function signed(amount: number, format: (value: number) => string): string {
  if (amount > 0) return `+${format(amount)}`;
  if (amount < 0) return `−${format(-amount)}`;
  return format(0);
}

export default function PortefeuilleApp() {
  const os = useOS();
  const wallet = useWallet();
  const timeFormat = useSetting("timeFormat");
  const [filter, setFilter] = useState<Filter>("all");

  const sourceName = (source: string): string => {
    if (source === "game") return "Jeu";
    if (source === "system") return "Système";
    if (source.startsWith("widget:")) return "Widget";
    return os.apps.get(source)?.name ?? source;
  };

  const totals = useMemo(() => {
    let received = 0;
    let spent = 0;
    for (const transaction of wallet.transactions) {
      if (transaction.amount > 0) received += transaction.amount;
      else spent -= transaction.amount;
    }
    return { received, spent };
  }, [wallet.transactions]);

  const groups = useMemo(() => {
    const today = startOfDay(Date.now());
    const visible = wallet.transactions.filter((transaction) =>
      filter === "all" ? true : filter === "in" ? transaction.amount > 0 : transaction.amount < 0,
    );
    const byDay = new Map<number, WalletTransaction[]>();
    for (const transaction of visible) {
      const day = startOfDay(transaction.at);
      byDay.set(day, [...(byDay.get(day) ?? []), transaction]);
    }
    return [...byDay.entries()].map(([day, items]) => ({ day, label: dayLabel(day, today), items }));
  }, [wallet.transactions, filter]);

  return (
    <div className="flex size-full min-h-0 flex-col overflow-hidden text-fg">
      <header className="shrink-0 border-b border-line px-5 pt-4 pb-4">
        <h1 className="text-sm font-medium text-fg-muted">Solde disponible</h1>
        <p className="mt-1 text-4xl font-semibold leading-none tabular-nums">
          {new Intl.NumberFormat("fr-FR").format(wallet.balance)}
          <span className="ml-1.5 text-lg font-medium text-fg-muted">{wallet.currency.symbol}</span>
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-x-6">
          <div className="min-w-0">
            <dt className="text-xs text-fg-subtle">Reçu</dt>
            <dd className="mt-0.5 text-sm font-medium text-success tabular-nums">{signed(totals.received, wallet.format)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-fg-subtle">Dépensé</dt>
            <dd className="mt-0.5 text-sm font-medium text-danger tabular-nums">{signed(-totals.spent, wallet.format)}</dd>
          </div>
        </dl>
      </header>

      <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-3 pb-2">
        <h2 className="text-sm font-semibold">Opérations</h2>
        <SegmentedControl label="Filtrer les opérations" value={filter} options={FILTERS} onChange={setFilter} />
      </div>

      <section aria-label="Historique des opérations" className="vos-scroll min-h-0 flex-1 overflow-auto px-5 pb-4">
        {groups.length === 0 ? (
          <p className="py-8 text-center text-sm text-fg-muted">
            {wallet.transactions.length === 0 ? "Aucune opération pour l’instant." : "Aucune opération dans ce filtre."}
          </p>
        ) : (
          groups.map((group) => (
            <div key={group.day} className="mt-2 first:mt-0">
              <h3 className="sticky top-0 z-10 bg-window py-1.5 text-xs font-medium text-fg-subtle">{group.label}</h3>
              <ul className="divide-y divide-line border-t border-line">
                {group.items.map((transaction) => (
                  <li key={transaction.id} className="flex items-start justify-between gap-4 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-fg">{transaction.reason}</p>
                      <p className="mt-0.5 text-xs text-fg-subtle tabular-nums">
                        {sourceName(transaction.source)}, {formatTime(new Date(transaction.at), timeFormat)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={cn(
                          "text-sm font-medium tabular-nums",
                          transaction.amount > 0 ? "text-success" : transaction.amount < 0 ? "text-danger" : "text-fg-muted",
                        )}
                      >
                        {signed(transaction.amount, wallet.format)}
                      </p>
                      <p className="mt-0.5 text-xs text-fg-subtle tabular-nums">Solde {wallet.format(transaction.balance)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
        {wallet.transactions.length > 0 && (
          <p className="mt-4 text-xs text-fg-subtle">Reçu et dépensé sont calculés sur les opérations ci-dessus.</p>
        )}
      </section>
    </div>
  );
}
