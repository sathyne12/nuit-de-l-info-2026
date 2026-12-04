/**
 * Inventaire du joueur : des objets (définis dans un catalogue) et leurs quantités.
 * Partagé par l'OS, ses applications et le jeu 3D (GameBridge).
 */

export type ItemCategory = "food" | "water" | "gear" | "hygiene" | "care" | "misc";

/** Effet d'une action sur un besoin vital (`needId` : food, hydration, fatigue, temperature, mental, hygiene…). */
export interface ItemEffect {
  needId: string;
  /** Points ajoutés (ou retirés si négatif) à la jauge, sur 100. */
  amount: number;
}

/** Ce qu'on peut faire avec un objet : boire, manger, dormir… */
export interface ItemAction {
  id: string;
  /** Libellé du bouton ("Boire", "Dormir dans la tente"). */
  label: string;
  effects?: ItemEffect[];
  /** Quantité de l'objet consommée par l'action (0 ou absent : réutilisable). */
  consumes?: number;
  /** Objets à posséder pour agir (ex. un réchaud pour cuisiner). Ils ne sont pas consommés. */
  requires?: string[];
  /** Autres objets consommés par l'action (ex. une bouteille d'eau pour un repas lyophilisé). */
  uses?: Array<{ itemId: string; quantity: number }>;
  /** Phrase affichée après l'action ("Vous buvez une gorgée d'eau fraîche."). */
  message?: string;
  /**
   * Lieu où l'action est possible (ex. `water` : au bord d'un point d'eau). Le jeu signale les lieux
   * où se trouve le joueur avec `world:changed` `{ key: "player.places", value: ["water"] }`.
   */
  place?: string;
}

export interface ItemDefinition {
  id: string;
  name: string;
  description: string;
  /** Nom d'icône lucide (ex. "Droplets") ; icône par défaut si inconnue. */
  icon: string;
  /** Photo de l'objet (URL ou import d'image) ; remplace l'icône quand elle est fournie. */
  image?: string;
  category: ItemCategory;
  /** Quantité maximale d'un même objet (défaut : 99). */
  maxStack?: number;
  actions?: ItemAction[];
  /** Lien vers la fiche produit, si l'objet vient d'une boutique. */
  link?: string;
}

export interface InventoryEntry {
  itemId: string;
  quantity: number;
  /** Date du premier ajout (ms). */
  acquiredAt: number;
}

export type InventoryChangeKind = "add" | "remove" | "use" | "set";

/** Dernière modification de l'inventaire, transmise avec `inventory:changed`. */
export interface InventoryChange {
  kind: InventoryChangeKind;
  itemId: string;
  /** Variation signée de la quantité. */
  delta: number;
  quantity: number;
  reason: string;
  /** id d'application, `game` ou `system`. */
  source: string;
  at: number;
}

export type InventoryErrorCode =
  | "unknown-item"
  | "invalid-quantity"
  | "not-enough"
  | "stack-full"
  | "unknown-action"
  | "missing-requirement";

export type InventoryResult =
  | { ok: true; quantity: number; change: InventoryChange }
  | { ok: false; quantity: number; error: InventoryErrorCode; message: string };

/** Résultat d'une action (`use`) : les effets à appliquer aux besoins vitaux. */
export type InventoryUseResult =
  | { ok: true; quantity: number; item: ItemDefinition; action: ItemAction; effects: ItemEffect[]; message: string }
  | { ok: false; quantity: number; error: InventoryErrorCode; message: string };
