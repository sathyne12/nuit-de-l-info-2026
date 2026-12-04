import { createStore, type StoreApi } from "zustand/vanilla";
import type { TabletState } from "@/core/types";
import { createViewport, type ViewportState } from "./layout";

export interface DisplayStoreState {
  viewport: ViewportState;
  tabletState: TabletState;
}

/**
 * Dimensions du conteneur et état de la tablette.
 * Le cycle de vie des applications ne dépend jamais de cet état :
 * l'OS reste monté quel que soit l'affichage.
 */
export class DisplayService {
  readonly store: StoreApi<DisplayStoreState>;

  constructor(initialTabletState: TabletState) {
    this.store = createStore<DisplayStoreState>(() => ({
      viewport: createViewport(1280, 800),
      tabletState: initialTabletState,
    }));
  }

  get viewport(): ViewportState {
    return this.store.getState().viewport;
  }

  get tabletState(): TabletState {
    return this.store.getState().tabletState;
  }

  /** Retourne true si les dimensions ont changé. */
  setViewport(width: number, height: number, scale = 1): boolean {
    const current = this.viewport;
    const w = Math.round(width);
    const h = Math.round(height);
    if (current.width === w && current.height === h && Math.abs(current.scale - scale) < 0.001) return false;
    this.store.setState({ viewport: createViewport(w, h, scale) });
    return true;
  }

  setTabletState(state: TabletState): TabletState {
    const previous = this.tabletState;
    if (previous !== state) this.store.setState({ tabletState: state });
    return previous;
  }

  /** La tablette est-elle visible par le joueur ? */
  isVisible(): boolean {
    const state = this.tabletState;
    return state === "FULLSCREEN" || state === "TABLET_3D";
  }
}
