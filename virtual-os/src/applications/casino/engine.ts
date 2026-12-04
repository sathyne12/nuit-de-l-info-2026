export type RouletteColor = "red" | "black" | "green";
export type BetKind = "straight" | "red" | "black" | "even" | "odd" | "low" | "high" | "dozen" | "column";

export interface RouletteBet {
  id: string;
  kind: BetKind;
  value: number | string;
  amount: number;
  label: string;
}

export interface RouletteOutcome {
  number: number;
  color: RouletteColor;
  grossWin: number;
  winningBets: string[];
  losingBets: string[];
}

export const WHEEL_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26] as const;
export const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const PAYOUTS: Record<BetKind, number> = { straight: 35, red: 1, black: 1, even: 1, odd: 1, low: 1, high: 1, dozen: 2, column: 2 };

export function colorOf(number: number): RouletteColor {
  if (number === 0) return "green";
  return RED_NUMBERS.has(number) ? "red" : "black";
}

export function drawNumber(random = Math.random): number {
  return WHEEL_ORDER[Math.floor(random() * WHEEL_ORDER.length)] ?? 0;
}

function wins(bet: RouletteBet, number: number): boolean {
  if (number === 0) return false;
  switch (bet.kind) {
    case "straight": return bet.value === number;
    case "red": return colorOf(number) === "red";
    case "black": return colorOf(number) === "black";
    case "even": return number % 2 === 0;
    case "odd": return number % 2 !== 0;
    case "low": return number <= 18;
    case "high": return number >= 19;
    case "dozen": return number >= Number(bet.value) && number < Number(bet.value) + 12;
    case "column": return (number - Number(bet.value)) % 3 === 0;
  }
}

export function settleBets(bets: RouletteBet[], number: number): RouletteOutcome {
  const winningBets: string[] = [];
  const losingBets: string[] = [];
  let grossWin = 0;
  for (const bet of bets) {
    if (wins(bet, number)) {
      winningBets.push(bet.id);
      grossWin += bet.amount * (PAYOUTS[bet.kind] + 1);
    } else losingBets.push(bet.id);
  }
  return { number, color: colorOf(number), grossWin, winningBets, losingBets };
}

export function totalBets(bets: RouletteBet[]): number {
  return bets.reduce((sum, bet) => sum + bet.amount, 0);
}

export function isValidBet(bet: RouletteBet): boolean {
  return Number.isSafeInteger(bet.amount) && bet.amount > 0 && (bet.kind !== "straight" || (Number.isInteger(bet.value) && Number(bet.value) >= 0 && Number(bet.value) <= 36));
}
