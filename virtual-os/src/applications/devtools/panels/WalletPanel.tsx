import { useEffect, useRef, useState } from "react";
import { Equal, Minus, Plus, RotateCcw, SquareArrowOutUpRight } from "lucide-react";
import { Button, SegmentedControl, TextField, cn, formatTime, useOS, useSetting, useWallet, type OSToGameEventMap } from "@/sdk";

type Actor = "app" | "game";
type Operation = "credit" | "debit" | "set";

const ACTORS: Array<{ value: Actor; label: string }> = [
  { value: "app", label: "Application" },
  { value: "game", label: "Jeu (GameBridge)" },
];

const QUICK = [10, 100, 1000];

interface Feedback {
  ok: boolean;
  text: string;
}

/** Pilote le portefeuille du joueur : solde, opérations (côté application ou côté jeu) et historique. */
export function WalletPanel() {
  const os = useOS();
  const dev = os.dev!;
  const wallet = useWallet();
  const timeFormat = useSetting("timeFormat");
  const [actor, setActor] = useState<Actor>("app");
  const [amount, setAmount] = useState("100");
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const pending = useRef(new Map<string, Operation>());

  // Réponses du « jeu » : l'OS renvoie wallet:result avec le requestId de la demande simulée.
  useEffect(
    () =>
      dev.onGameMessage((message) => {
        if (message.type !== "wallet:result") return;
        const result = message.payload as OSToGameEventMap["wallet:result"];
        if (!result.requestId || !pending.current.delete(result.requestId)) return;
        setFeedback(
          result.ok
            ? { ok: true, text: `Jeu : accepté, solde ${os.wallet.format(result.balance)}` }
            : { ok: false, text: `Jeu : refusé, ${result.message ?? result.error}` },
        );
      }),
    [dev, os],
  );

  const run = (operation: Operation, value = Number(amount)) => {
    const label = reason.trim() || undefined;
    if (actor === "game") {
      const requestId = `dev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      pending.current.set(requestId, operation);
      if (operation === "set") dev.simulateGameEvent("wallet:set", { balance: value, reason: label, requestId });
      else dev.simulateGameEvent(operation === "credit" ? "wallet:credit" : "wallet:debit", { amount: value, reason: label, requestId });
      return;
    }
    const result =
      operation === "credit"
        ? os.wallet.credit(value, label ?? "Crédit (outils dev)")
        : operation === "debit"
          ? os.wallet.debit(value, label ?? "Débit (outils dev)")
          : os.wallet.set(value, label ?? "Solde fixé (outils dev)");
    setFeedback(result.ok ? { ok: true, text: `Accepté, solde ${wallet.format(result.balance)}` } : { ok: false, text: result.message });
  };

  const reset = () => {
    const result = dev.resetWallet();
    setFeedback({ ok: true, text: `Portefeuille réinitialisé à ${wallet.format(result.balance)}, historique vidé` });
  };

  const sourceName = (source: string) =>
    source === "game" ? "Jeu" : source === "system" ? "Système" : (os.apps.get(source)?.name ?? source);

  return (
    <div className="@container flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-fg-muted">Solde du joueur</h2>
          <p className="mt-1 text-3xl font-semibold leading-none tabular-nums">{wallet.format(wallet.balance)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={SquareArrowOutUpRight} onClick={() => os.apps.open("portefeuille")}>
            Ouvrir le Portefeuille
          </Button>
          <Button size="sm" icon={RotateCcw} onClick={reset}>
            Réinitialiser
          </Button>
        </div>
      </header>

      <section aria-labelledby="wallet-op-title" className="border-t border-line pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="wallet-op-title" className="text-sm font-semibold">
            Nouvelle opération
          </h3>
          <SegmentedControl label="Agir en tant que" value={actor} options={ACTORS} onChange={setActor} />
        </div>
        <p className="mt-1 text-xs text-fg-muted">
          {actor === "app"
            ? "Passe par os.wallet, comme une application avec la permission wallet."
            : "Simule un message du jeu (wallet:credit, wallet:debit, wallet:set) ; la réponse wallet:result s’affiche ci-dessous."}
        </p>

        <div className="mt-3 grid gap-3 @[560px]:grid-cols-[10rem_minmax(0,1fr)]">
          <label className="flex flex-col gap-1 text-xs text-fg-muted">
            Montant
            <TextField
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-fg-muted">
            Motif (facultatif)
            <TextField value={reason} placeholder="Ex. Achat : ration" onChange={(event) => setReason(event.target.value)} />
          </label>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="primary" icon={Plus} onClick={() => run("credit")}>
            Créditer
          </Button>
          <Button size="sm" icon={Minus} onClick={() => run("debit")}>
            Débiter
          </Button>
          <Button size="sm" icon={Equal} onClick={() => run("set")}>
            Fixer le solde
          </Button>
          <span aria-hidden className="mx-1 w-px self-stretch bg-line" />
          {QUICK.map((value) => (
            <Button key={`+${value}`} size="sm" onClick={() => run("credit", value)}>
              +{value}
            </Button>
          ))}
          {QUICK.map((value) => (
            <Button key={`-${value}`} size="sm" onClick={() => run("debit", value)}>
              −{value}
            </Button>
          ))}
        </div>

        <p role="status" aria-live="polite" className={cn("mt-3 min-h-5 text-xs", feedback?.ok ? "text-success" : "text-danger")}>
          {feedback?.text}
        </p>
      </section>

      <section aria-labelledby="wallet-history-title" className="border-t border-line pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="wallet-history-title" className="text-sm font-semibold">
            Historique
          </h3>
          <span className="text-xs text-fg-muted tabular-nums">{wallet.transactions.length} opérations</span>
        </div>
        {wallet.transactions.length === 0 ? (
          <p className="mt-3 text-sm text-fg-muted">Aucune opération.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {wallet.transactions.slice(0, 50).map((transaction) => (
              <li key={transaction.id} className="flex items-start justify-between gap-4 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm">{transaction.reason}</p>
                  <p className="mt-0.5 text-xs text-fg-subtle tabular-nums">
                    {sourceName(transaction.source)}, {formatTime(new Date(transaction.at), timeFormat, true)}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p
                    className={cn(
                      "text-sm font-medium",
                      transaction.amount > 0 ? "text-success" : transaction.amount < 0 ? "text-danger" : "text-fg-muted",
                    )}
                  >
                    {transaction.amount > 0 ? "+" : transaction.amount < 0 ? "−" : ""}
                    {wallet.format(Math.abs(transaction.amount))}
                  </p>
                  <p className="mt-0.5 text-xs text-fg-subtle">Solde {wallet.format(transaction.balance)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
