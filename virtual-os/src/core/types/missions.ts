import type { IconComponent } from "./common";

/** Identifiant d'une catégorie de missions (extensible par configuration). */
export type MissionCategoryId =
  | "survival"
  | "health"
  | "energy"
  | "robots"
  | "camp"
  | "science"
  | "maintenance"
  | (string & {});

/** Niveau de priorité opérationnelle. */
export type MissionPriority = "critical" | "high" | "normal" | "low";

/** Fréquence d'exécution prise en charge par le moteur. */
export type MissionFrequency = "daily" | "weekly" | "monthly" | "once" | "conditional";

/** Statut d'exécution d'une occurrence de mission. */
export type MissionStatus = "todo" | "in_progress" | "completed" | "waiting" | "blocked" | "anomaly";

/** Résultat d'une vérification ou validation par le scientifique. */
export type MissionVerificationResult = "nominal" | "warning" | "critical" | null;

/** Définition centralisée d'une catégorie de missions. */
export interface MissionCategoryDefinition {
  id: MissionCategoryId;
  label: string;
  description: string;
  icon: IconComponent;
  /** Couleur CSS basée sur les tokens du thème (ex. `var(--os-danger)`). */
  color: string;
  order: number;
  enabled?: boolean;
}

/** Définition purement déclarative d'une mission (sans état d'exécution). */
export interface MissionDefinition {
  id: string;
  title: string;
  description: string;
  category: MissionCategoryId;
  priority: MissionPriority;
  frequency: MissionFrequency;
  /** Durée estimée en minutes. */
  estimatedDuration: number;
  /** Étapes détaillées de la procédure à suivre. */
  instructions: string[];
  required: boolean;
  enabled: boolean;
  order: number;
  /** Conditions particulières d'exécution ou contraintes opérationnelles. */
  conditions?: string;
  /** Exige une double confirmation avant validation finale. */
  requiresDoubleValidation?: boolean;
  /** Libellé affiché pour la confirmation supplémentaire. */
  doubleValidationPrompt?: string;
  /** Jour du cycle hebdomadaire (1 à 7) pour les missions hebdomadaires. */
  weeklyDay?: number;
  /** Jour du cycle mensuel (1 à 30) pour les missions mensuelles. */
  monthlyDay?: number;
  /** Identifiant de condition déclenchant une mission conditionnelle. */
  conditionTrigger?: string;
  /** Indique un bilan de santé alimentant l'historique médical du scientifique. */
  isHealthCheck?: boolean;
  tags?: string[];
}

/** Anomalie signalée lors de l'exécution d'une mission. */
export interface MissionAnomaly {
  id: string;
  missionId: string;
  occurrenceId: string;
  title: string;
  description: string;
  severity: MissionPriority;
  reportedAt: number;
  simulationDay: number;
  resolved: boolean;
  resolvedAt: number | null;
  resolutionNote?: string;
}

/** Occurrence d'exécution d'une mission pour une journée ou un cycle donné. */
export interface MissionOccurrence {
  occurrenceId: string;
  missionId: string;
  simulationDay: number;
  dateKey: string;
  status: MissionStatus;
  checkedSteps: number[];
  startedAt: number | null;
  completedAt: number | null;
  updatedAt: number;
  verificationResult: MissionVerificationResult;
  comment: string;
  doubleValidated: boolean;
  anomalies: MissionAnomaly[];
  /** Relevés saisis manuellement par le scientifique (sans capteurs simulés). */
  metricsNote: string;
  /** Instantané conservé si la définition est modifiée ou désactivée ultérieurement. */
  snapshotTitle: string;
  snapshotCategory: MissionCategoryId;
  snapshotPriority: MissionPriority;
}

export type MissionHistoryAction =
  | "started"
  | "completed"
  | "blocked"
  | "waiting"
  | "anomaly"
  | "resolved_anomaly"
  | "reopened"
  | "day_changed";

/** Entrée persistée du journal d'activité et des bilans. */
export interface MissionHistoryEntry {
  id: string;
  occurrenceId: string;
  missionId: string;
  missionTitle: string;
  category: MissionCategoryId;
  priority: MissionPriority;
  simulationDay: number;
  dateKey: string;
  action: MissionHistoryAction;
  statusAfter: MissionStatus;
  timestamp: number;
  verificationResult: MissionVerificationResult;
  comment?: string;
  anomalyTitle?: string;
  metricsNote?: string;
  isHealthCheck?: boolean;
}

/** État du calendrier interne de simulation du camp. */
export interface MissionSimulationState {
  simulationDay: number;
  /** Date ISO YYYY-MM-DD correspondant au Jour 1 de la simulation. */
  baseDateIso: string;
  /** Dernier jour réel YYYY-MM-DD synchronisé (uniquement si horloge jeu absente). */
  lastRealDayKey: string;
  /** Source active de l'horloge : interne par défaut, ou pilotée par le GameBridge. */
  timeSource: "simulation" | "game-bridge";
  /** Conditions actives dans le camp (ex. `storm_alert`, `power_drop`). */
  activeConditions: string[];
}

/** Document persisté dans StorageService pour le moteur de missions. */
export interface MissionPersistedState {
  version: 1;
  simulation: MissionSimulationState;
  occurrences: Record<string, MissionOccurrence>;
  history: MissionHistoryEntry[];
  completedOnceIds: string[];
}

/** Vue enrichie associant une définition (ou son instantané) à son occurrence active. */
export interface MissionViewItem {
  definition: MissionDefinition;
  occurrence: MissionOccurrence;
  category: MissionCategoryDefinition;
  isCarriedOver: boolean;
  unresolvedAnomaliesCount: number;
}

/** Statistiques agrégées de progression quotidienne. */
export interface MissionProgressStats {
  total: number;
  completed: number;
  remaining: number;
  inProgress: number;
  todo: number;
  waiting: number;
  blocked: number;
  criticalTotal: number;
  criticalRemaining: number;
  anomaliesCount: number;
  unresolvedAnomaliesCount: number;
  completionRate: number;
  estimatedMinutesRemaining: number;
  requiredTotal: number;
  requiredCompleted: number;
}

/** Statistiques agrégées pour une catégorie donnée. */
export interface MissionCategoryStats {
  category: MissionCategoryDefinition;
  total: number;
  completed: number;
  inProgress: number;
  anomalies: number;
  criticalRemaining: number;
}

export interface MissionFilterOptions {
  category?: MissionCategoryId | "all";
  priority?: MissionPriority | "all";
  status?: MissionStatus | "all";
  search?: string;
  includeCompleted?: boolean;
}
