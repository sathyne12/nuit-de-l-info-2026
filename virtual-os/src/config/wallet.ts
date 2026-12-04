import type { WalletCurrency } from "@/core/types";

/** Monnaie du jeu. Modifier ici pour changer le nom ou le symbole partout. */
export const WALLET_CURRENCY: WalletCurrency = { name: "euros", symbol: "€" };

/** Solde d'un portefeuille neuf. */
export const WALLET_INITIAL_BALANCE = 500;

/** Nombre d'opérations conservées dans l'historique (les plus anciennes sont oubliées). */
export const WALLET_HISTORY_LIMIT = 200;
