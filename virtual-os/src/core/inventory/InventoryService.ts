import { createStore, type StoreApi } from "zustand/vanilla";
import { STORAGE_KEYS } from "@/config/defaults";
import { DEFAULT_MAX_STACK, INVENTORY_INITIAL, ITEM_CATALOG, PLACE_LABELS } from "@/config/items";
import type { EventBus } from "@/core/events";
import type { DocumentSpec, StorageService } from "@/core/storage";
import type {
  InventoryChange,
  InventoryChangeKind,
  InventoryEntry,
  InventoryErrorCode,
  InventoryResult,
  InventoryUseResult,
  ItemDefinition,
  OSEventMap,
} from "@/core/types";

export interface InventoryState {
  /** Objets possédés, dans l'ordre d'acquisition. */
  entries: InventoryEntry[];
  /** Objets déclarés à la volée (par le jeu), en plus du catalogue. */
  custom: ItemDefinition[];
}

export interface InventoryOperation {
  reason?: string;
  source?: string;
}

export interface InventoryServiceDeps {
  storage: StorageService;
  events: EventBus<OSEventMap>;
  catalog?: ItemDefinition[];
  initial?: Array<{ itemId: string; quantity: number }>;
}

const isQuantity = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0;

/** Vérifie qu'une définition reçue (du jeu, par exemple) est exploitable. */
function isDefinition(value: unknown): value is ItemDefinition {
  const item = value as Partial<ItemDefinition> | null;
  return Boolean(item && typeof item.id === "string" && item.id && typeof item.name === "string" && item.name);
}

/**
 * Inventaire unique du joueur. Toute modification passe par `add`, `remove`, `use` ou `set` :
 * les quantités restent entre 0 et la taille de pile, chaque changement est sauvegardé
 * immédiatement et annoncé sur le bus (`inventory:changed`, et `inventory:used` pour une action).
 */
export class InventoryService {
  readonly store: StoreApi<InventoryState>;
  /** Lieux où se trouve le joueur, signalés par le jeu (ex. `water` au bord de l'oasis). Non sauvegardés. */
  readonly places: StoreApi<{ list: string[] }> = createStore(() => ({ list: [] as string[] }));
  private readonly catalog: Map<string, ItemDefinition>;
  private readonly document: DocumentSpec<InventoryState>;

  constructor(private readonly deps: InventoryServiceDeps) {
    this.catalog = new Map((deps.catalog ?? ITEM_CATALOG).map((item) => [item.id, item]));
    const initial = deps.initial ?? INVENTORY_INITIAL;
    this.document = {
      key: STORAGE_KEYS.inventory,
      version: 1,
      defaults: () => ({
        entries: initial.filter((entry) => isQuantity(entry.quantity)).map((entry) => ({ ...entry, acquiredAt: Date.now() })),
        custom: [],
      }),
      merge: (defaults, stored) => {
        const data = stored as Partial<InventoryState> | null;
        if (!data || !Array.isArray(data.entries)) return defaults;
        return {
          entries: data.entries.filter((entry) => entry && typeof entry.itemId === "string" && isQuantity(entry.quantity)),
          custom: Array.isArray(data.custom) ? data.custom.filter(isDefinition) : [],
        };
      },
    };
    this.store = createStore<InventoryState>(() => this.document.defaults());
  }

  load(): void {
    this.store.setState(this.deps.storage.readDocument(this.document), true);
  }

  get entries(): InventoryEntry[] {
    return this.store.getState().entries;
  }

  /** Définition d'un objet (catalogue ou objet déclaré par le jeu). */
  definition(itemId: string): ItemDefinition | undefined {
    return this.store.getState().custom.find((item) => item.id === itemId) ?? this.catalog.get(itemId);
  }

  /** Tous les objets connus : catalogue puis objets déclarés. */
  definitions(): ItemDefinition[] {
    const custom = this.store.getState().custom;
    return [...[...this.catalog.values()].filter((item) => !custom.some((c) => c.id === item.id)), ...custom];
  }

  count(itemId: string): number {
    return this.entries.find((entry) => entry.itemId === itemId)?.quantity ?? 0;
  }

  has(itemId: string, quantity = 1): boolean {
    return this.count(itemId) >= quantity;
  }

  /** Déclare (ou remplace) un objet absent du catalogue. Réservé au système et au jeu. */
  define(item: ItemDefinition): boolean {
    if (!isDefinition(item)) return false;
    const state = this.store.getState();
    const next: InventoryState = { ...state, custom: [...state.custom.filter((c) => c.id !== item.id), item] };
    this.commit(next);
    return true;
  }

  add(itemId: string, quantity = 1, operation: InventoryOperation = {}): InventoryResult {
    const item = this.definition(itemId);
    if (!item) return this.fail(itemId, "unknown-item", `Objet inconnu : ${itemId}.`);
    if (!isQuantity(quantity)) return this.fail(itemId, "invalid-quantity", "La quantité doit être un entier strictement positif.");
    const current = this.count(itemId);
    const max = item.maxStack ?? DEFAULT_MAX_STACK;
    if (current + quantity > max) {
      return this.fail(itemId, "stack-full", `${item.name} : ${max} au maximum, vous en avez déjà ${current}.`);
    }
    return this.apply("add", itemId, quantity, operation.reason ?? `${item.name} obtenu`, operation.source);
  }

  remove(itemId: string, quantity = 1, operation: InventoryOperation = {}): InventoryResult {
    const item = this.definition(itemId);
    if (!item) return this.fail(itemId, "unknown-item", `Objet inconnu : ${itemId}.`);
    if (!isQuantity(quantity)) return this.fail(itemId, "invalid-quantity", "La quantité doit être un entier strictement positif.");
    if (this.count(itemId) < quantity) {
      return this.fail(itemId, "not-enough", `Pas assez de ${item.name} : ${this.count(itemId)} disponible(s).`);
    }
    return this.apply("remove", itemId, -quantity, operation.reason ?? `${item.name} retiré`, operation.source);
  }

  /** Fixe une quantité (chargement d'une sauvegarde du jeu). 0 retire l'objet. */
  set(itemId: string, quantity: number, operation: InventoryOperation = {}): InventoryResult {
    const item = this.definition(itemId);
    if (!item) return this.fail(itemId, "unknown-item", `Objet inconnu : ${itemId}.`);
    if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > (item.maxStack ?? DEFAULT_MAX_STACK)) {
      return this.fail(itemId, "invalid-quantity", "Quantité invalide.");
    }
    return this.apply("set", itemId, quantity - this.count(itemId), operation.reason ?? `${item.name} : quantité fixée`, operation.source);
  }

  /**
   * Utilise un objet : vérifie les prérequis, consomme ce qu'il faut et renvoie les effets.
   * Les effets sont annoncés sur le bus (`inventory:used`) ; les besoins vitaux s'y abonnent.
   */
  use(itemId: string, actionId?: string, operation: InventoryOperation = {}): InventoryUseResult {
    const item = this.definition(itemId);
    const quantity = this.count(itemId);
    if (!item) return { ok: false, quantity, error: "unknown-item", message: `Objet inconnu : ${itemId}.` };
    if (quantity < 1) return { ok: false, quantity, error: "not-enough", message: `Vous n'avez pas de ${item.name}.` };
    const action = actionId ? item.actions?.find((a) => a.id === actionId) : item.actions?.[0];
    if (!action) return { ok: false, quantity, error: "unknown-action", message: `${item.name} ne s'utilise pas ainsi.` };

    const missing = this.missingFor(item, actionId ?? action.id);
    if (missing.length > 0) {
      return { ok: false, quantity, error: "missing-requirement", message: `Il vous faut : ${missing.join(", ")}.` };
    }

    const source = operation.source ?? "system";
    const reason = operation.reason ?? `${item.name} : ${action.label.toLowerCase()}`;
    const consumes = action.consumes ?? 0;
    if (consumes > 0) this.apply("use", item.id, -consumes, reason, source);
    for (const used of action.uses ?? []) this.apply("use", used.itemId, -used.quantity, reason, source);

    const effects = action.effects ?? [];
    const message = action.message ?? `${item.name} : ${action.label}.`;
    this.deps.events.emit("inventory:used", { itemId: item.id, actionId: action.id, effects, message, source });
    return { ok: true, quantity: this.count(item.id), item, action, effects, message };
  }

  /** Met à jour les lieux où se trouve le joueur (voir `ItemAction.place`). */
  setPlaces(list: string[]): void {
    const current = this.places.getState().list;
    if (list.length === current.length && list.every((place) => current.includes(place))) return;
    this.places.setState({ list: [...list] }, true);
  }

  isAt(place: string): boolean {
    return this.places.getState().list.includes(place);
  }

  /** Noms des objets manquants pour une action (vide si tout est là), et le lieu requis si le joueur n'y est pas. */
  missingFor(item: ItemDefinition, actionId: string): string[] {
    const action = item.actions?.find((a) => a.id === actionId);
    if (!action) return [];
    const missing: string[] = [];
    if ((action.consumes ?? 0) > this.count(item.id)) missing.push(item.name);
    if (action.place && !this.isAt(action.place)) missing.push(PLACE_LABELS[action.place] ?? action.place);
    for (const id of action.requires ?? []) if (!this.has(id)) missing.push(this.definition(id)?.name ?? id);
    for (const used of action.uses ?? []) {
      if (!this.has(used.itemId, used.quantity)) {
        const name = this.definition(used.itemId)?.name ?? used.itemId;
        missing.push(used.quantity > 1 ? `${used.quantity} × ${name}` : name);
      }
    }
    return missing;
  }

  /** Remet le sac de départ (outils de test). */
  reset(operation: InventoryOperation = {}): void {
    const next = this.document.defaults();
    this.commit(next);
    const change: InventoryChange = {
      kind: "set",
      itemId: "*",
      delta: 0,
      quantity: 0,
      reason: operation.reason ?? "Inventaire réinitialisé",
      source: operation.source ?? "system",
      at: Date.now(),
    };
    this.deps.events.emit("inventory:changed", { entries: next.entries, change });
  }

  private fail(itemId: string, error: InventoryErrorCode, message: string): InventoryResult {
    return { ok: false, quantity: this.count(itemId), error, message };
  }

  private apply(kind: InventoryChangeKind, itemId: string, delta: number, reason: string, source = "system"): InventoryResult {
    const state = this.store.getState();
    const current = this.count(itemId);
    const quantity = Math.max(0, current + delta);
    let entries: InventoryEntry[];
    if (quantity === 0) entries = state.entries.filter((entry) => entry.itemId !== itemId);
    else if (current === 0) entries = [...state.entries, { itemId, quantity, acquiredAt: Date.now() }];
    else entries = state.entries.map((entry) => (entry.itemId === itemId ? { ...entry, quantity } : entry));
    const change: InventoryChange = { kind, itemId, delta: quantity - current, quantity, reason, source, at: Date.now() };
    this.commit({ ...state, entries });
    this.deps.events.emit("inventory:changed", { entries, change });
    return { ok: true, quantity, change };
  }

  private commit(next: InventoryState): void {
    this.store.setState(next, true);
    this.deps.storage.writeDocument(this.document, next);
  }
}
