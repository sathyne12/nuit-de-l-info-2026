import type { JsonValue, Unsubscribe } from "./common";
import type { NotificationType } from "./notification";
import type { InventoryChange, InventoryEntry, InventoryErrorCode, ItemDefinition, ItemEffect } from "./inventory";
import type { WalletErrorCode, WalletGameRequest, WalletTransaction } from "./wallet";

/** États de la tablette côté jeu. Le cycle de vie de l'OS est indépendant de cet état. */
export type TabletState = "CLOSED" | "OPENING" | "TABLET_3D" | "FULLSCREEN" | "CLOSING";
export const TABLET_STATES: readonly TabletState[] = ["CLOSED", "OPENING", "TABLET_3D", "FULLSCREEN", "CLOSING"];

export interface PlayerSnapshot {
  id: string;
  name: string;
  /** Données libres fournies par le jeu (définies ultérieurement). */
  data: Record<string, JsonValue>;
}

export interface GameNotificationPayload {
  title: string;
  message?: string;
  type?: NotificationType;
  duration?: number;
  persistent?: boolean;
}

/** Événements envoyés par le jeu vers l'OS. Extensible par augmentation de module. */
export interface GameToOSEventMap {
  "tablet:state": { state: TabletState };
  notification: GameNotificationPayload;
  "player:updated": PlayerSnapshot;
  "world:changed": { key: string; value: JsonValue };
  "device:message": { deviceId: string; channel: string; data: JsonValue };
  custom: { name: string; data: JsonValue };
  /** Ajoute de l'argent au portefeuille (récompense, vente…). */
  "wallet:credit": WalletGameRequest;
  /** Retire de l'argent ; refusé si le solde est insuffisant (voir `wallet:result`). */
  "wallet:debit": WalletGameRequest;
  /** Fixe le solde (chargement d'une sauvegarde du jeu). */
  "wallet:set": { balance: number; reason?: string; requestId?: string };
  /** Demande le solde actuel : l'OS répond par `wallet:changed`. */
  "wallet:sync": Record<string, never>;
  /** Ajoute un objet à l'inventaire (ramassé dans le monde, récompense…). Réponse : `inventory:result`. */
  "inventory:add": InventoryGameRequest;
  /** Retire un objet (donné, perdu, déposé dans le monde). Refusé s'il n'y en a pas assez. */
  "inventory:remove": InventoryGameRequest;
  /** Fixe la quantité d'un objet (chargement d'une sauvegarde du jeu). */
  "inventory:set": { itemId: string; quantity: number; reason?: string; requestId?: string };
  /** Utilise un objet comme si le joueur appuyait sur son bouton (boire, dormir…). */
  "inventory:use": { itemId: string; actionId?: string; requestId?: string };
  /** Déclare un objet absent du catalogue de l'OS. */
  "inventory:define": { item: ItemDefinition; requestId?: string };
  /** Demande le contenu de l'inventaire : l'OS répond par `inventory:changed`. */
  "inventory:sync": Record<string, never>;
}

/** Demande d'ajout ou de retrait d'objet envoyée par le jeu. `requestId` est renvoyé dans `inventory:result`. */
export interface InventoryGameRequest {
  itemId: string;
  /** Défaut : 1. */
  quantity?: number;
  reason?: string;
  requestId?: string;
}

/** Messages envoyés par l'OS vers le jeu. Extensible par augmentation de module. */
export interface OSToGameEventMap {
  /** L'OS demande au jeu de changer l'état de la tablette (ex. bouton "Ranger"). */
  "tablet:request": { state: TabletState };
  /** Notification à afficher dans le HUD du jeu lorsque la tablette n'est pas visible. */
  "notification:hud": { id: string; title: string; message: string; type: NotificationType };
  "app:opened": { appId: string; windowId: string };
  "app:closed": { appId: string; windowId: string };
  "device:command": { deviceId: string; command: string; args?: JsonValue };
  custom: { name: string; data: JsonValue };
  /** Solde du portefeuille : envoyé à la connexion, après chaque opération et sur `wallet:sync`. */
  "wallet:changed": { balance: number; transaction: WalletTransaction | null };
  /** Réponse à une demande `wallet:credit` / `wallet:debit` / `wallet:set` du jeu. */
  "wallet:result": {
    requestId: string | null;
    ok: boolean;
    balance: number;
    error?: WalletErrorCode;
    message?: string;
  };
  /** Contenu de l'inventaire : envoyé à la connexion, après chaque changement et sur `inventory:sync`. */
  "inventory:changed": { items: InventoryEntry[]; change: InventoryChange | null };
  /** Le joueur a utilisé un objet (depuis la tablette ou via `inventory:use`) : le jeu peut jouer l'animation. */
  "inventory:used": { itemId: string; actionId: string; effects: ItemEffect[]; message: string; source: string };
  /** Réponse à une demande `inventory:*` du jeu. */
  "inventory:result": {
    requestId: string | null;
    ok: boolean;
    itemId: string;
    quantity: number;
    error?: InventoryErrorCode;
    message?: string;
  };
}

export type GameEventType = keyof GameToOSEventMap;
export type OSMessageType = keyof OSToGameEventMap;

/**
 * Contrat de communication entre l'OS et son hôte (jeu Babylon.js ou simulateur).
 * L'OS ne dépend que de cette interface : changer d'implémentation ne modifie aucune application.
 */
export interface GameBridge {
  /** Identifiant de l'implémentation ("mock", "game"…). */
  readonly kind: string;
  readonly connected: boolean;
  connect(): Promise<void>;
  disconnect(): void;
  /** OS → jeu */
  send<K extends OSMessageType>(type: K, payload: OSToGameEventMap[K]): void;
  /** jeu → OS */
  on<K extends GameEventType>(type: K, handler: (payload: GameToOSEventMap[K]) => void): Unsubscribe;
  onAny(handler: (type: GameEventType, payload: GameToOSEventMap[GameEventType]) => void): Unsubscribe;
  getPlayer(): Promise<PlayerSnapshot | null>;
  getTabletState(): TabletState;
}
