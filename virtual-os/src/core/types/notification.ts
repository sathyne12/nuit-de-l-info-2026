export type NotificationType = "info" | "success" | "warning" | "error";

export interface NotificationAction {
  label: string;
  onClick: () => void;
  /** Ferme la notification après le clic (défaut : true). */
  dismiss?: boolean;
}

export interface NotifyOptions {
  title?: string;
  message?: string;
  type?: NotificationType;
  /** Origine : "system", "game", un id d'application… */
  source?: string;
  /** Application émettrice (renseignée automatiquement par le SDK). */
  appId?: string;
  /** Durée d'affichage du toast en ms (défaut : 5000). */
  duration?: number;
  /** Le toast reste affiché jusqu'à fermeture manuelle. */
  persistent?: boolean;
  actions?: NotificationAction[];
  /** Clé de regroupement (par défaut : source). */
  group?: string;
  /** Désactive le son pour cette notification. */
  silent?: boolean;
}

export type NotifyInput = string | NotifyOptions;

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  source: string;
  appId: string | null;
  group: string;
  duration: number;
  persistent: boolean;
  actions: NotificationAction[];
  createdAt: number;
  read: boolean;
}
