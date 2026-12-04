/**
 * Point d'entrée "bibliothèque" (npm run build:lib).
 * ```tsx
 * import { VirtualOS, GameBridgeAdapter } from "virtual-os";
 * import "virtual-os/style.css";
 * ```
 */
export { VirtualOS } from "./VirtualOS";
export type { VirtualOSProps } from "./VirtualOS";
export { createKernel, Kernel } from "./core/kernel";
export type { KernelOptions } from "./core/kernel";
export { BaseGameBridge } from "./core/bridge";
export { MockGameBridge } from "./integrations/demo/MockGameBridge";
export { GameBridgeAdapter, createGameBridge } from "./integrations/game/createGameOS";
export type { GameBridgeAdapterOptions, GameHost, PlayerProvider } from "./integrations/game/createGameOS";
export { LocalStorageDriver, MemoryStorageDriver } from "./core/storage";
export type { StorageDriver } from "./core/storage";
export { DEFAULT_IDENTITY } from "./config/identity";
export type { OSIdentity } from "./config/identity";
export { applications } from "./applications";
export { widgets } from "./widgets";
export * from "./sdk";
