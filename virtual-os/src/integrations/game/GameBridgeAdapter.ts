import { BaseGameBridge } from "@/core/bridge";
import type {
  GameEventType,
  GameToOSEventMap,
  OSMessageType,
  OSToGameEventMap,
  PlayerSnapshot,
  TabletState,
  Unsubscribe,
} from "@/core/types";

export type PlayerProvider = () => PlayerSnapshot | null | Promise<PlayerSnapshot | null>;

/**
 * Façade côté jeu : ce que le code Babylon.js utilisera pour piloter l'OS.
 * ```ts
 * const bridge = new GameBridgeAdapter();
 * bridge.host.setPlayerProvider(() => ({ id, name, data }));
 * bridge.host.on("tablet:request", ({ state }) => tablet.animateTo(state));
 * bridge.host.setTabletState("OPENING");
 * bridge.host.emit("notification", { title: "…" });
 * ```
 */
export interface GameHost {
  /** jeu → OS */
  emit<K extends GameEventType>(type: K, payload: GameToOSEventMap[K]): void;
  /** Écoute les messages OS → jeu. */
  on<K extends OSMessageType>(type: K, handler: (payload: OSToGameEventMap[K]) => void): Unsubscribe;
  onAny(handler: (type: OSMessageType, payload: OSToGameEventMap[OSMessageType]) => void): Unsubscribe;
  setTabletState(state: TabletState): void;
  setPlayerProvider(provider: PlayerProvider): void;
}

export interface GameBridgeAdapterOptions {
  initialTabletState?: TabletState;
  playerProvider?: PlayerProvider;
}

/** Implémentation destinée à l'intégration dans le jeu (aucune dépendance à Babylon.js). */
export class GameBridgeAdapter extends BaseGameBridge {
  readonly kind = "game";
  private playerProvider: PlayerProvider | null;
  readonly host: GameHost;

  constructor(options: GameBridgeAdapterOptions = {}) {
    super(options.initialTabletState ?? "CLOSED");
    this.playerProvider = options.playerProvider ?? null;
    this.host = {
      emit: (type, payload) => this.receive(type, payload),
      on: (type, handler) => this.outgoing.on(type, handler),
      onAny: (handler) => this.outgoing.onAny(handler),
      setTabletState: (state) => this.receive("tablet:state", { state }),
      setPlayerProvider: (provider) => {
        this.playerProvider = provider;
      },
    };
  }

  async getPlayer(): Promise<PlayerSnapshot | null> {
    return this.playerProvider ? await this.playerProvider() : null;
  }
}
