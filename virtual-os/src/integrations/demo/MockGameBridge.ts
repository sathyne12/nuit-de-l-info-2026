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

export interface SentMessage {
  type: OSMessageType;
  payload: OSToGameEventMap[OSMessageType];
  at: number;
}

export interface MockGameBridgeOptions {
  player?: PlayerSnapshot;
  initialTabletState?: TabletState;
  /** Latence simulée de getPlayer() (ms). */
  latency?: number;
  /** Simule automatiquement les transitions OPENING → FULLSCREEN, CLOSING → CLOSED. */
  autoTransitions?: boolean;
}

export const MOCK_PLAYER: PlayerSnapshot = {
  id: "player_demo",
  name: "Joueur de test",
  data: { level: 1, health: 100 },
};

/**
 * GameBridge simulé pour le mode DEMO : données fictives, journal des messages
 * envoyés par l'OS et API `simulate()` pour injecter des événements de jeu.
 */
export class MockGameBridge extends BaseGameBridge {
  readonly kind = "mock";
  private player: PlayerSnapshot;
  private readonly log: SentMessage[] = [];
  private readonly sentListeners = new Set<(message: SentMessage) => void>();

  constructor(private readonly options: MockGameBridgeOptions = {}) {
    super(options.initialTabletState ?? "FULLSCREEN");
    this.player = options.player ?? MOCK_PLAYER;
  }

  override send<K extends OSMessageType>(type: K, payload: OSToGameEventMap[K]): void {
    super.send(type, payload);
    const message: SentMessage = { type, payload, at: Date.now() };
    this.log.push(message);
    if (this.log.length > 200) this.log.shift();
    this.sentListeners.forEach((listener) => listener(message));
    // Le "jeu" simulé obéit aux demandes de la tablette.
    if (type === "tablet:request") this.setTabletState((payload as OSToGameEventMap["tablet:request"]).state);
  }

  async getPlayer(): Promise<PlayerSnapshot | null> {
    const latency = this.options.latency ?? 120;
    await new Promise((resolve) => setTimeout(resolve, latency));
    return this.player;
  }

  /** Injecte un événement comme s'il provenait du jeu. */
  simulate<K extends GameEventType>(type: K, payload: GameToOSEventMap[K]): void {
    if (type === "player:updated") this.player = payload as PlayerSnapshot;
    this.receive(type, payload);
  }

  setTabletState(state: TabletState): void {
    this.receive("tablet:state", { state });
    if (this.options.autoTransitions === false) return;
    if (state === "OPENING") setTimeout(() => this.receive("tablet:state", { state: "FULLSCREEN" }), 350);
    if (state === "CLOSING") setTimeout(() => this.receive("tablet:state", { state: "CLOSED" }), 350);
  }

  getSentMessages(): readonly SentMessage[] {
    return this.log;
  }

  onSent(listener: (message: SentMessage) => void): Unsubscribe {
    this.sentListeners.add(listener);
    return () => {
      this.sentListeners.delete(listener);
    };
  }
}
