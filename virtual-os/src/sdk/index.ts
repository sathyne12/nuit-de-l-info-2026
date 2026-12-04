/**
 * SDK public de l'OS. Les applications et widgets n'importent QUE depuis ce module
 * (vérifié par un test d'architecture) — jamais depuis `@/core` ou les stores internes.
 */
export { defineApp, defineWidget } from "@/core/registry";
export { notify } from "@/core/notifications";
export { PermissionDeniedError } from "@/core/permissions";
export {
  useAppStorage,
  useEvent,
  useGameBridge,
  useInventory,
  useNotifications,
  useOS,
  useSetting,
  useSettings,
  useViewport,
  useWallet,
  useWidget,
  useWindow,
} from "./hooks";
export type { GameBridgeHandle, InventoryHandle, InventoryItem, NotificationsHandle, SettingsHandle, WalletHandle, WidgetHandle, WindowHandle } from "./hooks";
export type { AppInfo, OS, OSDevApi, OSInventoryApi, OSScope, OSWalletApi, SentGameMessage, WindowInfo } from "./types";
export { formatMoney } from "@/core/wallet";
export { WindowDragRegion } from "./WindowDragRegion";
export { useClock } from "@/hooks/useClock";
export { useMissions } from "@/hooks/useMissions";
export type { UseMissionsResult } from "@/hooks/useMissions";
export { useMissionCategories } from "@/hooks/useMissionCategories";
export type { UseMissionCategoriesResult } from "@/hooks/useMissionCategories";
export { useMissionProgress } from "@/hooks/useMissionProgress";
export { useMissionHistory } from "@/hooks/useMissionHistory";
export type { UseMissionHistoryFilters, UseMissionHistoryResult } from "@/hooks/useMissionHistory";
export { useMissionActions } from "@/hooks/useMissionActions";
export type { MissionActionFeedback, UseMissionActionsOptions, UseMissionActionsResult } from "@/hooks/useMissionActions";
export { useDailyMissions } from "@/hooks/useDailyMissions";
export type { UseDailyMissionsOptions, UseDailyMissionsResult } from "@/hooks/useDailyMissions";
export { useDailyChecklist } from "@/hooks/useDailyChecklist";
export { useVitalNeeds, VITAL_NEEDS_CONFIG, VITAL_NEED_IDS, statusOf } from "@/hooks/vitalNeeds";
export type { VitalNeedConfig, VitalNeedId, VitalNeedSnapshot, VitalNeedStatus, VitalNeedsAction, VitalNeedsState, VitalAlert } from "@/hooks/vitalNeeds";
export { VitalNeedBar } from "@/widgets/besoins-vitaux/VitalNeedBar";
export { useRecommendations, usePlayerProfile, recommend, NEED_RULES, ALERT_STATUSES } from "@/hooks/recommendations";
export type { Recommendation, NeedRule } from "@/hooks/recommendations";
export { DECATHLON_PRODUCTS, PRODUCT_NEED_LABEL, getDecathlonProduct } from "@/config/decathlon";
export type { Product, ProductNeed, Profile as PlayerProfile } from "@/config/decathlon";
export {
  FREQUENCY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  VERIFICATION_LABELS,
} from "@/hooks/missions/engine";
export { MISSION_CATEGORIES, getMissionCategories, getMissionCategory } from "@/config/missionCategories";
export { MISSIONS, getEnabledMissions, getMissionById, getNormalizedMissions } from "@/config/missions";
export { formatDate, formatRelative, formatTime } from "@/utils/time";

// Composants d'interface réutilisables par les applications.
export { AppIcon, Button, Card, Field, HeartLogo, IconButton, ITEM_ICONS, ItemIcon, SegmentedControl, Slider, Spinner, Switch, TextField } from "@/components/ui";
export { cn } from "@/utils/cn";
export { ACCENT_PRESETS } from "@/themes/accents";
export { WALLPAPERS } from "@/themes/wallpapers";
export type { Wallpaper } from "@/themes/wallpapers";

export type {
  AppManifest,
  AppProps,
  GameBridge,
  GameToOSEventMap,
  GridSize,
  IconComponent,
  JsonValue,
  MissionAnomaly,
  MissionCategoryDefinition,
  MissionCategoryId,
  MissionCategoryStats,
  MissionDefinition,
  MissionFilterOptions,
  MissionFrequency,
  MissionHistoryAction,
  MissionHistoryEntry,
  MissionOccurrence,
  MissionPriority,
  MissionProgressStats,
  MissionStatus,
  MissionVerificationResult,
  MissionViewItem,
  NotificationItem,
  NotificationType,
  NotifyInput,
  NotifyOptions,
  OSEventMap,
  OSMode,
  OSToGameEventMap,
  Permission,
  PlayerSnapshot,
  SystemSettings,
  TabletState,
  InventoryChange,
  InventoryEntry,
  InventoryErrorCode,
  InventoryResult,
  InventoryUseResult,
  ItemAction,
  ItemCategory,
  ItemDefinition,
  ItemEffect,
  WalletCurrency,
  WalletErrorCode,
  WalletResult,
  WalletTransaction,
  WidgetConfig,
  WidgetManifest,
  WindowOptions,
} from "@/core/types";
