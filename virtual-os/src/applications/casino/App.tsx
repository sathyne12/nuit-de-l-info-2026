import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { RotateCcw, Trash2, X } from "lucide-react";
import { Button, cn, useAppStorage, useWallet, useWindow } from "@/sdk";
import {
  PAYOUTS,
  WHEEL_ORDER,
  colorOf,
  drawNumber,
  settleBets,
  totalBets,
  type BetKind,
  type RouletteBet,
  type RouletteColor,
} from "./engine";
import "./roulette.css";

type SavedRound = { at: number; number: number; color: RouletteColor; wager: number; grossWin: number; net: number; balance: number };

const CHIPS = [1, 5, 10, 25, 50, 100];
const SPIN_MS = 4200;
const POCKET_ANGLE = 360 / WHEEL_ORDER.length;

/* Hallmark · waive 26b · disabled states are styled by the shared Button and by disabled: on table cells */
const FOCUS = cn("outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent");

const COLOR_NAME: Record<RouletteColor, string> = { red: "rouge", black: "noir", green: "vert" };
const POCKET_FILL: Record<RouletteColor, string> = {
  red: "var(--roulette-red)",
  black: "var(--roulette-black)",
  green: "var(--roulette-green)",
};
const POCKET_BG: Record<RouletteColor, string> = {
  red: "bg-[var(--roulette-red)]",
  black: "bg-[var(--roulette-black)]",
  green: "bg-[var(--roulette-green)]",
};

const money = (value: number) => new Intl.NumberFormat("fr-FR").format(value);
const signedMoney = (value: number) => (value > 0 ? `+${money(value)}` : value < 0 ? `−${money(-value)}` : "0");
const prefersReducedMotion = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Une mise possible sur le tapis, et sa place dans la grille. */
interface Spot {
  id: string;
  kind: BetKind;
  value: number | string;
  label: string;
  content: ReactNode;
  color?: RouletteColor;
  area: CSSProperties;
}

/**
 * Tapis classique : en large, 3 rangées de 12 numéros (zéro à gauche, colonnes à droite) ;
 * en étroit, le même tapis vu du bout de la table, 12 rangées de 3.
 */
function buildSpots(wide: boolean): Spot[] {
  const spots: Spot[] = [];
  const at = (row: number, column: number, rowSpan = 1, columnSpan = 1): CSSProperties => ({
    gridRow: `${row} / span ${rowSpan}`,
    gridColumn: `${column} / span ${columnSpan}`,
  });

  spots.push({ id: "straight-0", kind: "straight", value: 0, label: "Plein 0", content: "0", color: "green", area: wide ? at(1, 1, 3) : at(1, 1, 1, 3) });
  for (let n = 1; n <= 36; n += 1) {
    const area = wide ? at(3 - ((n - 1) % 3), Math.ceil(n / 3) + 1) : at(Math.ceil(n / 3) + 1, ((n - 1) % 3) + 1);
    spots.push({ id: `straight-${n}`, kind: "straight", value: n, label: `Plein ${n}`, content: n, color: colorOf(n), area });
  }
  for (const column of [1, 2, 3]) {
    spots.push({
      id: `column-${column}`,
      kind: "column",
      value: column,
      label: `Colonne ${column}`,
      content: "2 pour 1",
      area: wide ? at(4 - column, 14) : at(14, column),
    });
  }
  ["1 à 12", "13 à 24", "25 à 36"].forEach((range, index) => {
    spots.push({
      id: `dozen-${index * 12 + 1}`,
      kind: "dozen",
      value: index * 12 + 1,
      label: `Douzaine ${range}`,
      content: range,
      area: wide ? at(4, 2 + index * 4, 1, 4) : at(15, index + 1),
    });
  });
  const simple: Array<[BetKind, string, ReactNode]> = [
    ["low", "1 à 18", "1 à 18"],
    ["even", "Pair", "Pair"],
    ["red", "Rouge", <span key="r" className="block size-4 rotate-45 bg-[var(--roulette-red)]" />],
    ["black", "Noir", <span key="b" className="block size-4 rotate-45 bg-[var(--roulette-black)] ring-1 ring-[var(--roulette-felt-line)]" />],
    ["odd", "Impair", "Impair"],
    ["high", "19 à 36", "19 à 36"],
  ];
  simple.forEach(([kind, label, content], index) => {
    spots.push({
      id: `${kind}-${kind}`,
      kind,
      value: kind,
      label,
      content,
      area: wide ? at(5, 2 + index * 2, 1, 2) : at(16 + Math.floor(index / 3), (index % 3) + 1),
    });
  });
  return spots;
}

function Wheel({
  rotation,
  ballRotation,
  spinning,
  spinMs,
  size,
}: {
  rotation: number;
  ballRotation: number;
  spinning: boolean;
  spinMs: number;
  size: string;
}) {
  const timing = { "--roulette-spin": `${spinMs}ms` } as CSSProperties;
  return (
    <div className="relative aspect-square shrink-0" style={{ width: size, maxWidth: "100%" }} aria-hidden>
      {/* Repère fixe : le numéro tiré s'arrête dessous. */}
      <div className="absolute top-0 left-1/2 z-10 -translate-x-1/2 -translate-y-1 border-x-[7px] border-t-[11px] border-x-transparent border-t-fg" />
      <svg
        viewBox="-100 -100 200 200"
        className="roulette-wheel size-full"
        style={{ ...timing, transform: `rotate(${rotation}deg)` }}
      >
        <circle r="99" fill="var(--roulette-rim)" />
        {WHEEL_ORDER.map((number, index) => {
          const start = ((index - 0.5) * POCKET_ANGLE * Math.PI) / 180;
          const end = ((index + 0.5) * POCKET_ANGLE * Math.PI) / 180;
          const point = (radius: number, angle: number) => `${radius * Math.sin(angle)} ${-radius * Math.cos(angle)}`;
          return (
            <g key={number}>
              <path
                d={`M ${point(62, start)} L ${point(94, start)} A 94 94 0 0 1 ${point(94, end)} L ${point(62, end)} A 62 62 0 0 0 ${point(62, start)} Z`}
                fill={POCKET_FILL[colorOf(number)]}
              />
              <text
                transform={`rotate(${index * POCKET_ANGLE}) translate(0 -83)`}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="9"
                fontWeight="600"
                fill="var(--roulette-ink)"
              >
                {number}
              </text>
            </g>
          );
        })}
        <circle r="62" fill="var(--roulette-rim)" />
        <circle r="44" fill="var(--roulette-felt)" />
      </svg>
      {/* Bille : elle tourne en sens inverse sur la piste, puis tombe dans la case placée sous le repère. */}
      <div className="roulette-ball-orbit pointer-events-none absolute inset-0" style={{ ...timing, transform: `rotate(${ballRotation}deg)` }}>
        <div
          className={cn("roulette-ball absolute rounded-full bg-[var(--roulette-ink)] shadow-md", spinning && "is-dropping")}
          style={{ ...timing, width: "3.5%", height: "3.5%", left: "48.25%", top: "0.25%" }}
        />
      </div>
    </div>
  );
}

export default function RouletteApp() {
  const wallet = useWallet();
  const { size } = useWindow();
  const [history, setHistory] = useAppStorage<SavedRound[]>("rounds", []);
  const [bets, setBets] = useState<RouletteBet[]>([]);
  const [lastBets, setLastBets] = useState<RouletteBet[]>([]);
  const [chip, setChip] = useState(10);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [ballRotation, setBallRotation] = useState(0);
  const [result, setResult] = useState<SavedRound | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const wide = size.width >= 820;
  const spots = buildSpots(wide);
  const wager = totalBets(bets);
  const available = wallet.balance - wager;
  const betOn = (id: string) => bets.find((bet) => bet.id === id);

  const place = (spot: Spot) => {
    if (spinning) return;
    if (chip > available) {
      setNotice(`Solde insuffisant pour un jeton de ${money(chip)} €.`);
      return;
    }
    setNotice(null);
    setBets((current) =>
      current.some((bet) => bet.id === spot.id)
        ? current.map((bet) => (bet.id === spot.id ? { ...bet, amount: bet.amount + chip } : bet))
        : [...current, { id: spot.id, kind: spot.kind, value: spot.value, amount: chip, label: spot.label }],
    );
  };

  const spin = () => {
    if (spinning || wager <= 0) return;
    const placed = bets.map((bet) => ({ ...bet }));
    const debit = wallet.debit(wager, "Roulette : mises");
    if (!debit.ok) {
      setNotice(debit.message);
      return;
    }
    const number = drawNumber();
    const settled = settleBets(placed, number);
    const index = WHEEL_ORDER.indexOf(number as (typeof WHEEL_ORDER)[number]);
    // Plusieurs tours complets, puis arrêt avec la case tirée sous le repère.
    const target = -index * POCKET_ANGLE;
    const offset = (((target - rotation) % 360) + 360) % 360;
    const reduced = prefersReducedMotion();
    setRotation(rotation + (reduced ? 0 : 360 * 5) + offset);
    // La bille fait 7 tours en sens inverse et finit toujours sous le repère (multiple de 360°).
    setBallRotation(ballRotation - (reduced ? 0 : 360 * 7));
    setSpinning(true);
    setNotice(null);
    setResult(null);
    setLastBets(placed);
    setBets([]);

    timer.current = setTimeout(() => {
      const balance = settled.grossWin > 0 ? wallet.credit(settled.grossWin, "Roulette : gains").balance : debit.balance;
      const round: SavedRound = {
        at: Date.now(),
        number,
        color: settled.color,
        wager,
        grossWin: settled.grossWin,
        net: settled.grossWin - wager,
        balance,
      };
      setHistory([round, ...history].slice(0, 30));
      setResult(round);
      setSpinning(false);
    }, reduced ? 300 : SPIN_MS);
  };

  const replay = () => {
    if (spinning) return;
    if (totalBets(lastBets) > wallet.balance) {
      setNotice("Solde insuffisant pour rejouer les mêmes mises.");
      return;
    }
    setBets(lastBets.map((bet) => ({ ...bet })));
    setNotice(null);
  };

  const recent = history.slice(0, wide ? 14 : 10);
  const sessionNet = history.slice(0, 10).reduce((sum, round) => sum + round.net, 0);

  const status = (
    <div role="status" aria-live="polite" className="flex min-h-11 items-center gap-3 text-sm">
      {spinning ? (
        <span className="text-fg-muted">La bille tourne…</span>
      ) : result ? (
        <>
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-full text-lg font-semibold text-[var(--roulette-ink)] tabular-nums",
              POCKET_BG[result.color],
            )}
          >
            {result.number}
          </span>
          <span className="min-w-0">
            <span className="block font-medium">
              {result.number === 0
                ? "Zéro"
                : `${result.number}, ${COLOR_NAME[result.color]}, ${result.number % 2 === 0 ? "pair" : "impair"}`}
            </span>
            <span className={cn("block text-xs tabular-nums", result.net > 0 ? "text-success" : result.net < 0 ? "text-danger" : "text-fg-muted")}>
              {result.net > 0 ? `Gagné ${signedMoney(result.net)} €` : result.net < 0 ? `Perdu ${money(-result.net)} €` : "Ni gain ni perte"}
              {result.grossWin > 0 && result.net !== result.grossWin && (
                <span className="text-fg-muted"> (rapporte {money(result.grossWin)} €)</span>
              )}
            </span>
          </span>
        </>
      ) : (
        <span className="text-fg-muted">Posez vos jetons sur le tapis, puis lancez.</span>
      )}
    </div>
  );

  const recentNumbers = (
    <section aria-labelledby="history-title" className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="history-title" className="text-sm font-semibold">
          Derniers numéros
        </h2>
        {history.length > 0 && (
          <span className="text-xs text-fg-muted tabular-nums">
            Bilan sur {Math.min(10, history.length)} partie{history.length > 1 ? "s" : ""}{" "}
            <span className={cn("font-medium", sessionNet > 0 ? "text-success" : sessionNet < 0 ? "text-danger" : "text-fg")}>
              {signedMoney(sessionNet)} €
            </span>
          </span>
        )}
      </div>
      {recent.length === 0 ? (
        <p className="mt-2 text-sm text-fg-muted">Aucune partie jouée.</p>
      ) : (
        <ol className="mt-2 flex flex-wrap gap-1.5">
          {recent.map((round) => (
            <li
              key={`${round.at}-${round.number}`}
              title={`${round.number} : misé ${money(round.wager)} €, ${round.net >= 0 ? "gagné" : "perdu"} ${money(Math.abs(round.net))} €`}
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-xs font-semibold text-[var(--roulette-ink)] tabular-nums first:ring-2 first:ring-accent first:ring-offset-2 first:ring-offset-window",
                POCKET_BG[round.color],
              )}
            >
              {round.number}
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  const slip = (
    <section aria-labelledby="slip-title" className="flex min-w-0 flex-col">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="slip-title" className="text-sm font-semibold">
          Mises
        </h2>
        <span className="text-xs text-fg-muted tabular-nums">
          Reste <span className={cn("font-medium", available < 0 ? "text-danger" : "text-fg")}>{money(available)} €</span>
        </span>
      </div>

      <div role="radiogroup" aria-label="Valeur du jeton" className="mt-2 flex flex-wrap gap-1.5">
        {CHIPS.map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={chip === value}
            onClick={() => setChip(value)}
            disabled={spinning}
            className={cn(
              FOCUS,
              "flex size-8 items-center justify-center rounded-full border-2 border-dashed text-xs font-semibold tabular-nums transition-colors disabled:opacity-45",
              chip === value ? "border-accent bg-accent text-accent-fg" : "border-line-strong bg-control text-fg hover:border-fg-muted active:bg-active",
            )}
          >
            {value}
          </button>
        ))}
      </div>

      <ul className={cn("vos-scroll mt-2 divide-y divide-line overflow-auto border-y border-line", wide ? "h-24" : "max-h-32")}>
        {bets.length === 0 ? (
          <li className="py-3 text-center text-xs text-fg-muted">Aucune mise. Touchez une case du tapis.</li>
        ) : (
          bets.map((bet) => (
            <li key={bet.id} className="flex items-center gap-2 py-1 text-sm">
              <span className="min-w-0 flex-1 truncate">{bet.label}</span>
              <span className="text-xs text-fg-subtle tabular-nums">{PAYOUTS[bet.kind]} pour 1</span>
              <span className="w-14 text-right font-medium tabular-nums">{money(bet.amount)} €</span>
              <button
                type="button"
                aria-label={`Retirer la mise ${bet.label}`}
                onClick={() => setBets((current) => current.filter((item) => item.id !== bet.id))}
                disabled={spinning}
                className={cn(FOCUS, "rounded-chip p-1 text-fg-subtle transition-colors hover:bg-hover hover:text-fg active:bg-active disabled:opacity-45")}
              >
                <X size={14} aria-hidden />
              </button>
            </li>
          ))
        )}
      </ul>

      <Button variant="primary" className="mt-2 w-full" onClick={spin} disabled={spinning || wager === 0 || wager > wallet.balance}>
        {spinning ? "La bille tourne…" : wager > 0 ? `Lancer, ${money(wager)} € misés` : "Lancer"}
      </Button>
      <div className="mt-1 flex gap-1">
        <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setBets([])} disabled={spinning || bets.length === 0}>
          Tout retirer
        </Button>
        <Button size="sm" variant="ghost" icon={RotateCcw} onClick={replay} disabled={spinning || lastBets.length === 0}>
          Rejouer
        </Button>
      </div>
      {notice && <p className="mt-1 text-xs text-danger">{notice}</p>}
    </section>
  );

  const table = (
    <section aria-label="Tapis">
      <div
        className={cn(
          "grid gap-1 rounded-panel bg-[var(--roulette-felt)] p-2",
          wide ? "grid-cols-[2.5rem_repeat(12,minmax(0,1fr))_3.25rem] grid-rows-[repeat(3,2.5rem)_2.25rem_2.25rem]" : "grid-cols-3",
        )}
      >
        {spots.map((spot) => {
          const bet = betOn(spot.id);
          const isWinner = !spinning && result !== null && spot.kind === "straight" && spot.value === result.number;
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => place(spot)}
              disabled={spinning}
              aria-label={`${spot.label}${bet ? `, ${money(bet.amount)} € misés` : ""}`}
              style={spot.area}
              className={cn(
                FOCUS,
                "relative flex items-center justify-center rounded-chip text-sm font-medium text-[var(--roulette-ink)] tabular-nums transition-[filter] hover:brightness-125 active:brightness-90 disabled:cursor-default disabled:hover:brightness-100",
                !wide && "min-h-9",
                spot.color ? POCKET_BG[spot.color] : "border border-[var(--roulette-felt-line)] text-xs",
                isWinner && "ring-2 ring-[var(--roulette-ink)] ring-offset-2 ring-offset-[var(--roulette-felt)]",
              )}
            >
              {spot.content}
              {bet && (
                <span className="absolute -top-1.5 -right-1.5 z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-fg shadow">
                  {money(bet.amount)}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-xs text-fg-subtle">
        Plein 35 pour 1, douzaine et colonne 2 pour 1, chances simples 1 pour 1. Le zéro fait perdre les chances simples.
      </p>
    </section>
  );

  return (
    <div className="roulette-app vos-scroll flex size-full min-h-0 flex-col overflow-auto text-fg">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-2.5">
        <h1 className="text-base font-semibold">Roulette</h1>
        <p className="text-right text-xs text-fg-muted">
          Solde <span className="text-sm font-semibold text-fg tabular-nums">{money(wallet.balance)} €</span>
        </p>
      </header>

      {wide ? (
        // Roue à gauche (avec le résultat et les derniers numéros), tout ce qui sert à miser à droite.
        <div className="grid items-start gap-6 px-5 py-4" style={{ gridTemplateColumns: "minmax(15rem, 36%) minmax(0, 1fr)" }}>
          <div className="flex min-w-0 flex-col items-center gap-4">
            <Wheel rotation={rotation} ballRotation={ballRotation} spinning={spinning} spinMs={SPIN_MS} size="100%" />
            <div className="w-full">{status}</div>
            <div className="w-full">{recentNumbers}</div>
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            {table}
            {slip}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 px-4 py-3">
          <div className="flex flex-col items-center gap-3">
            <Wheel rotation={rotation} ballRotation={ballRotation} spinning={spinning} spinMs={SPIN_MS} size="min(18rem, 80%)" />
            {status}
          </div>
          {slip}
          {table}
          {recentNumbers}
        </div>
      )}
    </div>
  );
}
