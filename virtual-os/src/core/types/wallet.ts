/**
 * Portefeuille du joueur : un solde unique, partagé par l'OS, ses applications et le jeu.
 * Les montants sont des entiers (unités de la monnaie du jeu) pour éviter les erreurs d'arrondi.
 */

export type WalletTransactionKind = "credit" | "debit" | "set";

export interface WalletTransaction {
  id: string;
  kind: WalletTransactionKind;
  /** Variation signée du solde (positive pour un crédit, négative pour un débit). */
  amount: number;
  /** Solde après l'opération. */
  balance: number;
  /** Motif lisible ("Mission terminée", "Achat : ration"…). */
  reason: string;
  /** Qui a fait l'opération : id d'application, `widget:<id>`, `game` ou `system`. */
  source: string;
  at: number;
}

export type WalletErrorCode = "insufficient-funds" | "invalid-amount";

export type WalletResult =
  | { ok: true; balance: number; transaction: WalletTransaction }
  | { ok: false; balance: number; error: WalletErrorCode; message: string };

export interface WalletCurrency {
  /** Nom au pluriel, en minuscules ("euros"). */
  name: string;
  /** Symbole court affiché après le montant ("€"). */
  symbol: string;
}

/** Demande de crédit ou de débit envoyée par le jeu. `requestId` est renvoyé dans `wallet:result`. */
export interface WalletGameRequest {
  amount: number;
  reason?: string;
  requestId?: string;
}
