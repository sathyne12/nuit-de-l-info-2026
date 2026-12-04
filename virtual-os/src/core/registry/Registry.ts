import { createStore, type StoreApi } from "zustand/vanilla";
import type { OSMode } from "@/core/types";

interface Entry {
  id: string;
  modes: OSMode[] | null;
}

/**
 * Registre générique (applications, widgets).
 * Le store expose une liste immuable pour que l'UI se mette à jour
 * automatiquement quand une entrée est ajoutée à chaud.
 */
export class Registry<Input extends { id: string }, Def extends Entry> {
  private readonly entries = new Map<string, Def>();
  readonly store: StoreApi<{ items: Def[] }>;

  constructor(
    private readonly label: string,
    private readonly normalize: (input: Input) => Def,
  ) {
    this.store = createStore(() => ({ items: [] as Def[] }));
  }

  register(...inputs: Input[]): void {
    for (const input of inputs) {
      try {
        const def = this.normalize(input);
        if (this.entries.has(def.id)) console.warn(`[${this.label}] "${def.id}" est déjà enregistré : remplacé.`);
        this.entries.set(def.id, def);
      } catch (error) {
        console.error(error);
      }
    }
    this.commit();
  }

  unregister(id: string): void {
    if (this.entries.delete(id)) this.commit();
  }

  get(id: string): Def | undefined {
    return this.entries.get(id);
  }

  has(id: string): boolean {
    return this.entries.has(id);
  }

  /** Entrées disponibles dans un mode donné. */
  list(mode?: OSMode): Def[] {
    const items = this.store.getState().items;
    return mode ? items.filter((def) => isAvailableIn(def, mode)) : items;
  }

  isAvailable(id: string, mode: OSMode): boolean {
    const def = this.entries.get(id);
    return Boolean(def && isAvailableIn(def, mode));
  }

  private commit() {
    this.store.setState({ items: [...this.entries.values()] });
  }
}

export function isAvailableIn(def: Entry, mode: OSMode): boolean {
  return !def.modes || def.modes.includes(mode);
}
