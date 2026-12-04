import { EventBus } from "@/core/events";
import type {
  GameBridge,
  GameEventType,
  GameToOSEventMap,
  OSMessageType,
  OSToGameEventMap,
  PlayerSnapshot,
  TabletState,
  Unsubscribe,
} from "@/core/types";

/**
 * Socle commun des implémentations de GameBridge :
 * deux bus typés (entrant jeu → OS, sortant OS → jeu) et le suivi de l'état de la tablette.
 */
export abstract class BaseGameBridge implements GameBridge {
  abstract readonly kind: string;
  protected readonly incoming = new EventBus<GameToOSEventMap>();
  protected readonly outgoing = new EventBus<OSToGameEventMap>();
  protected tabletState: TabletState;
  private isConnected = false;

  constructor(initialTabletState: TabletState) {
    this.tabletState = initialTabletState;
  }

  get connected(): boolean {
    return this.isConnected;
  }

  async connect(): Promise<void> {
    this.isConnected = true;
  }

  disconnect(): void {
    this.isConnected = false;
  }

  send<K extends OSMessageType>(type: K, payload: OSToGameEventMap[K]): void {
    this.outgoing.emitDynamic(type, payload);
  }

  on<K extends GameEventType>(type: K, handler: (payload: GameToOSEventMap[K]) => void): Unsubscribe {
    return this.incoming.on(type, handler);
  }

  onAny(handler: (type: GameEventType, payload: GameToOSEventMap[GameEventType]) => void): Unsubscribe {
    return this.incoming.onAny(handler);
  }

  abstract getPlayer(): Promise<PlayerSnapshot | null>;

  getTabletState(): TabletState {
    return this.tabletState;
  }

  /** Injecte un événement provenant du jeu. */
  protected receive<K extends GameEventType>(type: K, payload: GameToOSEventMap[K]): void {
    if (type === "tablet:state") this.tabletState = (payload as GameToOSEventMap["tablet:state"]).state;
    this.incoming.emitDynamic(type, payload);
  }
}
