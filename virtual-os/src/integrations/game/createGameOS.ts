import { GameBridgeAdapter, type GameBridgeAdapterOptions } from "./GameBridgeAdapter";

/**
 * Point de départ de l'intégration au jeu (Babylon.js) :
 * ```tsx
 * const bridge = createGameBridge({ playerProvider: () => player.snapshot() });
 * root.render(<VirtualOS mode="game" bridge={bridge} />);
 * bridge.host.on("tablet:request", ({ state }) => tablet.animateTo(state));
 * input.onKey("Tab", () => bridge.host.setTabletState("OPENING"));
 * ```
 */
export function createGameBridge(options: GameBridgeAdapterOptions = {}): GameBridgeAdapter {
  return new GameBridgeAdapter(options);
}

export { GameBridgeAdapter };
export type { GameBridgeAdapterOptions, GameHost, PlayerProvider } from "./GameBridgeAdapter";
