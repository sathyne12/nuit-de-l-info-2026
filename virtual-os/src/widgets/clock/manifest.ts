import { Clock } from "lucide-react";
import { defineWidget } from "@/sdk";
import ClockWidget from "./Widget";
import ClockSettings from "./Settings";
import type { ClockConfig } from "./types";

export default defineWidget<ClockConfig>({
  id: "clock",
  name: "Horloge",
  description: "Heure et date, analogique ou numérique",
  icon: Clock,
  component: ClockWidget,
  configComponent: ClockSettings,
  defaultSize: { columns: 2, rows: 1 },
  minSize: { columns: 2, rows: 1 },
  maxSize: { columns: 4, rows: 3 },
  defaultConfig: { style: "digital", showSeconds: false, showDate: true },
  resizable: true,
  movable: true,
});
