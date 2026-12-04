export type MissionWidgetViewMode = "grouped" | "list";

export type MissionWidgetConfig = {
  viewMode: MissionWidgetViewMode;
  showCompleted: boolean;
  notifyOnAnomaly: boolean;
  showSimulationBar: boolean;
};
