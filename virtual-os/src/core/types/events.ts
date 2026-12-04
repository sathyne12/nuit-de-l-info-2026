import type { GameToOSEventMap, TabletState } from "./bridge";
import type { OSMode } from "./common";
import type { MissionPriority, MissionStatus } from "./missions";
import type { SettingKey } from "./settings";
import type { InventoryChange, InventoryEntry, ItemEffect } from "./inventory";
import type { WalletTransaction } from "./wallet";

type GameForwardedEvents = {
  [K in keyof GameToOSEventMap as `game:${K & string}`]: GameToOSEventMap[K];
};

/**
 * Carte des événements du bus système.
 *
 * Les applications peuvent l'étendre par augmentation de module :
 * ```ts
 * declare module "@/core/types/events" {
 *   interface OSEventMap { "example:ping": { value: number } }
 * }
 * export {};
 * ```
 */
export interface OSEventMap extends GameForwardedEvents {
  "system:ready": { mode: OSMode };
  "system:viewport-changed": { width: number; height: number; breakpoint: string };
  "system:settings-changed": { key: SettingKey; value: unknown };
  "system:app-crashed": { appId: string; windowId: string; error: string };
  "system:layout-reset": undefined;
  "app:opened": { appId: string; windowId: string };
  "app:closed": { appId: string; windowId: string };
  "window:focused": { windowId: string | null };
  "notification:created": { id: string; source: string };
  "game:connected": { kind: string };
  "game:disconnected": { kind: string };
  "tablet:state-changed": { state: TabletState; previous: TabletState };
  /** Le solde du portefeuille a changé (crédit, débit ou ajustement). */
  "wallet:changed": { balance: number; previous: number; transaction: WalletTransaction };
  /** L'inventaire a changé (ajout, retrait, consommation). */
  "inventory:changed": { entries: InventoryEntry[]; change: InventoryChange };
  /** Un objet a été utilisé : les besoins vitaux appliquent `effects`. */
  "inventory:used": { itemId: string; actionId: string; effects: ItemEffect[]; message: string; source: string };
  /** Événement d'exemple utilisé par l'application Example. */
  "custom:event": { value: number; from?: string };
  /** Événements du moteur de missions du camp. */
  "missions:status-changed": {
    missionId: string;
    occurrenceId: string;
    status: MissionStatus;
    simulationDay: number;
  };
  "missions:completed": {
    missionId: string;
    occurrenceId: string;
    simulationDay: number;
  };
  "missions:anomaly-reported": {
    missionId: string;
    occurrenceId: string;
    anomalyId: string;
    severity: MissionPriority;
    title: string;
  };
  "missions:anomaly-resolved": {
    missionId: string;
    occurrenceId: string;
    anomalyId: string;
  };
  "missions:day-changed": {
    simulationDay: number;
    previousDay: number;
  };
  "missions:state-updated": {
    simulationDay: number;
    updatedAt: number;
  };
}

export type OSEventType = keyof OSEventMap;
