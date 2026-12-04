import { createStore, type StoreApi } from "zustand/vanilla";
import { STORAGE_KEYS } from "@/config/defaults";
import { WALLET_CURRENCY, WALLET_HISTORY_LIMIT, WALLET_INITIAL_BALANCE } from "@/config/wallet";
import type { EventBus } from "@/core/events";
import type { DocumentSpec, StorageService } from "@/core/storage";
import type {
  OSEventMap,
  WalletCurrency,
  WalletErrorCode,
  WalletResult,
  WalletTransaction,
  WalletTransactionKind,
} from "@/core/types";
import { createId } from "@/utils/id";

export interface WalletState {
  balance: number;
  /** Historique, de la plus récente à la plus ancienne opération. */
  transactions: WalletTransaction[];
}

export interface WalletOperation {
  reason?: string;
  source?: string;
}

export interface WalletServiceDeps {
  storage: StorageService;
  events: EventBus<OSEventMap>;
  initialBalance?: number;
  currency?: WalletCurrency;
}

const isAmount = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value);

/** Formate un montant : `formatMoney(1250)` → « 1 250 € ». */
export function formatMoney(amount: number, currency: WalletCurrency = WALLET_CURRENCY): string {
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(amount)} ${currency.symbol}`;
}

/**
 * Portefeuille unique du joueur. Toute modification passe par `credit`, `debit` ou `set` :
 * le solde ne devient jamais négatif, chaque opération est historisée, sauvegardée
 * immédiatement et annoncée sur le bus (`wallet:changed`).
 */
export class WalletService {
  readonly store: StoreApi<WalletState>;
  readonly currency: WalletCurrency;
  private readonly document: DocumentSpec<WalletState>;

  constructor(private readonly deps: WalletServiceDeps) {
    this.currency = deps.currency ?? WALLET_CURRENCY;
    const initialBalance = deps.initialBalance ?? WALLET_INITIAL_BALANCE;
    this.document = {
      key: STORAGE_KEYS.wallet,
      version: 1,
      defaults: () => ({ balance: initialBalance, transactions: [] }),
      merge: (defaults, stored) => {
        const data = stored as Partial<WalletState> | null;
        if (!data || !isAmount(data.balance) || data.balance < 0) return defaults;
        return { balance: data.balance, transactions: Array.isArray(data.transactions) ? data.transactions : [] };
      },
    };
    this.store = createStore<WalletState>(() => this.document.defaults());
  }

  load(): void {
    this.store.setState(this.deps.storage.readDocument(this.document), true);
  }

  get balance(): number {
    return this.store.getState().balance;
  }

  get transactions(): WalletTransaction[] {
    return this.store.getState().transactions;
  }

  canAfford(amount: number): boolean {
    return isAmount(amount) && amount >= 0 && amount <= this.balance;
  }

  credit(amount: number, operation: WalletOperation = {}): WalletResult {
    const invalid = this.validate(amount);
    if (invalid) return invalid;
    return this.apply("credit", amount, operation);
  }

  debit(amount: number, operation: WalletOperation = {}): WalletResult {
    const invalid = this.validate(amount);
    if (invalid) return invalid;
    if (amount > this.balance) {
      return this.fail(
        "insufficient-funds",
        `Solde insuffisant : ${formatMoney(amount, this.currency)} demandés, ${formatMoney(this.balance, this.currency)} disponibles.`,
      );
    }
    return this.apply("debit", -amount, operation);
  }

  /** Fixe le solde (correction, synchronisation avec le jeu). Réservé au système et au jeu. */
  set(balance: number, operation: WalletOperation = {}): WalletResult {
    if (!isAmount(balance) || balance < 0) {
      return this.fail("invalid-amount", "Le solde doit être un entier positif ou nul.");
    }
    return this.apply("set", balance - this.balance, operation);
  }

  /**
   * Remet le portefeuille à neuf : solde de départ et historique vide (outils de test).
   * L'opération est annoncée sur le bus mais n'apparaît pas dans l'historique.
   */
  reset(operation: WalletOperation = {}): WalletResult {
    const previous = this.balance;
    const next = this.document.defaults();
    const transaction: WalletTransaction = {
      id: createId("txn"),
      kind: "set",
      amount: next.balance - previous,
      balance: next.balance,
      reason: operation.reason ?? "Réinitialisation du portefeuille",
      source: operation.source ?? "system",
      at: Date.now(),
    };
    this.store.setState(next, true);
    this.deps.storage.writeDocument(this.document, next);
    this.deps.events.emit("wallet:changed", { balance: next.balance, previous, transaction });
    return { ok: true, balance: next.balance, transaction };
  }

  private validate(amount: number): WalletResult | null {
    if (!isAmount(amount) || amount <= 0) {
      return this.fail("invalid-amount", "Le montant doit être un entier strictement positif.");
    }
    return null;
  }

  private fail(error: WalletErrorCode, message: string): WalletResult {
    return { ok: false, balance: this.balance, error, message };
  }

  private apply(kind: WalletTransactionKind, delta: number, operation: WalletOperation): WalletResult {
    const previous = this.balance;
    const balance = previous + delta;
    const transaction: WalletTransaction = {
      id: createId("txn"),
      kind,
      amount: delta,
      balance,
      reason: operation.reason?.trim() || (kind === "credit" ? "Crédit" : kind === "debit" ? "Débit" : "Ajustement du solde"),
      source: operation.source ?? "system",
      at: Date.now(),
    };
    const next: WalletState = {
      balance,
      transactions: [transaction, ...this.transactions].slice(0, WALLET_HISTORY_LIMIT),
    };
    this.store.setState(next, true);
    this.deps.storage.writeDocument(this.document, next);
    this.deps.events.emit("wallet:changed", { balance, previous, transaction });
    return { ok: true, balance, transaction };
  }
}
